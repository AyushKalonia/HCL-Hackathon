import express from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { z } from 'zod';
import { isDBConnected } from '../config/db.js';
import { AUTH_COOKIE_NAME, requireAuth, requireRole, signAuthToken } from '../middleware/auth.js';
import {
  AiUnavailableError,
  getStudentConversationById,
  handleStudentChat,
  listStudentConversations,
} from '../services/assistantService.js';
import { ingestDocument } from '../services/ragService.js';
import { extractDocumentWithOcr } from '../services/ocrService.js';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const chatSchema = z.object({
  conversationId: z.string().trim().optional().nullable(),
  message: z
    .string({ required_error: 'Message is required.' })
    .trim()
    .min(1, 'Please enter a non-empty message.')
    .max(2000, 'Message must be 2000 characters or fewer.'),
});

export async function chatHandler(req, res) {
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: parsed.error.errors[0]?.message || 'Invalid chat request.',
        details: parsed.error.errors,
      },
    });
  }

  if (!isDBConnected()) {
    return res.status(503).json({
      success: false,
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message: 'Database is currently unavailable. Please try again later.',
      },
    });
  }

  try {
    // Security: Always derive studentId from verified JWT req.user.id, never from req.body
    const result = await handleStudentChat({
      studentId: req.user.id,
      conversationId: parsed.data.conversationId || null,
      message: parsed.data.message,
    });

    return res.json({
      success: true,
      conversationId: result.conversationId,
      answer: result.answer,
      sources: result.sources,
    });
  } catch (err) {
    if (err instanceof AiUnavailableError || err.code === 'AI_UNAVAILABLE') {
      return res.status(503).json({
        success: false,
        error: {
          code: 'AI_UNAVAILABLE',
          message: err.message,
        },
        fallback: err.fallback || null,
      });
    }

    const status = err.status || 500;
    return res.status(status).json({
      success: false,
      error: {
        code: err.code || 'INTERNAL_ERROR',
        message: err.message || 'Unable to process chat request.',
      },
    });
  }
}

router.post('/demo-token', async (_req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'Demo token endpoint is disabled in production.' },
    });
  }
  if (!isDBConnected()) {
    return res.status(503).json({
      success: false,
      error: { code: 'DATABASE_UNAVAILABLE', message: 'Database is not connected.' },
    });
  }
  const user = await mongoose.connection.db
    .collection('users')
    .findOne({ email: 'aarav.sharma@demo.eduvector.in' });
  if (!user) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Demo student Aarav Sharma not found in MongoDB.' },
    });
  }
  const token = signAuthToken(user);
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return res.json({ success: true, user: { id: String(user._id), fullName: user.fullName, role: user.role } });
});

router.post('/chat', requireAuth, requireRole('student'), chatHandler);

router.get('/conversations', requireAuth, requireRole('student'), async (req, res) => {
  try {
    const conversations = await listStudentConversations(req.user.id);
    return res.json({ success: true, conversations });
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: err.message },
    });
  }
});

router.get('/conversations/:id', requireAuth, requireRole('student'), async (req, res) => {
  try {
    const conversation = await getStudentConversationById(req.user.id, req.params.id);
    return res.json({ success: true, conversation });
  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      error: { code: err.code || 'INTERNAL_ERROR', message: err.message },
    });
  }
});

router.post(
  '/ingest',
  requireAuth,
  requireRole('admin', 'reviewer'),
  upload.single('file'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: { code: 'FILE_REQUIRED', message: 'Please upload a PDF or text file.' },
        });
      }

      const allowed = ['application/pdf', 'text/plain', 'text/markdown'];
      const ext = req.file.originalname.toLowerCase();
      if (!allowed.includes(req.file.mimetype) && !ext.endsWith('.pdf') && !ext.endsWith('.txt') && !ext.endsWith('.md')) {
        return res.status(400).json({
          success: false,
          error: { code: 'FILE_INVALID', message: 'Only PDF, TXT, or MD files are supported.' },
        });
      }

      const result = await ingestDocument({
        buffer: req.file.buffer,
        mimeType: req.file.mimetype,
        documentName: req.body.documentName || req.file.originalname,
        documentType: req.body.documentType || 'guideline',
        programme: req.body.programme || 'All',
      });

      return res.status(201).json({ success: true, data: result });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: { code: 'INGEST_FAILED', message: err.message },
      });
    }
  }
);

router.post(
  '/ocr-extract',
  requireAuth,
  upload.single('file'),
  async (req, res) => {
    try {
      if (!req.file || req.file.size === 0) {
        return res.status(400).json({
          success: false,
          error: { code: 'FILE_REQUIRED', message: 'A non-empty file is required for OCR.' },
        });
      }

      const documentType = req.body.documentType;
      const result = await extractDocumentWithOcr({
        buffer: req.file.buffer,
        mimeType: req.file.mimetype,
        documentType,
      });

      return res.json({ success: true, data: result });
    } catch (err) {
      return res.status(err.status || 500).json({
        success: false,
        error: {
          code: err.code || 'OCR_FAILED',
          message: err.message || 'OCR extraction failed.',
        },
      });
    }
  }
);

export default router;
