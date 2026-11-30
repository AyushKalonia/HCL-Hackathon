import { apiRequest } from './apiClient';

export async function getAdminDashboard() {
  return apiRequest('/admin/dashboard');
}

export async function getAdminApplications({ search = '', status = 'all', page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (status && status !== 'all') params.set('status', status);
  params.set('page', String(page));
  params.set('limit', String(limit));

  return apiRequest(`/admin/applications?${params.toString()}`);
}

export async function getAdminApplicationDetail(applicationId) {
  return apiRequest(`/admin/applications/${applicationId}`);
}

export async function requestApplicationCorrection(applicationId, { issueIds = [], message }) {
  return apiRequest(`/admin/applications/${applicationId}/request-correction`, {
    method: 'POST',
    body: { issueIds, message },
  });
}

export async function verifyApplication(applicationId, { reviewNote }) {
  return apiRequest(`/admin/applications/${applicationId}/verify`, {
    method: 'POST',
    body: { reviewNote },
  });
}

export async function rejectApplication(applicationId, { reason }) {
  return apiRequest(`/admin/applications/${applicationId}/reject`, {
    method: 'POST',
    body: { reason },
  });
}

export async function getAdminIssues({ status = 'all' } = {}) {
  const query = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
  return apiRequest(`/admin/issues${query}`);
}

export async function addIssueInternalNote(issueId, note) {
  return apiRequest(`/admin/issues/${issueId}/notes`, {
    method: 'POST',
    body: { note },
  });
}

export async function updateAdminIssueStatus(issueId, status) {
  return apiRequest(`/admin/issues/${issueId}`, {
    method: 'PATCH',
    body: { status },
  });
}

export async function runApplicationValidation(applicationId) {
  return apiRequest(`/validation/application/${applicationId}`, {
    method: 'POST',
  });
}
