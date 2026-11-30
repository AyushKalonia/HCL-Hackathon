export const APPLICATION_STATUS = {
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  UNDER_REVIEW: 'under_review',
  ACTION_REQUIRED: 'action_required',
  VERIFIED: 'verified',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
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

export const DOCUMENT_TYPE_LABELS = {
  [DOCUMENT_TYPE.CLASS10_MARKSHEET]: 'Class 10 Marksheet',
  [DOCUMENT_TYPE.CLASS12_MARKSHEET]: 'Class 12 Marksheet',
  [DOCUMENT_TYPE.IDENTITY_DOCUMENT]: 'Identity Document (Aadhaar / Passport / Govt ID)',
  [DOCUMENT_TYPE.TRANSFER_CERTIFICATE]: 'Transfer Certificate',
};

export const DOCUMENT_TYPE_SHORT_LABELS = {
  [DOCUMENT_TYPE.CLASS10_MARKSHEET]: 'Class 10 Marksheet',
  [DOCUMENT_TYPE.CLASS12_MARKSHEET]: 'Class 12 Marksheet',
  [DOCUMENT_TYPE.IDENTITY_DOCUMENT]: 'Identity Document',
  [DOCUMENT_TYPE.TRANSFER_CERTIFICATE]: 'Transfer Certificate',
};

export const ISSUE_TYPE_LABELS = {
  [ISSUE_TYPE.MISSING_DOCUMENT]: 'Missing Document',
  [ISSUE_TYPE.FIELD_MISMATCH]: 'Field Mismatch',
  [ISSUE_TYPE.MISSING_FIELD]: 'Missing Field',
  [ISSUE_TYPE.DOCUMENT_QUALITY]: 'Document Quality',
  [ISSUE_TYPE.INVALID_FILE]: 'Invalid File',
  [ISSUE_TYPE.LOW_CONFIDENCE]: 'Low Confidence Extraction',
};

export const EXTRACTION_SOURCE_META = {
  [EXTRACTION_SOURCE.OCR]: {
    label: 'OCR',
    description: 'Extracted via live AI OCR',
    tone: 'blue',
  },
  [EXTRACTION_SOURCE.FIXTURE]: {
    label: 'Fixture data',
    description: 'Simulated synthetic fixture extraction',
    tone: 'purple',
  },
  [EXTRACTION_SOURCE.MANUAL]: {
    label: 'Manual',
    description: 'Entered or verified manually',
    tone: 'slate',
  },
};

export const STATUS_META = {
  // Application statuses
  draft: { label: 'Draft', tone: 'slate' },
  submitted: { label: 'Submitted', tone: 'blue' },
  under_review: { label: 'Under Review', tone: 'blue' },
  action_required: { label: 'Action Required', tone: 'amber' },
  verified: { label: 'Verified', tone: 'emerald' },
  rejected: { label: 'Rejected', tone: 'rose' },
  withdrawn: { label: 'Withdrawn', tone: 'slate' },

  // Issue statuses
  open: { label: 'Open', tone: 'slate' },
  awaiting_student: { label: 'Awaiting Student', tone: 'amber' },
  resubmitted: { label: 'Resubmitted', tone: 'blue' },
  resolved: { label: 'Resolved', tone: 'emerald' },
  escalated: { label: 'Escalated', tone: 'rose' },
  closed: { label: 'Closed', tone: 'slate' },

  // Document statuses
  missing: { label: 'Missing', tone: 'amber' },
  uploaded: { label: 'Uploaded', tone: 'blue' },
  processing: { label: 'Processing', tone: 'blue' },
  processed: { label: 'Processed', tone: 'blue' },
  needs_review: { label: 'Needs Review', tone: 'amber' },
  accepted: { label: 'Accepted', tone: 'emerald' },
  replaced: { label: 'Replaced', tone: 'slate' },

  // Severity
  low: { label: 'Low', tone: 'slate' },
  medium: { label: 'Medium', tone: 'amber' },
  high: { label: 'High', tone: 'rose' },

  // Comparison outcomes
  match: { label: 'Match', tone: 'emerald' },
  mismatch: { label: 'Mismatch', tone: 'amber' },
  low_confidence: { label: 'Low Confidence', tone: 'amber' },
};

export const EDITABLE_APPLICATION_STATUSES = [
  APPLICATION_STATUS.DRAFT,
  APPLICATION_STATUS.ACTION_REQUIRED,
];

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
export const ALLOWED_FILE_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];

export const PROGRAM_OPTIONS = [
  'B.Tech Computer Science',
  'B.Tech Electronics & Communication',
  'B.Sc Data Science',
  'BBA Business Analytics',
];

export const INTAKE_OPTIONS = ['2026', '2027'];
