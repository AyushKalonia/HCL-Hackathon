import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { AppError, asyncHandler, sendSuccess } from '../../utils/apiResponse.js';
import {
  ALLOWED_APPLICATION_TRANSITIONS,
  APPLICATION_STATUS,
  ISSUE_STATUS,
  ROLES,
} from '../../utils/constants.js';
import { Application } from '../applications/application.model.js';
import { AuditLog } from '../audit/auditLog.model.js';
import { recordAudit } from '../audit/audit.service.js';
import { DocumentModel } from '../documents/document.model.js';
import { Issue } from '../issues/issue.model.js';
import { buildComparisonRows } from '../validation/validation.service.js';

const router = Router();

const requestCorrectionSchema = z.object({
  issueIds: z.array(z.string()).default([]),
  message: z.string().min(5, 'Correction instructions are required.'),
});

const verifySchema = z.object({
  reviewNote: z.string().optional(),
});

const rejectSchema = z.object({
  reason: z.string().min(5, 'An explicit rejection reason is required.'),
});

const noteSchema = z.object({
  note: z.string().min(2, 'Note text is required.'),
});

router.use(requireAuth, requireRole(ROLES.ADMIN, ROLES.REVIEWER));

router.get(
  '/dashboard',
  asyncHandler(async (_req, res) => {
    const [apps, openIssueRows] = await Promise.all([
      Application.find()
        .select('applicationNumber personalDetails.fullName programName intake status completion.percentage submittedAt updatedAt')
        .sort({ updatedAt: -1 })
        .lean(),
      Issue.find({ status: { $nin: [ISSUE_STATUS.RESOLVED, ISSUE_STATUS.CLOSED] } })
        .select('applicationId issueType')
        .lean(),
    ]);

    const statusCounts = {
      draft: 0,
      submitted: 0,
      under_review: 0,
      action_required: 0,
      verified: 0,
      rejected: 0,
    };

    apps.forEach((a) => {
      if (statusCounts[a.status] !== undefined) {
        statusCounts[a.status] += 1;
      }
    });

    const openIssueMap = {};
    const issueTypeCounts = {};
    openIssueRows.forEach((iss) => {
      const appId = iss.applicationId.toString();
      openIssueMap[appId] = (openIssueMap[appId] || 0) + 1;
      issueTypeCounts[iss.issueType] = (issueTypeCounts[iss.issueType] || 0) + 1;
    });

    return sendSuccess(res, {
      totalApplications: apps.length,
      pendingReview: statusCounts.submitted + statusCounts.under_review,
      actionRequired: statusCounts.action_required,
      verified: statusCounts.verified,
      rejected: statusCounts.rejected,
      openIssues: openIssueRows.length,
      statusCounts,
      issueTypeCounts,
      recentApplications: apps.slice(0, 10).map((a) => ({
        id: a._id.toString(),
        applicationNumber: a.applicationNumber,
        applicantName: a.personalDetails?.fullName || 'Applicant',
        programName: a.programName,
        intake: a.intake,
        status: a.status,
        completionPercentage: a.completion?.percentage ?? 0,
        openIssueCount: openIssueMap[a._id.toString()] || 0,
        submittedAt: a.submittedAt || a.updatedAt,
      })),
    });
  })
);

router.get(
  '/applications',
  asyncHandler(async (req, res) => {
    const { search = '', status = 'all', page = '1', limit = '20' } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));

    const query = {};
    if (status && status !== 'all') {
      query.status = status;
    }
    if (String(search).trim()) {
      const escaped = String(search)
        .trim()
        .slice(0, 100)
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [
        { applicationNumber: regex },
        { programName: regex },
        { 'personalDetails.fullName': regex },
        { 'personalDetails.email': regex },
      ];
    }

    const [apps, total, openIssues] = await Promise.all([
      Application.find(query)
        .sort({ updatedAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Application.countDocuments(query),
      Issue.find({ status: { $nin: [ISSUE_STATUS.RESOLVED, ISSUE_STATUS.CLOSED] } })
        .select('applicationId')
        .lean(),
    ]);

    const openIssueMap = {};
    openIssues.forEach((iss) => {
      const appId = iss.applicationId.toString();
      openIssueMap[appId] = (openIssueMap[appId] || 0) + 1;
    });

    return sendSuccess(res, {
      applications: apps.map((a) => ({
        id: a.id,
        applicationNumber: a.applicationNumber,
        applicantName: a.personalDetails?.fullName || 'Applicant',
        email: a.personalDetails?.email || '',
        programName: a.programName,
        intake: a.intake,
        status: a.status,
        completionPercentage: a.completion?.percentage ?? 0,
        openIssueCount: openIssueMap[a.id] || 0,
        submittedAt: a.submittedAt || a.updatedAt,
        updatedAt: a.updatedAt,
      })),
      total,
      page: pageNum,
      limit: limitNum,
    });
  })
);

router.get(
  '/applications/:applicationId',
  asyncHandler(async (req, res) => {
    const app = await Application.findById(req.params.applicationId);
    if (!app) {
      throw new AppError(404, 'NOT_FOUND', 'Application not found.');
    }

    const [docs, issues, timeline] = await Promise.all([
      DocumentModel.find({ applicationId: app._id }).sort({ uploadedAt: -1 }),
      Issue.find({ applicationId: app._id }).sort({ updatedAt: -1 }),
      AuditLog.find({ applicationId: app._id }).sort({ createdAt: -1 }),
    ]);

    return sendSuccess(res, {
      application: app.toJSON(),
      documents: docs.map((d) => d.toJSON()),
      issues: issues.map((i) => i.toJSON()),
      timeline: timeline.map((t) => t.toJSON()),
      comparisons: buildComparisonRows(app, docs),
    });
  })
);

router.post(
  '/applications/:applicationId/request-correction',
  validateBody(requestCorrectionSchema),
  asyncHandler(async (req, res) => {
    const app = await Application.findById(req.params.applicationId);
    if (!app) {
      throw new AppError(404, 'NOT_FOUND', 'Application not found.');
    }

    const allowed = ALLOWED_APPLICATION_TRANSITIONS[app.status] || [];
    if (
      app.status !== APPLICATION_STATUS.ACTION_REQUIRED &&
      !allowed.includes(APPLICATION_STATUS.ACTION_REQUIRED)
    ) {
      throw new AppError(
        400,
        'INVALID_STATE_TRANSITION',
        `Cannot request correction from status ${app.status}.`
      );
    }

    app.status = APPLICATION_STATUS.ACTION_REQUIRED;
    app.reviewerId = req.user.id;
    await app.save();

    const issueFilter = {
      applicationId: app._id,
      status: { $nin: [ISSUE_STATUS.RESOLVED, ISSUE_STATUS.CLOSED] },
    };
    if (req.body.issueIds.length > 0) {
      issueFilter._id = { $in: req.body.issueIds };
    }
    await Issue.updateMany(issueFilter, { $set: { status: ISSUE_STATUS.AWAITING_STUDENT } });

    await recordAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'CORRECTION_REQUESTED',
      entityType: 'application',
      entityId: app._id,
      applicationId: app._id,
      summary: req.body.message,
    });

    return sendSuccess(res, { application: app.toJSON() });
  })
);

router.post(
  '/applications/:applicationId/verify',
  validateBody(verifySchema),
  asyncHandler(async (req, res) => {
    const app = await Application.findById(req.params.applicationId);
    if (!app) {
      throw new AppError(404, 'NOT_FOUND', 'Application not found.');
    }

    const allowed = ALLOWED_APPLICATION_TRANSITIONS[app.status] || [];
    if (!allowed.includes(APPLICATION_STATUS.VERIFIED)) {
      throw new AppError(
        400,
        'INVALID_STATE_TRANSITION',
        `Application must be under_review before verifying (current: ${app.status}).`
      );
    }

    app.status = APPLICATION_STATUS.VERIFIED;
    app.reviewerId = req.user.id;
    app.decision = 'verified';
    app.decisionReason = req.body.reviewNote || 'Verified by admissions reviewer.';
    await app.save();

    await Issue.updateMany(
      { applicationId: app._id, status: { $ne: ISSUE_STATUS.RESOLVED } },
      { $set: { status: ISSUE_STATUS.RESOLVED, resolvedAt: new Date() } }
    );

    await recordAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'APPLICATION_VERIFIED',
      entityType: 'application',
      entityId: app._id,
      applicationId: app._id,
      summary: `Reviewer verified ${app.applicationNumber}. Note: ${app.decisionReason}`,
    });

    return sendSuccess(res, { application: app.toJSON() });
  })
);

router.post(
  '/applications/:applicationId/reject',
  validateBody(rejectSchema),
  asyncHandler(async (req, res) => {
    const app = await Application.findById(req.params.applicationId);
    if (!app) {
      throw new AppError(404, 'NOT_FOUND', 'Application not found.');
    }

    const allowed = ALLOWED_APPLICATION_TRANSITIONS[app.status] || [];
    if (!allowed.includes(APPLICATION_STATUS.REJECTED)) {
      throw new AppError(
        400,
        'INVALID_STATE_TRANSITION',
        `Application cannot be rejected from status ${app.status}.`
      );
    }

    app.status = APPLICATION_STATUS.REJECTED;
    app.reviewerId = req.user.id;
    app.decision = 'rejected';
    app.decisionReason = req.body.reason;
    await app.save();

    await recordAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'APPLICATION_REJECTED',
      entityType: 'application',
      entityId: app._id,
      applicationId: app._id,
      summary: `Reviewer rejected ${app.applicationNumber}. Reason: ${req.body.reason}`,
    });

    return sendSuccess(res, { application: app.toJSON() });
  })
);

router.get(
  '/issues',
  asyncHandler(async (req, res) => {
    const { status = 'all' } = req.query;
    const query = status && status !== 'all' ? { status } : {};
    const issues = await Issue.find(query).sort({ updatedAt: -1 });
    const appIds = [...new Set(issues.map((i) => i.applicationId.toString()))];
    const apps = await Application.find({ _id: { $in: appIds } });
    const appMap = Object.fromEntries(apps.map((a) => [a.id, a]));

    return sendSuccess(res, {
      issues: issues.map((iss) => {
        const json = iss.toJSON();
        const app = appMap[json.applicationId];
        return {
          ...json,
          applicationNumber: app?.applicationNumber || '—',
          applicantName: app?.personalDetails?.fullName || 'Applicant',
        };
      }),
    });
  })
);

const updateIssueSchema = z.object({
  status: z.enum([
    ISSUE_STATUS.OPEN,
    ISSUE_STATUS.AWAITING_STUDENT,
    ISSUE_STATUS.UNDER_REVIEW,
    ISSUE_STATUS.RESOLVED,
    ISSUE_STATUS.ESCALATED,
    ISSUE_STATUS.CLOSED,
  ]),
});

router.patch(
  '/issues/:issueId',
  validateBody(updateIssueSchema),
  asyncHandler(async (req, res) => {
    const issue = await Issue.findById(req.params.issueId);
    if (!issue) {
      throw new AppError(404, 'NOT_FOUND', 'Issue not found.');
    }

    issue.status = req.body.status;
    if (req.body.status === ISSUE_STATUS.RESOLVED || req.body.status === ISSUE_STATUS.CLOSED) {
      issue.resolvedAt = new Date();
    } else {
      issue.resolvedAt = null;
    }
    await issue.save();

    await recordAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'ISSUE_STATUS_UPDATED',
      entityType: 'issue',
      entityId: issue._id,
      applicationId: issue.applicationId,
      summary: `Reviewer updated issue "${issue.title}" to ${issue.status}.`,
    });

    return sendSuccess(res, { issue: issue.toJSON() });
  })
);

router.post(
  '/issues/:issueId/notes',
  validateBody(noteSchema),
  asyncHandler(async (req, res) => {
    const issue = await Issue.findById(req.params.issueId);
    if (!issue) {
      throw new AppError(404, 'NOT_FOUND', 'Issue not found.');
    }

    issue.internalNotes.push({
      author: req.user.fullName || req.user.email,
      text: req.body.note,
    });
    await issue.save();

    return sendSuccess(res, { issue: issue.toJSON() });
  })
);

export default router;

