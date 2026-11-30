import { env } from '../../config/env.js';

export async function requestOcrExtraction({
  buffer,
  mimeType,
  originalName,
  documentType,
  authToken,
}) {
  const formData = new FormData();
  const blob = new Blob([buffer], { type: mimeType });
  formData.append('file', blob, originalName || 'document');
  formData.append('documentType', documentType);

  const response = await fetch(`${env.ai.serviceUrl}/api/assistant/ocr-extract`, {
    method: 'POST',
    headers: {
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    },
    body: formData,
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) {
    const errMsg = payload?.error?.message || `OCR service returned ${response.status}`;
    throw new Error(errMsg);
  }

  return payload.data;
}

