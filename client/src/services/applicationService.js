import { APPLICATION_STATUS, ISSUE_STATUS } from '../utils/constants';
import { apiRequest, USE_MOCK_API } from './apiClient';
import {
  addMockTimelineEvent,
  delay,
  mockStore,
  recalculateMockCompletion,
} from './mockData';

export async function getMyApplication() {
  if (USE_MOCK_API) {
    await delay(200);
    recalculateMockCompletion();
    return { application: JSON.parse(JSON.stringify(mockStore.application)) };
  }
  return apiRequest('/applications/me');
}

export async function createApplication({ programName, intake }) {
  if (USE_MOCK_API) {
    await delay(250);
    mockStore.application = {
      ...mockStore.application,
      programName,
      intake,
      status: APPLICATION_STATUS.DRAFT,
      updatedAt: new Date().toISOString(),
    };
    addMockTimelineEvent(
      'student',
      'APPLICATION_CREATED',
      `Created draft application for ${programName} (${intake}).`
    );
    return { application: JSON.parse(JSON.stringify(mockStore.application)) };
  }
  return apiRequest('/applications', { method: 'POST', body: { programName, intake } });
}

export async function updateMyApplication(payload) {
  if (USE_MOCK_API) {
    await delay(250);
    const app = mockStore.application;
    if (payload.personalDetails) {
      app.personalDetails = { ...app.personalDetails, ...payload.personalDetails };
    }
    if (payload.academicDetails) {
      app.academicDetails = { ...app.academicDetails, ...payload.academicDetails };
    }
    if (payload.programName) app.programName = payload.programName;
    if (payload.intake) app.intake = payload.intake;
    app.updatedAt = new Date().toISOString();

    // Update DOB issue applicationValue if edited
    const dobIssue = mockStore.issues.find((i) => i.field === 'dateOfBirth');
    if (dobIssue && payload.personalDetails?.dateOfBirth) {
      dobIssue.applicationValue = payload.personalDetails.dateOfBirth;
      if (payload.personalDetails.dateOfBirth === '2006-08-15') {
        dobIssue.status = ISSUE_STATUS.RESUBMITTED;
      }
    }

    recalculateMockCompletion();
    addMockTimelineEvent('student', 'APPLICATION_UPDATED', 'Saved application draft updates.');
    return { application: JSON.parse(JSON.stringify(app)) };
  }
  return apiRequest('/applications/me', { method: 'PATCH', body: payload });
}

export async function submitApplication() {
  if (USE_MOCK_API) {
    await delay(300);
    const app = mockStore.application;
    const wasActionRequired = app.status === APPLICATION_STATUS.ACTION_REQUIRED;
    app.status = wasActionRequired ? APPLICATION_STATUS.UNDER_REVIEW : APPLICATION_STATUS.SUBMITTED;
    app.submittedAt = new Date().toISOString();
    app.updatedAt = new Date().toISOString();
    addMockTimelineEvent(
      'student',
      wasActionRequired ? 'APPLICATION_RESUBMITTED' : 'APPLICATION_SUBMITTED',
      wasActionRequired
        ? 'Resubmitted corrected application for reviewer verification.'
        : `Submitted application ${app.applicationNumber} for review.`
    );
    return { application: JSON.parse(JSON.stringify(app)) };
  }
  return apiRequest('/applications/submit', { method: 'POST' });
}

export async function getApplicationProgress() {
  if (USE_MOCK_API) {
    await delay(150);
    recalculateMockCompletion();
    return { ...mockStore.application.completion };
  }
  return apiRequest('/applications/me/progress');
}

export async function getApplicationTimeline() {
  if (USE_MOCK_API) {
    await delay(180);
    return { timeline: JSON.parse(JSON.stringify(mockStore.timeline)) };
  }
  return apiRequest('/applications/me/timeline');
}
