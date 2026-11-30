export const ROLES = {
  STUDENT: 'student',
  REVIEWER: 'reviewer',
  ADMIN: 'admin',
};

export const APPLICATION_STATUS = {
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  UNDER_REVIEW: 'under_review',
  ACTION_REQUIRED: 'action_required',
  VERIFIED: 'verified',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
};

export const ALLOWED_APPLICATION_TRANSITIONS = {
  [APPLICATION_STATUS.DRAFT]: [APPLICATION_STATUS.SUBMITTED, APPLICATION_STATUS.WITHDRAWN],
  [APPLICATION_STATUS.SUBMITTED]: [
    APPLICATION_STATUS.UNDER_REVIEW,
    APPLICATION_STATUS.ACTION_REQUIRED,
    APPLICATION_STATUS.VERIFIED,
    APPLICATION_STATUS.REJECTED,
    APPLICATION_STATUS.WITHDRAWN,
  ],
  [APPLICATION_STATUS.UNDER_REVIEW]: [
    APPLICATION_STATUS.ACTION_REQUIRED,
    APPLICATION_STATUS.VERIFIED,
    APPLICATION_STATUS.REJECTED,
  ],
  [APPLICATION_STATUS.ACTION_REQUIRED]: [
    APPLICATION_STATUS.UNDER_REVIEW,
    APPLICATION_STATUS.SUBMITTED,
    APPLICATION_STATUS.VERIFIED,
    APPLICATION_STATUS.REJECTED,
  ],
  [APPLICATION_STATUS.VERIFIED]: [],
  [APPLICATION_STATUS.REJECTED]: [],
  [APPLICATION_STATUS.WITHDRAWN]: [],
};

export const ISSUE_STATUS = {
  OPEN: 'open',
  AWAITING_STUDENT: 'awaiting_student',
  RESUBMITTED: 'resubmitted',
  UNDER_REVIEW: 'under_review',
  RESOLVED: 'resolved',
  ESCALATED: 'escalated',
  CLOSED: 'closed',
};

export const ISSUE_TYPE = {
  MISSING_DOCUMENT: 'missing_document',
  FIELD_MISMATCH: 'field_mismatch',
  MISSING_FIELD: 'missing_field',
  DOCUMENT_QUALITY: 'document_quality',
  INVALID_FILE: 'invalid_file',
  LOW_CONFIDENCE: 'low_confidence',
};

export const DOCUMENT_TYPE = {
  CLASS10_MARKSHEET: 'class10_marksheet',
  CLASS12_MARKSHEET: 'class12_marksheet',
  IDENTITY_DOCUMENT: 'identity_document',
  TRANSFER_CERTIFICATE: 'transfer_certificate',
};

export const DOCUMENT_STATUS = {
  UPLOADED: 'uploaded',
  PROCESSING: 'processing',
  PROCESSED: 'processed',
  NEEDS_REVIEW: 'needs_review',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  REPLACED: 'replaced',
};

export const EXTRACTION_SOURCE = {
  OCR: 'ocr',
  FIXTURE: 'fixture',
  MANUAL: 'manual',
};

export const REQUIRED_DOCUMENT_SPECS = [
  {
    documentType: DOCUMENT_TYPE.CLASS10_MARKSHEET,
    label: 'Class 10 Marksheet',
    description: 'Official secondary school marksheet showing Date of Birth and percentage.',
    required: true,
  },
  {
    documentType: DOCUMENT_TYPE.CLASS12_MARKSHEET,
    label: 'Class 12 Marksheet',
    description: 'Senior secondary marksheet or provisional board result.',
    required: true,
  },
  {
    documentType: DOCUMENT_TYPE.IDENTITY_DOCUMENT,
    label: 'Identity Document',
    description: 'Government-issued photo ID (Aadhaar, Passport, or National ID).',
    required: true,
  },
  {
    documentType: DOCUMENT_TYPE.TRANSFER_CERTIFICATE,
    label: 'Transfer Certificate',
    description: 'School leaving / transfer certificate from last attended institution.',
    required: true,
  },
];

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

