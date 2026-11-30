import { Router } from 'express';
import { z } from 'zod';
import { getSignedPrivateUrl } from '../../config/cloudinary.js';
import { env } from '../../config/env.js';
import { AUTH_COOKIE_NAME, requireAuth, requireRole } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { AppError, asyncHandler, sendSuccess } from '../../utils/apiResponse.js';
import { DOCUMENT_STATUS, EXTRACTION_SOURCE, ROLES } from '../../utils/constants.js';
import { Application } from '../applications/application.model.js';
import { DocumentModel } from '../documents/document.model.js';
import { Issue } from '../issues/issue.model.js';
import { requestOcrExtraction } from './ai.service.js';

const router = Router();

const chatSchema = z.object({
  message: z.string().min(1, 'Message is required').max(2000),
  conversationId: z.string().optional().nullable(),
});

router.use(requireAuth);

router.post(
  '/document-analysis/:documentId',
  asyncHandler(async (req, res) => {
    const doc = await DocumentModel.findById(req.params.documentId);
    if (!doc) {
      throw new AppError(404, 'NOT_FOUND', 'Document not found.');
    }

    const isStaff = req.user.role === ROLES.ADMIN || req.user.role === ROLES.REVIEWER;
    if (!isStaff && doc.studentId.toString() !== req.user.id) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this document.');
    }

    const signedUrl = getSignedPrivateUrl(doc.storageKey, doc.resourceType, doc.deliveryType);
    if (!signedUrl) {
      throw new AppError(503, 'STORAGE_UNAVAILABLE', 'Document storage URL unavailable.');
    }

    const upstream = await fetch(signedUrl);
    if (!upstream.ok) {
      throw new AppError(502, 'STORAGE_ERROR', 'Unable to fetch document for OCR analysis.');
    }

    const buffer = Buffer.from(await upstream.arrayBuffer());
    try {
      const ocr = await requestOcrExtraction({
        buffer,
        mimeType: doc.mimeType,
        originalName: doc.originalName,
        documentType: doc.documentType,
        authToken: req.cookies?.[AUTH_COOKIE_NAME],
      });

      doc.extractedFields = ocr.extractedFields || {};
      doc.extractionConfidence = ocr.overallConfidence ?? 0;
      doc.extractionSource = EXTRACTION_SOURCE.OCR;
      doc.status =
        doc.extractionConfidence >= 0.7 ? DOCUMENT_STATUS.PROCESSED : DOCUMENT_STATUS.NEEDS_REVIEW;
      doc.processedAt = new Date();
      await doc.save();

      return sendSuccess(res, { document: doc.toJSON(), warnings: ocr.warnings || [] });
    } catch (err) {
      throw new AppError(503, 'AI_UNAVAILABLE', `OCR analysis unavailable: ${err.message}`);
    }
  })
);

router.post(
  '/issue-explanation/:issueId',
  asyncHandler(async (req, res) => {
    const issue = await Issue.findById(req.params.issueId);
    if (!issue) {
      throw new AppError(404, 'NOT_FOUND', 'Issue not found.');
    }

    const isStaff = req.user.role === ROLES.ADMIN || req.user.role === ROLES.REVIEWER;
    if (!isStaff && issue.studentId.toString() !== req.user.id) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this issue.');
    }

    return sendSuccess(res, {
      title: issue.title,
      explanation: `${issue.description} Resolving this allows the admissions team to continue reviewing your application.`,
      studentAction: issue.studentAction,
      source: 'deterministic-fallback',
    });
  })
);

router.post(
  '/application-summary/:applicationId',
  requireRole(ROLES.ADMIN, ROLES.REVIEWER),
  asyncHandler(async (req, res) => {
    const app = await Application.findById(req.params.applicationId);
    if (!app) {
      throw new AppError(404, 'NOT_FOUND', 'Application not found.');
    }

    const issues = await Issue.find({ applicationId: app._id });
    const openIssues = issues.filter((i) => i.status !== 'resolved' && i.status !== 'closed');

    return sendSuccess(res, {
      summary: `Applicant ${app.personalDetails?.fullName || 'Student'} (${
        app.applicationNumber
      }) applied for ${app.programName} (${app.intake}). Completion is ${
        app.completion?.percentage ?? 0
      }% with ${openIssues.length} open issue(s).`,
      highlights: [
        `Current status: ${app.status.replace(/_/g, ' ')}`,
        `Missing documents: ${(app.completion?.missingDocuments || []).length}`,
        openIssues.length > 0
          ? `Open findings: ${openIssues.map((i) => i.title).join('; ')}`
          : 'All deterministic checks currently clear.',
      ],
      suggestedNextAction:
        openIssues.length > 0
          ? 'Review flagged discrepancies and request or confirm student corrections.'
          : 'Confirm supporting documents and record final human verification.',
      advisoryOnly: true,
    });
  })
);

async function buildDeterministicChatFallback(userId, message) {
  const app = await Application.findOne({ studentId: userId });
  const issues = app
    ? await Issue.find({
        applicationId: app._id,
        status: { $nin: ['resolved', 'closed'] },
      })
    : [];

  if (!app) {
    return {
      answer:
        'You have not started an application yet. Open the Application Form page to begin your application.',
      groundedIn: ['Admissions FAQ (Fallback)'],
      fallback: true,
    };
  }

  const missingDocs = app.completion?.missingDocuments || [];
  const lower = message.toLowerCase();

  if (lower.includes('document') || lower.includes('missing')) {
    return {
      answer:
        missingDocs.length > 0
          ? `You are missing ${missingDocs.length} required document(s): ${missingDocs
              .map((d) => d.replace(/_/g, ' '))
              .join(', ')}. Upload a PDF, JPG, or PNG (up to 5 MB) on the Documents page.`
          : 'All 4 required documents (Class 10 Marksheet, Class 12 Marksheet, Identity Document, Transfer Certificate) are uploaded.',
      groundedIn: [`Application ${app.applicationNumber}`, 'Document Checklist (Fallback)'],
      fallback: true,
    };
  }

  return {
    answer: `Your application ${app.applicationNumber} (${app.programName}, ${app.intake}) is "${app.status.replace(
      /_/g,
      ' '
    )}" at ${app.completion?.percentage ?? 0}% completion. ${
      issues.length > 0
        ? `Open item(s): ${issues.map((i) => i.title).join('; ')}.`
        : 'No open issues require action right now.'
    }`,
    groundedIn: [`Application ${app.applicationNumber}`, 'Active Issues (Fallback)'],
    fallback: true,
  };
}

router.post(
  '/student-chat',
  requireRole(ROLES.STUDENT),
  validateBody(chatSchema),
  asyncHandler(async (req, res) => {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    try {
      const upstream = await fetch(`${env.ai.serviceUrl}/api/assistant/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          message: req.body.message,
          conversationId: req.body.conversationId || null,
        }),
      });

      const payload = await upstream.json().catch(() => null);
      if (upstream.ok && payload?.success) {
        const groundedIn = (payload.sources || []).map(
          (s) => `${s.documentName} (Page ${s.pageNumber ?? 1})`
        );
        return sendSuccess(res, {
          answer: payload.answer,
          conversationId: payload.conversationId,
          sources: payload.sources || [],
          groundedIn: groundedIn.length > 0 ? groundedIn : ['Application Context', 'Vector AI'],
        });
      }

      console.warn(
        `AI microservice returned ${upstream.status}; using deterministic fallback.`
      );
    } catch (err) {
      console.warn(`AI microservice unreachable (${err.message}); using deterministic fallback.`);
    }

    const fallback = await buildDeterministicChatFallback(req.user.id, req.body.message);
    return sendSuccess(res, fallback);
  })
);

export default router;
