import { apiRequest } from './apiClient';

export async function getIssueExplanation(issueId) {
  return apiRequest(`/ai/issue-explanation/${issueId}`, { method: 'POST' });
}

export async function askVectorAI(message) {
  return apiRequest('/ai/student-chat', {
    method: 'POST',
    body: { message },
  });
}

export async function getApplicationSummary(applicationId) {
  return apiRequest(`/ai/application-summary/${applicationId}`, { method: 'POST' });
}

export async function reanalyzeDocument(documentId) {
  return apiRequest(`/ai/document-analysis/${documentId}`, { method: 'POST' });
}
