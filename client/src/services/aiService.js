import { ApiError, apiRequest, USE_MOCK_API } from './apiClient';
import { delay, mockStore } from './mockData';

export async function getIssueExplanation(issueId) {
  if (USE_MOCK_API) {
    await delay(350);
    const issue = mockStore.issues.find((i) => i.id === issueId);
    if (!issue) {
      throw new ApiError('NOT_FOUND', 'Issue not found', 404);
    }

    if (issue.field === 'dateOfBirth') {
      return {
        title: 'Why your Date of Birth was flagged',
        explanation:
          'Your application form currently lists your Date of Birth as 2007-08-15, while your uploaded Class 10 Marksheet shows 2006-08-15. Universities use your Class 10 Marksheet as the primary proof of Date of Birth, so both must match.',
        studentAction:
          'Go to Personal Details and change your Date of Birth to 2006-08-15 if the marksheet is correct, then submit your correction.',
      };
    }

    return {
      title: issue.title,
      explanation: `${issue.description} Resolving this lets our admissions team complete your eligibility check without extra back-and-forth.`,
      studentAction: issue.studentAction,
    };
  }

  return apiRequest(`/ai/issue-explanation/${issueId}`, { method: 'POST' });
}

export async function askVectorAI(message) {
  if (USE_MOCK_API) {
    await delay(420);
    const lower = message.toLowerCase();
    const app = mockStore.application;
    const openIssues = mockStore.issues.filter(
      (i) => i.status === 'open' || i.status === 'awaiting_student'
    );

    if (lower.includes('offline') || lower.includes('simulate_unavailable')) {
      throw new ApiError(
        'AI_UNAVAILABLE',
        'Vector AI is temporarily unavailable. Showing your deterministic status summary instead.',
        503
      );
    }

    if (lower.includes('document') || lower.includes('missing')) {
      const missingDocs = app.completion?.missingDocuments || [];
      return {
        answer:
          missingDocs.length > 0
            ? `You are currently missing ${missingDocs.length} required document(s): ${missingDocs
                .map((d) => d.replace(/_/g, ' '))
                .join(', ')}. You can upload a PDF, JPG, or PNG (up to 5 MB) from the Documents page.`
            : 'All 4 required documents (Class 10 Marksheet, Class 12 Marksheet, Identity Document, and Transfer Certificate) have been uploaded.',
        groundedIn: ['Application EV-2026-0001', 'Document Requirements'],
      };
    }

    if (lower.includes('dob') || lower.includes('birth') || lower.includes('mismatch')) {
      return {
        answer:
          'Your Class 10 Marksheet shows Date of Birth 2006-08-15, whereas your application form has 2007-08-15. Update your Date of Birth in the Application Form or respond on the Issue Detail page to resubmit for verification.',
        groundedIn: ['Issue #iss-dob-001', 'Class 10 Marksheet'],
      };
    }

    return {
      answer: `Your application ${app.applicationNumber} for ${app.programName} (${app.intake}) is currently "${app.status.replace(
        /_/g,
        ' '
      )}" with ${app.completion?.percentage ?? 0}% completion. ${
        openIssues.length > 0
          ? `There are ${openIssues.length} open item(s) waiting for your action: ${openIssues
              .map((i) => i.title)
              .join('; ')}.`
          : 'There are no open issues requiring your action right now.'
      }`,
      groundedIn: [`Application ${app.applicationNumber}`, 'Active Issues'],
    };
  }

  return apiRequest('/ai/student-chat', {
    method: 'POST',
    body: { message },
  });
}

export async function getApplicationSummary(applicationId) {
  if (USE_MOCK_API) {
    await delay(320);
    const isPrimary = applicationId === mockStore.application.id;
    const app = isPrimary
      ? mockStore.application
      : mockStore.extraApplications?.find((a) => a.id === applicationId);

    if (!app) {
      throw new ApiError('NOT_FOUND', 'Application not found', 404);
    }

    const appIssues = isPrimary
      ? mockStore.issues
      : app.issues || [];
    const openIssues = appIssues.filter(
      (i) => i.status !== 'resolved' && i.status !== 'closed'
    );

    return {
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
          : 'All validation checks currently clear.',
      ],
      suggestedNextAction:
        openIssues.length > 0
          ? 'Review flagged discrepancies and request or confirm student corrections.'
          : 'Confirm supporting documents and record final human verification.',
      advisoryOnly: true,
    };
  }

  return apiRequest(`/ai/application-summary/${applicationId}`, { method: 'POST' });
}
