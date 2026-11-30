import { ApiError, apiRequest, USE_MOCK_API } from './apiClient';
import { addMockTimelineEvent, delay, mockStore } from './mockData';
import { APPLICATION_STATUS, DOCUMENT_STATUS, ISSUE_STATUS } from '../utils/constants';

function buildPrimaryAdminRecord() {
  const app = mockStore.application;
  return {
    ...app,
    documents: mockStore.documents,
    issues: mockStore.issues,
    timeline: mockStore.timeline,
  };
}

function getAllMockApplications() {
  return [buildPrimaryAdminRecord(), ...(mockStore.extraApplications || [])];
}

function findMockApplication(applicationId) {
  if (applicationId === mockStore.application.id) {
    return { isPrimary: true, app: mockStore.application };
  }
  const extra = (mockStore.extraApplications || []).find((a) => a.id === applicationId);
  if (!extra) return null;
  return { isPrimary: false, app: extra };
}

function buildComparisonRows(app, docs) {
  const p = app.personalDetails || {};
  const a = app.academicDetails || {};
  const c10 = docs.find(
    (d) => d.documentType === 'class10_marksheet' && d.status !== DOCUMENT_STATUS.REPLACED
  );
  const c12 = docs.find(
    (d) => d.documentType === 'class12_marksheet' && d.status !== DOCUMENT_STATUS.REPLACED
  );

  const normalize = (v) => String(v || '').trim().toLowerCase();

  const rows = [
    {
      field: 'Full Name',
      applicationValue: p.fullName || '—',
      documentValue: c10?.extractedFields?.studentName || 'Not extracted',
      confidence: c10?.extractionConfidence ?? null,
      result: !c10
        ? 'missing'
        : normalize(p.fullName) === normalize(c10.extractedFields?.studentName)
        ? 'match'
        : 'mismatch',
    },
    {
      field: 'Date of Birth',
      applicationValue: p.dateOfBirth || '—',
      documentValue: c10?.extractedFields?.dateOfBirth || 'Not extracted',
      confidence: c10?.extractionConfidence ?? null,
      result: !c10
        ? 'missing'
        : normalize(p.dateOfBirth) === normalize(c10.extractedFields?.dateOfBirth)
        ? 'match'
        : 'mismatch',
    },
    {
      field: 'Class 10 Percentage',
      applicationValue: a.class10Percentage ? `${a.class10Percentage}%` : '—',
      documentValue: c10?.extractedFields?.percentage || 'Not extracted',
      confidence: c10?.extractionConfidence ?? null,
      result: !c10
        ? 'missing'
        : normalize(a.class10Percentage).replace('%', '') ===
          normalize(c10.extractedFields?.percentage).replace('%', '')
        ? 'match'
        : 'mismatch',
    },
    {
      field: 'Class 12 Marksheet',
      applicationValue: a.class12Percentage ? `${a.class12Percentage}% (${a.class12Board})` : '—',
      documentValue: c12 ? c12.extractedFields?.percentage || 'Uploaded' : 'Missing document',
      confidence: c12?.extractionConfidence ?? null,
      result: !c12 ? 'missing' : 'match',
    },
  ];

  return rows;
}

export async function getAdminDashboard() {
  if (USE_MOCK_API) {
    await delay();
    const apps = getAllMockApplications();
    const statusCounts = {
      draft: 0,
      submitted: 0,
      under_review: 0,
      action_required: 0,
      verified: 0,
      rejected: 0,
    };
    let openIssues = 0;

    apps.forEach((app) => {
      if (statusCounts[app.status] !== undefined) {
        statusCounts[app.status] += 1;
      }
      openIssues += (app.issues || []).filter(
        (i) => i.status !== ISSUE_STATUS.RESOLVED && i.status !== ISSUE_STATUS.CLOSED
      ).length;
    });

    return {
      totalApplications: apps.length,
      pendingReview: statusCounts.submitted + statusCounts.under_review,
      actionRequired: statusCounts.action_required,
      verified: statusCounts.verified,
      rejected: statusCounts.rejected,
      openIssues,
      statusCounts,
      recentApplications: apps.map((a) => ({
        id: a.id,
        applicationNumber: a.applicationNumber,
        applicantName: a.personalDetails?.fullName || 'Applicant',
        programName: a.programName,
        intake: a.intake,
        status: a.status,
        completionPercentage: a.completion?.percentage ?? 0,
        openIssueCount: (a.issues || []).filter(
          (i) => i.status !== ISSUE_STATUS.RESOLVED && i.status !== ISSUE_STATUS.CLOSED
        ).length,
        submittedAt: a.submittedAt || a.updatedAt,
      })),
    };
  }

  return apiRequest('/admin/dashboard');
}

export async function getAdminApplications({ search = '', status = 'all', page = 1, limit = 20 } = {}) {
  if (USE_MOCK_API) {
    await delay();
    let list = getAllMockApplications().map((a) => ({
      id: a.id,
      applicationNumber: a.applicationNumber,
      applicantName: a.personalDetails?.fullName || 'Applicant',
      email: a.personalDetails?.email || '',
      programName: a.programName,
      intake: a.intake,
      status: a.status,
      completionPercentage: a.completion?.percentage ?? 0,
      openIssueCount: (a.issues || []).filter(
        (i) => i.status !== ISSUE_STATUS.RESOLVED && i.status !== ISSUE_STATUS.CLOSED
      ).length,
      submittedAt: a.submittedAt || a.updatedAt,
      updatedAt: a.updatedAt,
    }));

    if (status && status !== 'all') {
      list = list.filter((item) => item.status === status);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (item) =>
          item.applicantName.toLowerCase().includes(q) ||
          item.applicationNumber.toLowerCase().includes(q) ||
          item.email.toLowerCase().includes(q) ||
          item.programName.toLowerCase().includes(q)
      );
    }

    return {
      applications: list,
      total: list.length,
      page,
      limit,
    };
  }

  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (status && status !== 'all') params.set('status', status);
  params.set('page', String(page));
  params.set('limit', String(limit));

  return apiRequest(`/admin/applications?${params.toString()}`);
}

export async function getAdminApplicationDetail(applicationId) {
  if (USE_MOCK_API) {
    await delay();
    const found = findMockApplication(applicationId);
    if (!found) {
      throw new ApiError('NOT_FOUND', 'Application not found', 404);
    }

    const docs = found.isPrimary ? mockStore.documents : found.app.documents || [];
    const issues = found.isPrimary ? mockStore.issues : found.app.issues || [];
    const timeline = found.isPrimary ? mockStore.timeline : found.app.timeline || [];

    return {
      application: found.app,
      documents: docs,
      issues,
      timeline,
      comparisons: buildComparisonRows(found.app, docs),
    };
  }

  return apiRequest(`/admin/applications/${applicationId}`);
}

export async function requestApplicationCorrection(applicationId, { issueIds = [], message }) {
  if (USE_MOCK_API) {
    await delay();
    const found = findMockApplication(applicationId);
    if (!found) throw new ApiError('NOT_FOUND', 'Application not found', 404);

    found.app.status = APPLICATION_STATUS.ACTION_REQUIRED;
    found.app.updatedAt = new Date().toISOString();

    const issues = found.isPrimary ? mockStore.issues : found.app.issues || [];
    issues.forEach((iss) => {
      if (issueIds.length === 0 || issueIds.includes(iss.id)) {
        if (iss.status !== ISSUE_STATUS.RESOLVED) {
          iss.status = ISSUE_STATUS.AWAITING_STUDENT;
          iss.updatedAt = new Date().toISOString();
        }
      }
    });

    if (found.isPrimary) {
      addMockTimelineEvent('reviewer', 'CORRECTION_REQUESTED', message);
    } else {
      found.app.timeline = [
        {
          id: `aud-${Date.now()}`,
          actorRole: 'reviewer',
          action: 'CORRECTION_REQUESTED',
          summary: message,
          createdAt: new Date().toISOString(),
        },
        ...(found.app.timeline || []),
      ];
    }

    return { application: found.app };
  }

  return apiRequest(`/admin/applications/${applicationId}/request-correction`, {
    method: 'POST',
    body: { issueIds, message },
  });
}

export async function verifyApplication(applicationId, { reviewNote }) {
  if (USE_MOCK_API) {
    await delay();
    const found = findMockApplication(applicationId);
    if (!found) throw new ApiError('NOT_FOUND', 'Application not found', 404);

    found.app.status = APPLICATION_STATUS.VERIFIED;
    found.app.decisionReason = reviewNote || 'Verified by admissions reviewer.';
    found.app.updatedAt = new Date().toISOString();

    const issues = found.isPrimary ? mockStore.issues : found.app.issues || [];
    issues.forEach((iss) => {
      iss.status = ISSUE_STATUS.RESOLVED;
      iss.updatedAt = new Date().toISOString();
    });

    const summary = `Reviewer marked application ${found.app.applicationNumber} verified. Note: ${found.app.decisionReason}`;
    if (found.isPrimary) {
      addMockTimelineEvent('reviewer', 'APPLICATION_VERIFIED', summary);
    } else {
      found.app.timeline = [
        {
          id: `aud-${Date.now()}`,
          actorRole: 'reviewer',
          action: 'APPLICATION_VERIFIED',
          summary,
          createdAt: new Date().toISOString(),
        },
        ...(found.app.timeline || []),
      ];
    }

    return { application: found.app };
  }

  return apiRequest(`/admin/applications/${applicationId}/verify`, {
    method: 'POST',
    body: { reviewNote },
  });
}

export async function rejectApplication(applicationId, { reason }) {
  if (USE_MOCK_API) {
    await delay();
    const found = findMockApplication(applicationId);
    if (!found) throw new ApiError('NOT_FOUND', 'Application not found', 404);

    found.app.status = APPLICATION_STATUS.REJECTED;
    found.app.decisionReason = reason;
    found.app.updatedAt = new Date().toISOString();

    const summary = `Reviewer rejected application ${found.app.applicationNumber}. Reason: ${reason}`;
    if (found.isPrimary) {
      addMockTimelineEvent('reviewer', 'APPLICATION_REJECTED', summary);
    } else {
      found.app.timeline = [
        {
          id: `aud-${Date.now()}`,
          actorRole: 'reviewer',
          action: 'APPLICATION_REJECTED',
          summary,
          createdAt: new Date().toISOString(),
        },
        ...(found.app.timeline || []),
      ];
    }

    return { application: found.app };
  }

  return apiRequest(`/admin/applications/${applicationId}/reject`, {
    method: 'POST',
    body: { reason },
  });
}

export async function getAdminIssues({ status = 'all' } = {}) {
  if (USE_MOCK_API) {
    await delay();
    const all = getAllMockApplications().flatMap((app) =>
      (app.issues || []).map((iss) => ({
        ...iss,
        applicationNumber: app.applicationNumber,
        applicantName: app.personalDetails?.fullName || 'Applicant',
      }))
    );

    const filtered = status && status !== 'all' ? all.filter((i) => i.status === status) : all;
    return { issues: filtered };
  }

  const query = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
  return apiRequest(`/admin/issues${query}`);
}

export async function addIssueInternalNote(issueId, note) {
  if (USE_MOCK_API) {
    await delay();
    const allApps = getAllMockApplications();
    for (const app of allApps) {
      const iss = (app.issues || []).find((i) => i.id === issueId);
      if (iss) {
        if (!iss.internalNotes) iss.internalNotes = [];
        iss.internalNotes.push({
          id: `note-${Date.now()}`,
          author: 'Dr. Meera Nair',
          text: note,
          createdAt: new Date().toISOString(),
        });
        return { issue: iss };
      }
    }
    throw new ApiError('NOT_FOUND', 'Issue not found', 404);
  }

  return apiRequest(`/admin/issues/${issueId}/notes`, {
    method: 'POST',
    body: { note },
  });
}

