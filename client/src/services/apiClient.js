export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const USE_MOCK_API = import.meta.env.VITE_USE_MOCK_API === 'true';

export class ApiError extends Error {
  constructor(code, message, status = 400, details = []) {
    super(message || 'An unexpected error occurred');
    this.name = 'ApiError';
    this.code = code || 'INTERNAL_ERROR';
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, isFormData = false } = options;

  const config = {
    method,
    credentials: 'include',
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
  };

  if (body !== undefined) {
    config.body = isFormData ? body : JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, config);
  } catch {
    throw new ApiError(
      'NETWORK_ERROR',
      'Unable to reach the EduVector server. Please check your connection or server status.',
      0
    );
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  }

  if (!response.ok || (payload && payload.success === false)) {
    const err = payload?.error || {};
    throw new ApiError(
      err.code || (response.status === 401 ? 'AUTH_REQUIRED' : 'INTERNAL_ERROR'),
      err.message || `Request failed with status ${response.status}`,
      response.status,
      err.details || []
    );
  }

  return payload?.data !== undefined ? payload.data : payload;
}

export function getDocumentFileUrl(documentId) {
  return `${API_BASE_URL}/documents/${documentId}/file`;
}
