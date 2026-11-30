import { apiRequest } from './apiClient';

export async function login({ email, password }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: { email: email.trim().toLowerCase(), password },
  });
}

export async function register({ email, password, fullName }) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: {
      email: email.trim().toLowerCase(),
      password,
      fullName: fullName.trim(),
    },
  });
}

export async function demoLogin(role = 'student') {
  return apiRequest('/auth/demo-login', {
    method: 'POST',
    body: { role },
  });
}

export async function logout() {
  return apiRequest('/auth/logout', { method: 'POST' });
}

export async function getMe() {
  return apiRequest('/auth/me');
}
