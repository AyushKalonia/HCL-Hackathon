import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { AppError, asyncHandler, sendSuccess } from '../../utils/apiResponse.js';
import { APPLICATION_STATUS, ISSUE_STATUS, ROLES } from '../../utils/constants.js';
import { Application } from '../applications/application.model.js';
import { recordAudit } from '../audit/audit.service.js';
import { runDeterministicValidation } from '../validation/validation.service.js';
import { Issue, sanitizeIssueForStudent } from './issue.model.js';

const router = Router();

const respondSchema = z.object({
  responseMessage: z.string().min(1, 'Please include a short response message.'),
  updatedFields: z
    .object({
      dateOfBirth: z.string().optional(),
      fullName: z.string().optional(),
      email: z.string().optional(),
      phone: z.string().optional(),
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
    })
    .optional(),
});

router.use(requireAuth, requireRole(ROLES.STUDENT));

router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const issues = await Issue.find({ studentId: req.user.id }).sort({ updatedAt: -1 });
    return sendSuccess(res, { issues: issues.map(sanitizeIssueForStudent) });
  })
);

router.get(
  '/:issueId',
  asyncHandler(async (req, res) => {
    const issue = await Issue.findById(req.params.issueId);
    if (!issue) {
      throw new AppError(404, 'NOT_FOUND', 'Issue not found.');
    }
    if (issue.studentId.toString() !== req.user.id) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this issue.');
    }

    return sendSuccess(res, { issue: sanitizeIssueForStudent(issue) });
  })
);

router.post(
  '/:issueId/respond',
  validateBody(respondSchema),
  asyncHandler(async (req, res) => {
    const issue = await Issue.findById(req.params.issueId);
    if (!issue) {
      throw new AppError(404, 'NOT_FOUND', 'Issue not found.');
    }
    if (issue.studentId.toString() !== req.user.id) {
      throw new AppError(403, 'FORBIDDEN', 'You cannot respond to another student issue.');
    }

    const app = await Application.findById(issue.applicationId);
    if (!app) {
      throw new AppError(404, 'NOT_FOUND', 'Parent application not found.');
    }

    const uf = req.body.updatedFields;
    if (uf) {
      const flatPersonal = {};
      if (uf.dateOfBirth !== undefined) flatPersonal.dateOfBirth = uf.dateOfBirth;
      if (uf.fullName !== undefined) flatPersonal.fullName = uf.fullName;
      if (uf.email !== undefined) flatPersonal.email = uf.email;
      if (uf.phone !== undefined) flatPersonal.phone = uf.phone;

      if (uf.personalDetails || Object.keys(flatPersonal).length > 0) {
        app.personalDetails = {
          ...app.personalDetails.toObject?.(),
          ...app.personalDetails,
          ...flatPersonal,
          ...(uf.personalDetails || {}),
        };
      }
      if (uf.academicDetails) {
        app.academicDetails = {
          ...app.academicDetails.toObject?.(),
          ...app.academicDetails,
          ...uf.academicDetails,
        };
      }
    }

    if (app.status === APPLICATION_STATUS.ACTION_REQUIRED) {
      app.status = APPLICATION_STATUS.UNDER_REVIEW;
    }
    await app.save();

    issue.studentResponse = req.body.responseMessage;
    issue.status = ISSUE_STATUS.RESUBMITTED;
    await issue.save();

    await recordAudit({
      actorId: req.user.id,
      actorRole: 'student',
      action: 'CORRECTION_RESUBMITTED',
      entityType: 'issue',
      entityId: issue._id,
      applicationId: app._id,
      summary: `${req.user.fullName} responded to "${issue.title}" and resubmitted for review.`,
    });

    await runDeterministicValidation(app, {
      trigger: 'resubmission',
      actorId: req.user.id,
    });

    const refreshedIssue = await Issue.findById(issue._id);
    const refreshedApp = await Application.findById(app._id);

    return sendSuccess(res, {
      issue: sanitizeIssueForStudent(refreshedIssue),
      application: refreshedApp.toJSON(),
    });
  })
);

export default router;

