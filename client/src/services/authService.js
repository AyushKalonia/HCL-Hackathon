import { apiRequest, USE_MOCK_API } from './apiClient';
import { DEMO_USERS, delay, mockStore } from './mockData';

export async function login({ email, password }) {
  if (USE_MOCK_API) {
    await delay(250);
    const isAdmin = email?.toLowerCase().includes('admin') || email?.toLowerCase().includes('reviewer');
    const user = isAdmin
      ? { ...DEMO_USERS.admin, email }
      : { ...DEMO_USERS.student, email: email || DEMO_USERS.student.email };
    mockStore.currentUser = user;
    return { user };
  }
  return apiRequest('/auth/login', { method: 'POST', body: { email, password } });
}

export async function register({ email, password, fullName }) {
  if (USE_MOCK_API) {
    await delay(300);
    const user = {
      id: `stu-${Date.now()}`,
      email,
      fullName,
      role: 'student',
    };
    mockStore.currentUser = user;
    return { user };
  }
  return apiRequest('/auth/register', { method: 'POST', body: { email, password, fullName } });
}

export async function demoLogin(role = 'student') {
  if (USE_MOCK_API) {
    await delay(200);
    const user = role === 'admin' ? { ...DEMO_USERS.admin } : { ...DEMO_USERS.student };
    mockStore.currentUser = user;
    return { user };
  }
  return apiRequest('/auth/demo-login', { method: 'POST', body: { role } });
}

export async function logout() {
  if (USE_MOCK_API) {
    await delay(150);
    mockStore.currentUser = null;
    return { ok: true };
  }
  return apiRequest('/auth/logout', { method: 'POST' });
}

export async function getMe() {
  if (USE_MOCK_API) {
    await delay(150);
    if (!mockStore.currentUser) {
      return null;
    }
    return { user: mockStore.currentUser };
  }
  return apiRequest('/auth/me');
}
