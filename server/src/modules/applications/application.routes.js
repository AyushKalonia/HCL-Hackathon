import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { AppError, asyncHandler, sendSuccess } from '../../utils/apiResponse.js';
import {
  ALLOWED_APPLICATION_TRANSITIONS,
  APPLICATION_STATUS,
  ROLES,
} from '../../utils/constants.js';
import { AuditLog } from '../audit/auditLog.model.js';
import { recordAudit } from '../audit/audit.service.js';
import {
  recalculateCompletion,
  runDeterministicValidation,
} from '../validation/validation.service.js';
import { Application } from './application.model.js';

const router = Router();

const createApplicationSchema = z.object({
  programName: z.string().min(2).default('B.Tech Computer Science'),
  intake: z.string().min(4).default('2026'),
});

const updateApplicationSchema = z.object({
  programName: z.string().min(2).optional(),
  intake: z.string().min(4).optional(),
  personalDetails: z
    .object({
      fullName: z.string().optional(),
      dateOfBirth: z.string().optional(),
      email: z.string().optional(),
      phone: z.string().optional(),
    })
    .optional(),
  academicDetails: z
    .object({
      class10Board: z.string().optional(),
      class10Year: z.string().optional(),
      class10Percentage: z.string().optional(),
      class12Board: z.string().optional(),
      class12Year: z.string().optional(),
      class12Percentage: z.string().optional(),
    })
    .optional(),
});

async function getOrCreateStudentApplication(user) {
  let app = await Application.findOne({ studentId: user.id });
  if (!app) {
    const count = await Application.countDocuments();
    const num = `EV-2026-${String(count + 1).padStart(4, '0')}`;
    app = await Application.create({
      applicationNumber: num,
      studentId: user.id,
      programName: 'B.Tech Computer Science',
      intake: '2026',
      status: APPLICATION_STATUS.DRAFT,
      personalDetails: {
        fullName: user.fullName || '',
        email: user.email || '',
      },
    });
    await recalculateCompletion(app);
    await recordAudit({
      actorId: user.id,
      actorRole: 'student',
      action: 'APPLICATION_CREATED',
      entityType: 'application',
      entityId: app._id,
      applicationId: app._id,
      summary: `Created draft application ${app.applicationNumber} for ${app.programName} (${app.intake}).`,
    });
  }
  return app;
}

router.use(requireAuth, requireRole(ROLES.STUDENT));

router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const app = await getOrCreateStudentApplication(req.user);
    return sendSuccess(res, { application: app.toJSON() });
  })
);

router.post(
  '/',
  validateBody(createApplicationSchema),
  asyncHandler(async (req, res) => {
    const existing = await Application.findOne({ studentId: req.user.id });
    if (existing) {
      return sendSuccess(res, { application: existing.toJSON() });
    }

    const count = await Application.countDocuments();
    const applicationNumber = `EV-2026-${String(count + 1).padStart(4, '0')}`;
    const app = await Application.create({
      applicationNumber,
      studentId: req.user.id,
      programName: req.body.programName,
      intake: req.body.intake,
      status: APPLICATION_STATUS.DRAFT,
      personalDetails: {
        fullName: req.user.fullName,
        email: req.user.email,
      },
    });

    await recalculateCompletion(app);
    await recordAudit({
      actorId: req.user.id,
      actorRole: 'student',
      action: 'APPLICATION_CREATED',
      entityType: 'application',
      entityId: app._id,
      applicationId: app._id,
      summary: `Created draft application ${app.applicationNumber}.`,
    });

    return sendSuccess(res, { application: app.toJSON() }, 201);
  })
);

router.patch(
  '/me',
  validateBody(updateApplicationSchema),
  asyncHandler(async (req, res) => {
    const app = await getOrCreateStudentApplication(req.user);

    if (
      app.status !== APPLICATION_STATUS.DRAFT &&
      app.status !== APPLICATION_STATUS.ACTION_REQUIRED
    ) {
      throw new AppError(
        400,
        'INVALID_STATE_TRANSITION',
        `Application cannot be edited while status is ${app.status}.`
      );
    }

    if (req.body.programName) app.programName = req.body.programName;
    if (req.body.intake) app.intake = req.body.intake;
    if (req.body.personalDetails) {
      app.personalDetails = {
        ...app.personalDetails.toObject?.(),
        ...app.personalDetails,
        ...req.body.personalDetails,
      };
    }
    if (req.body.academicDetails) {
      app.academicDetails = {
        ...app.academicDetails.toObject?.(),
        ...app.academicDetails,
        ...req.body.academicDetails,
      };
    }

    await recalculateCompletion(app);
    await runDeterministicValidation(app, {
      trigger: 'resubmission',
      actorId: req.user.id,
    });
    await recordAudit({
      actorId: req.user.id,
      actorRole: 'student',
      action: 'APPLICATION_UPDATED',
      entityType: 'application',
      entityId: app._id,
      applicationId: app._id,
      summary: `${req.user.fullName} updated application details.`,
    });

    return sendSuccess(res, { application: app.toJSON() });
  })
);

router.post(
  '/submit',
  asyncHandler(async (req, res) => {
    const app = await getOrCreateStudentApplication(req.user);
    const targetStatus =
      app.status === APPLICATION_STATUS.ACTION_REQUIRED
        ? APPLICATION_STATUS.UNDER_REVIEW
        : APPLICATION_STATUS.SUBMITTED;

    const allowed = ALLOWED_APPLICATION_TRANSITIONS[app.status] || [];
    if (!allowed.includes(targetStatus)) {
      throw new AppError(
        400,
        'INVALID_STATE_TRANSITION',
        `Cannot submit application from status ${app.status}.`
      );
    }

    app.status = targetStatus;
    if (!app.submittedAt) {
      app.submittedAt = new Date();
    }
    await app.save();

    await recordAudit({
      actorId: req.user.id,
      actorRole: 'student',
      action: 'APPLICATION_SUBMITTED',
      entityType: 'application',
      entityId: app._id,
      applicationId: app._id,
      summary: `${req.user.fullName} submitted application ${app.applicationNumber}.`,
    });

    const validation = await runDeterministicValidation(app, {
      trigger: targetStatus === APPLICATION_STATUS.UNDER_REVIEW ? 'resubmission' : 'submission',
      actorId: req.user.id,
    });

    return sendSuccess(res, {
      application: app.toJSON(),
      validationRun: validation.run.toJSON(),
      issuesCreated: validation.issuesCreated,
    });
  })
);

router.get(
  '/me/progress',
  asyncHandler(async (req, res) => {
    const app = await getOrCreateStudentApplication(req.user);
    await recalculateCompletion(app);
    return sendSuccess(res, app.completion);
  })
);

router.get(
  '/me/timeline',
  asyncHandler(async (req, res) => {
    const app = await getOrCreateStudentApplication(req.user);
    const events = await AuditLog.find({ applicationId: app._id }).sort({ createdAt: -1 });
    return sendSuccess(res, { timeline: events.map((e) => e.toJSON()) });
  })
);

export default router;

