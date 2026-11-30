import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { AppError, asyncHandler, sendSuccess } from '../../utils/apiResponse.js';
import { ROLES } from '../../utils/constants.js';
import { Application } from '../applications/application.model.js';
import { Issue } from '../issues/issue.model.js';

const router = Router();

const chatSchema = z.object({
  message: z.string().min(1, 'Message is required').max(1000),
});

router.use(requireAuth);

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

    // Deterministic grounded explanation fallback (extended by Deepanshu's Gemini adapter)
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

router.post(
  '/student-chat',
  requireRole(ROLES.STUDENT),
  validateBody(chatSchema),
  asyncHandler(async (req, res) => {
    const app = await Application.findOne({ studentId: req.user.id });
    const issues = app
      ? await Issue.find({
          applicationId: app._id,
          status: { $nin: ['resolved', 'closed'] },
        })
      : [];

    if (!app) {
      return sendSuccess(res, {
        answer:
          'You have not started an application yet. Open the Application Form page to begin your B.Tech Computer Science (2026) application.',
        groundedIn: ['Admissions FAQ'],
      });
    }

    const missingDocs = app.completion?.missingDocuments || [];
    const lower = req.body.message.toLowerCase();

    if (lower.includes('document') || lower.includes('missing')) {
      return sendSuccess(res, {
        answer:
          missingDocs.length > 0
            ? `You are missing ${missingDocs.length} required document(s): ${missingDocs
                .map((d) => d.replace(/_/g, ' '))
                .join(', ')}. Upload a PDF, JPG, or PNG (up to 5 MB) on the Documents page.`
            : 'All 4 required documents (Class 10 Marksheet, Class 12 Marksheet, Identity Document, Transfer Certificate) are uploaded.',
        groundedIn: [`Application ${app.applicationNumber}`, 'Document Checklist'],
      });
    }

    return sendSuccess(res, {
      answer: `Your application ${app.applicationNumber} (${app.programName}, ${app.intake}) is "${app.status.replace(
        /_/g,
        ' '
      )}" at ${app.completion?.percentage ?? 0}% completion. ${
        issues.length > 0
          ? `Open item(s): ${issues.map((i) => i.title).join('; ')}.`
          : 'No open issues require action right now.'
      }`,
      groundedIn: [`Application ${app.applicationNumber}`, 'Active Issues'],
    });
  })
);

export default router;

