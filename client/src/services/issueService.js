import { APPLICATION_STATUS, ISSUE_STATUS } from '../utils/constants';
import { ApiError, apiRequest, USE_MOCK_API } from './apiClient';
import {
  addMockTimelineEvent,
  delay,
  mockStore,
  recalculateMockCompletion,
} from './mockData';

export async function getMyIssues() {
  if (USE_MOCK_API) {
    await delay(200);
    return { issues: JSON.parse(JSON.stringify(mockStore.issues)) };
  }
  return apiRequest('/issues/me');
}

export async function getIssueById(issueId) {
  if (USE_MOCK_API) {
    await delay(150);
    const issue = mockStore.issues.find((i) => i.id === issueId);
    if (!issue) {
      throw new ApiError('NOT_FOUND', 'Issue not found', 404);
    }
    return { issue: JSON.parse(JSON.stringify(issue)) };
  }
  return apiRequest(`/issues/${issueId}`);
}

export async function respondToIssue(issueId, { responseMessage, updatedFields }) {
  if (USE_MOCK_API) {
    await delay(300);
    const issue = mockStore.issues.find((i) => i.id === issueId);
    if (!issue) {
      throw new ApiError('NOT_FOUND', 'Issue not found', 404);
    }
    if (!responseMessage?.trim()) {
      throw new ApiError('VALIDATION_ERROR', 'Please include a short note explaining your correction.', 400);
    }

    if (updatedFields?.dateOfBirth) {
      mockStore.application.personalDetails.dateOfBirth = updatedFields.dateOfBirth;
      issue.applicationValue = updatedFields.dateOfBirth;
    }

    issue.status = ISSUE_STATUS.RESUBMITTED;
    issue.studentResponse = responseMessage;
    issue.updatedAt = new Date().toISOString();

    const stillAwaiting = mockStore.issues.some(
      (i) => i.status === ISSUE_STATUS.AWAITING_STUDENT || i.status === ISSUE_STATUS.OPEN
    );
    if (!stillAwaiting) {
      mockStore.application.status = APPLICATION_STATUS.UNDER_REVIEW;
    }

    recalculateMockCompletion();
    addMockTimelineEvent(
      'student',
      'ISSUE_RESPONDED',
      `Submitted correction for "${issue.title}": ${responseMessage}`
    );

    return {
      issue: JSON.parse(JSON.stringify(issue)),
      application: JSON.parse(JSON.stringify(mockStore.application)),
    };
  }

  return apiRequest(`/issues/${issueId}/respond`, {
    method: 'POST',
    body: { responseMessage, updatedFields },
  });
}
