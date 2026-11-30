import { ApiError, apiRequest, getDocumentFileUrl } from './apiClient';
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE_BYTES } from '../utils/constants';

export async function getDocumentRequirements() {
  return apiRequest('/documents/requirements');
}

export async function getMyDocuments() {
  return apiRequest('/documents/me');
}

export async function getDocumentById(documentId) {
  return apiRequest(`/documents/${documentId}`);
}

export async function uploadDocument({ applicationId, documentType, file }) {
  if (!file || file.size === 0) {
    throw new ApiError('FILE_INVALID', 'Please select a non-empty file.', 400);
  }
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    throw new ApiError(
      'FILE_INVALID',
      'Unsupported file type. Only PDF, JPG, and PNG files are allowed.',
      400
    );
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new ApiError('FILE_TOO_LARGE', 'File size exceeds the 5 MB limit.', 400);
  }

  const formData = new FormData();
  if (applicationId) formData.append('applicationId', applicationId);
  formData.append('documentType', documentType);
  formData.append('file', file);

  return apiRequest('/documents/upload', {
    method: 'POST',
    body: formData,
    isFormData: true,
  });
}

export async function deleteDocument(documentId) {
  return apiRequest(`/documents/${documentId}`, { method: 'DELETE' });
}

export function getPreviewUrl(documentId) {
  return getDocumentFileUrl(documentId);
}
