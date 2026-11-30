import {
  ALLOWED_MIME_TYPES,
  DOCUMENT_STATUS,
  EXTRACTION_SOURCE,
  ISSUE_STATUS,
  MAX_FILE_SIZE_BYTES,
} from '../utils/constants';
import { ApiError, apiRequest, getDocumentFileUrl, USE_MOCK_API } from './apiClient';
import {
  addMockTimelineEvent,
  delay,
  mockStore,
  recalculateMockCompletion,
  REQUIREMENT_SPECS,
} from './mockData';

export async function getDocumentRequirements() {
  if (USE_MOCK_API) {
    await delay(150);
    return { ...REQUIREMENT_SPECS };
  }
  return apiRequest('/documents/requirements');
}

export async function getMyDocuments() {
  if (USE_MOCK_API) {
    await delay(200);
    return { documents: JSON.parse(JSON.stringify(mockStore.documents)) };
  }
  return apiRequest('/documents/me');
}

export async function getDocumentById(documentId) {
  if (USE_MOCK_API) {
    await delay(150);
    const doc = mockStore.documents.find((d) => d.id === documentId);
    if (!doc) {
      throw new ApiError('NOT_FOUND', 'Document not found', 404);
    }
    return { document: JSON.parse(JSON.stringify(doc)) };
  }
  return apiRequest(`/documents/${documentId}`);
}

export async function uploadDocument({ applicationId, documentType, file }) {
  if (USE_MOCK_API) {
    await delay(500);
    if (!file) {
      throw new ApiError('FILE_INVALID', 'Please select a file to upload.', 400);
    }
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      throw new ApiError('FILE_INVALID', 'Unsupported file type. Upload PDF, JPG, or PNG.', 400);
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new ApiError('FILE_TOO_LARGE', 'File exceeds the 5 MB upload limit.', 400);
    }

    const existing = mockStore.documents.filter(
      (d) => d.documentType === documentType && d.status !== DOCUMENT_STATUS.REPLACED
    );
    const nextVersion = existing.reduce((max, d) => Math.max(max, d.version || 1), 0) + 1;

    existing.forEach((d) => {
      d.status = DOCUMENT_STATUS.REPLACED;
    });

    const newDoc = {
      id: `doc-${Date.now()}`,
      applicationId: applicationId || mockStore.application.id,
      documentType,
      originalName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      version: nextVersion,
      status: DOCUMENT_STATUS.PROCESSED,
      extractionSource: EXTRACTION_SOURCE.FIXTURE,
      extractionConfidence: 0.95,
      extractedFields:
        documentType === 'class12_marksheet'
          ? {
              studentName: 'Aarav Sharma',
              board: 'CBSE',
              passingYear: '2025',
              percentage: '89.5%',
            }
          : {
              studentName: 'Aarav Sharma',
              dateOfBirth: '2006-08-15',
            },
      uploadedAt: new Date().toISOString(),
    };

    mockStore.documents.unshift(newDoc);
    recalculateMockCompletion();

    // Mark missing_document issue as resubmitted if class12_marksheet uploaded
    if (documentType === 'class12_marksheet') {
      const missingIssue = mockStore.issues.find((i) => i.field === 'class12_marksheet');
      if (missingIssue) {
        missingIssue.status = ISSUE_STATUS.RESUBMITTED;
        missingIssue.documentId = newDoc.id;
        missingIssue.applicationValue = file.name;
      }
    }

    addMockTimelineEvent(
      'student',
      'DOCUMENT_UPLOADED',
      `Uploaded ${file.name} (v${nextVersion}) for ${documentType.replace(/_/g, ' ')}.`
    );

    return { document: JSON.parse(JSON.stringify(newDoc)) };
  }

  const formData = new FormData();
  formData.append('applicationId', applicationId);
  formData.append('documentType', documentType);
  formData.append('file', file);

  return apiRequest('/documents/upload', {
    method: 'POST',
    body: formData,
    isFormData: true,
  });
}

export async function deleteDocument(documentId) {
  if (USE_MOCK_API) {
    await delay(200);
    const idx = mockStore.documents.findIndex((d) => d.id === documentId);
    if (idx === -1) {
      throw new ApiError('NOT_FOUND', 'Document not found', 404);
    }
    const [removed] = mockStore.documents.splice(idx, 1);
    recalculateMockCompletion();
    addMockTimelineEvent(
      'student',
      'DOCUMENT_DELETED',
      `Removed document ${removed.originalName}.`
    );
    return { deletedId: documentId };
  }
  return apiRequest(`/documents/${documentId}`, { method: 'DELETE' });
}

export function getPreviewUrl(documentId) {
  if (USE_MOCK_API) {
    return null;
  }
  return getDocumentFileUrl(documentId);
}
