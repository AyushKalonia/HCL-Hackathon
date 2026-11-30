import { apiRequest } from './apiClient';

export async function getMyApplication() {
  return apiRequest('/applications/me');
}

export async function createApplication(payload) {
  return apiRequest('/applications', { method: 'POST', body: payload });
}

export async function updateMyApplication(payload) {
  return apiRequest('/applications/me', { method: 'PATCH', body: payload });
}

export async function submitApplication() {
  return apiRequest('/applications/submit', { method: 'POST' });
}

export async function getApplicationProgress() {
  return apiRequest('/applications/me/progress');
}

export async function getApplicationTimeline() {
  return apiRequest('/applications/me/timeline');
}
