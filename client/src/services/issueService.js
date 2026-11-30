import { apiRequest } from './apiClient';

export async function getMyIssues() {
  return apiRequest('/issues/me');
}

export async function getIssueById(issueId) {
  return apiRequest(`/issues/${issueId}`);
}

export async function respondToIssue(issueId, { responseMessage, updatedFields }) {
  return apiRequest(`/issues/${issueId}/respond`, {
    method: 'POST',
    body: { responseMessage, updatedFields },
  });
}
