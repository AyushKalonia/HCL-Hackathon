import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { AppError, asyncHandler, sendSuccess } from '../../utils/apiResponse.js';
import { ROLES } from '../../utils/constants.js';
import { Application } from '../applications/application.model.js';
import { runDeterministicValidation } from './validation.service.js';
import { ValidationRun } from './validationRun.model.js';

const router = Router();

router.use(requireAuth);

async function ensureAppAccess(applicationId, user) {
  const app = await Application.findById(applicationId);
  if (!app) {
    throw new AppError(404, 'NOT_FOUND', 'Application not found.');
  }
  const isStaff = user.role === ROLES.ADMIN || user.role === ROLES.REVIEWER;
  if (!isStaff && app.studentId.toString() !== user.id) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have access to this application.');
  }
  return app;
}

router.post(
  '/application/:applicationId',
  asyncHandler(async (req, res) => {
    const app = await ensureAppAccess(req.params.applicationId, req.user);
    const result = await runDeterministicValidation(app, {
      trigger: req.user.role === ROLES.STUDENT ? 'manual' : 'reviewer',
      actorId: req.user.id,
    });

    return sendSuccess(res, {
      runId: result.run.id,
      overallResult: result.run.overallResult,
      checks: result.run.checks,
      issuesCreated: result.issuesCreated,
    });
  })
);

router.get(
  '/application/:applicationId/latest',
  asyncHandler(async (req, res) => {
    const app = await ensureAppAccess(req.params.applicationId, req.user);
    const run = await ValidationRun.findOne({ applicationId: app._id }).sort({ createdAt: -1 });
    return sendSuccess(res, { validationRun: run ? run.toJSON() : null });
  })
);

router.get(
  '/application/:applicationId/history',
  asyncHandler(async (req, res) => {
    const app = await ensureAppAccess(req.params.applicationId, req.user);
    const runs = await ValidationRun.find({ applicationId: app._id }).sort({ createdAt: -1 });
    return sendSuccess(res, { history: runs.map((r) => r.toJSON()) });
  })
);

export default router;

