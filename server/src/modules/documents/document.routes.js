import { Router } from 'express';
import { getSignedPrivateUrl, uploadPrivateAsset } from '../../config/cloudinary.js';
import { AUTH_COOKIE_NAME, requireAuth, requireRole } from '../../middleware/auth.js';
import { uploadSingleDocument } from '../../middleware/upload.js';
import { requestOcrExtraction } from '../ai/ai.service.js';
import { AppError, asyncHandler, sendSuccess } from '../../utils/apiResponse.js';
import {
  DOCUMENT_STATUS,
  DOCUMENT_TYPE,
  EXTRACTION_SOURCE,
  REQUIRED_DOCUMENT_SPECS,
  ROLES,
} from '../../utils/constants.js';
import { Application } from '../applications/application.model.js';
import { recordAudit } from '../audit/audit.service.js';
import {
  recalculateCompletion,
  runDeterministicValidation,
} from '../validation/validation.service.js';
import { DocumentModel } from './document.model.js';

const router = Router();

function matchesFileSignature(buffer, mimeType) {
  if (!buffer || buffer.length < 4) return false;
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  return false;
}

function sanitizeFilename(name = 'document') {
  return String(name).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
}

router.get('/requirements', requireAuth, (_req, res) => {
  return sendSuccess(res, {
    programName: 'B.Tech Computer Science',
    intake: '2026',
    requiredFields: [
      'personalDetails.fullName',
      'personalDetails.dateOfBirth',
      'personalDetails.email',
      'personalDetails.phone',
      'academicDetails.class10Board',
      'academicDetails.class10Year',
      'academicDetails.class10Percentage',
      'academicDetails.class12Board',
      'academicDetails.class12Year',
      'academicDetails.class12Percentage',
    ],
    requiredDocuments: REQUIRED_DOCUMENT_SPECS,
  });
});

router.post(
  '/upload',
  requireAuth,
  requireRole(ROLES.STUDENT),
  (req, res, next) => {
    uploadSingleDocument(req, res, (err) => {
      if (err) return next(err);
      next();
    });
  },
  asyncHandler(async (req, res) => {
    if (!req.file || req.file.size === 0) {
      throw new AppError(400, 'FILE_INVALID', 'A non-empty PDF, JPG, or PNG file is required.');
    }

    if (!matchesFileSignature(req.file.buffer, req.file.mimetype)) {
      throw new AppError(
        400,
        'FILE_INVALID',
        'File contents do not match the declared PDF, JPG, or PNG format.'
      );
    }

    const safeOriginalName = sanitizeFilename(req.file.originalname);

    const { applicationId, documentType } = req.body;
    if (!Object.values(DOCUMENT_TYPE).includes(documentType)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid documentType specified.');
    }

    const app = applicationId
      ? await Application.findById(applicationId)
      : await Application.findOne({ studentId: req.user.id });

    if (!app || app.studentId.toString() !== req.user.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only upload documents to your own application.');
    }

    const priorDocs = await DocumentModel.find({
      applicationId: app._id,
      documentType,
      status: { $ne: DOCUMENT_STATUS.REPLACED },
    });

    const latestVersion = await DocumentModel.countDocuments({
      applicationId: app._id,
      documentType,
    });
    const nextVersion = latestVersion + 1;

    const resourceType = req.file.mimetype === 'application/pdf' ? 'raw' : 'image';
    const ext = req.file.mimetype === 'application/pdf' ? '.pdf' : '';
    const safePublicId = `${app.applicationNumber}-${documentType}-v${nextVersion}-${Date.now()}${ext}`;
    const stored = await uploadPrivateAsset(req.file.buffer, {
      publicId: safePublicId,
      resourceType,
      mimeType: req.file.mimetype,
    });

    // Call AI microservice for live OCR extraction (graceful fallback to needs_review)
    let extractionSource = EXTRACTION_SOURCE.MANUAL;
    let extractionConfidence = 0;
    let extractedFields = {};
    let docStatus = DOCUMENT_STATUS.NEEDS_REVIEW;

    try {
      const ocr = await requestOcrExtraction({
        buffer: req.file.buffer,
        mimeType: req.file.mimetype,
        originalName: safeOriginalName,
        documentType,
        authToken: req.cookies?.[AUTH_COOKIE_NAME],
      });
      extractionSource = ocr.extractionSource || EXTRACTION_SOURCE.OCR;
      extractionConfidence = ocr.overallConfidence ?? 0;
      extractedFields = ocr.extractedFields || {};
      docStatus =
        extractionConfidence >= 0.7 ? DOCUMENT_STATUS.PROCESSED : DOCUMENT_STATUS.NEEDS_REVIEW;
    } catch (ocrErr) {
      console.warn(`OCR unavailable during upload (${ocrErr.message}); routing to needs_review.`);
    }

    const doc = await DocumentModel.create({
      applicationId: app._id,
      studentId: req.user.id,
      documentType,
      originalName: safeOriginalName,
      storageKey: stored.storageKey,
      storageProvider: stored.provider,
      deliveryType: stored.deliveryType || 'private',
      resourceType: stored.resourceType || resourceType,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      version: nextVersion,
      status: docStatus,
      extractionSource,
      extractionConfidence,
      extractedFields,
      processedAt: new Date(),
    });

    if (priorDocs.length > 0) {
      await DocumentModel.updateMany(
        { _id: { $in: priorDocs.map((d) => d._id) } },
        {
          $set: {
            status: DOCUMENT_STATUS.REPLACED,
            replacedByDocumentId: doc._id,
          },
        }
      );
    }

    const validation = await runDeterministicValidation(app, {
      trigger: 'upload',
      actorId: req.user.id,
    });

    await recordAudit({
      actorId: req.user.id,
      actorRole: 'student',
      action: priorDocs.length > 0 ? 'DOCUMENT_REPLACED' : 'DOCUMENT_UPLOADED',
      entityType: 'document',
      entityId: doc._id,
      applicationId: app._id,
      summary: `${req.user.fullName} uploaded ${documentType} (${doc.originalName}, v${nextVersion}).`,
    });

    return sendSuccess(
      res,
      {
        document: doc.toJSON(),
        validation: {
          overallResult: validation.run.overallResult,
          issuesCreated: validation.issuesCreated,
          openIssueCount: validation.openIssueCount,
        },
      },
      201
    );
  })
);

router.get(
  '/me',
  requireAuth,
  requireRole(ROLES.STUDENT),
  asyncHandler(async (req, res) => {
    const docs = await DocumentModel.find({ studentId: req.user.id }).sort({ uploadedAt: -1 });
    return sendSuccess(res, { documents: docs.map((d) => d.toJSON()) });
  })
);

router.get(
  '/:documentId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const doc = await DocumentModel.findById(req.params.documentId);
    if (!doc) {
      throw new AppError(404, 'NOT_FOUND', 'Document not found.');
    }

    const isStaff = req.user.role === ROLES.ADMIN || req.user.role === ROLES.REVIEWER;
    if (!isStaff && doc.studentId.toString() !== req.user.id) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this document.');
    }

    return sendSuccess(res, { document: doc.toJSON() });
  })
);

router.get(
  '/:documentId/file',
  requireAuth,
  asyncHandler(async (req, res) => {
    const doc = await DocumentModel.findById(req.params.documentId);
    if (!doc) {
      throw new AppError(404, 'NOT_FOUND', 'Document not found.');
    }

    const isStaff = req.user.role === ROLES.ADMIN || req.user.role === ROLES.REVIEWER;
    if (!isStaff && doc.studentId.toString() !== req.user.id) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this file.');
    }

    const signedUrl = getSignedPrivateUrl(doc.storageKey, doc.resourceType, doc.deliveryType);
    if (!signedUrl) {
      throw new AppError(
        503,
        'STORAGE_UNAVAILABLE',
        'Cloudinary file URL could not be generated.'
      );
    }

    const upstream = await fetch(signedUrl);
    if (!upstream.ok) {
      throw new AppError(502, 'STORAGE_ERROR', `Unable to fetch file from Cloudinary (${upstream.status}).`);
    }

    const arrayBuffer = await upstream.arrayBuffer();
    res.setHeader('Content-Type', doc.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${doc.originalName}"`);
    res.setHeader('Cache-Control', 'private, max-age=300');
    return res.send(Buffer.from(arrayBuffer));
  })
);

router.delete(
  '/:documentId',
  requireAuth,
  requireRole(ROLES.STUDENT),
  asyncHandler(async (req, res) => {
    const doc = await DocumentModel.findById(req.params.documentId);
    if (!doc) {
      throw new AppError(404, 'NOT_FOUND', 'Document not found.');
    }
    if (doc.studentId.toString() !== req.user.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only remove your own documents.');
    }
    if (doc.status === DOCUMENT_STATUS.ACCEPTED) {
      throw new AppError(400, 'INVALID_STATE_TRANSITION', 'Accepted documents cannot be deleted.');
    }

    await doc.deleteOne();
    const app = await Application.findById(doc.applicationId);
    if (app) {
      await recalculateCompletion(app);
      await recordAudit({
        actorId: req.user.id,
        actorRole: 'student',
        action: 'DOCUMENT_DELETED',
        entityType: 'document',
        entityId: doc.id,
        applicationId: app._id,
        summary: `${req.user.fullName} removed ${doc.originalName}.`,
      });
    }

    return sendSuccess(res, { deleted: true });
  })
);

export default router;

