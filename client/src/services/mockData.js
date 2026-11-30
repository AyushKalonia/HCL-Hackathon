import {
  APPLICATION_STATUS,
  DOCUMENT_STATUS,
  DOCUMENT_TYPE,
  EXTRACTION_SOURCE,
  ISSUE_STATUS,
  ISSUE_TYPE,
} from '../utils/constants';

export const DEMO_USERS = {
  student: {
    id: 'stu-aarav-001',
    email: 'aarav.sharma@demo.eduvector.in',
    fullName: 'Aarav Sharma',
    role: 'student',
  },
  admin: {
    id: 'adm-meera-001',
    email: 'reviewer@demo.eduvector.in',
    fullName: 'Dr. Meera Nair (Admissions)',
    role: 'admin',
  },
};

const INITIAL_APPLICATION = {
  id: 'app-ev-2026-0001',
  applicationNumber: 'EV-2026-0001',
  studentId: 'stu-aarav-001',
  programName: 'B.Tech Computer Science',
  intake: '2026',
  status: APPLICATION_STATUS.ACTION_REQUIRED,
  personalDetails: {
    fullName: 'Aarav Sharma',
    dateOfBirth: '2007-08-15',
    email: 'aarav.sharma@demo.eduvector.in',
    phone: '+91 98765 43210',
  },
  academicDetails: {
    class10Board: 'CBSE',
    class10Year: '2023',
    class10Percentage: '92.4',
    class12Board: 'CBSE',
    class12Year: '2025',
    class12Percentage: '89.5',
  },
  completion: {
    percentage: 80,
    missingFields: [],
    missingDocuments: [DOCUMENT_TYPE.CLASS12_MARKSHEET],
  },
  submittedAt: '2026-11-28T10:15:00.000Z',
  updatedAt: '2026-11-29T14:20:00.000Z',
  decisionReason: null,
};

const INITIAL_DOCUMENTS = [
  {
    id: 'doc-c10-001',
    applicationId: 'app-ev-2026-0001',
    documentType: DOCUMENT_TYPE.CLASS10_MARKSHEET,
    originalName: 'Aarav_Sharma_Class10_Marksheet.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 428190,
    version: 1,
    status: DOCUMENT_STATUS.NEEDS_REVIEW,
    extractionSource: EXTRACTION_SOURCE.FIXTURE,
    extractionConfidence: 0.96,
    extractedFields: {
      studentName: 'Aarav Sharma',
      dateOfBirth: '2006-08-15',
      board: 'CBSE',
      passingYear: '2023',
      percentage: '92.4%',
    },
    uploadedAt: '2026-11-28T10:05:00.000Z',
  },
  {
    id: 'doc-id-001',
    applicationId: 'app-ev-2026-0001',
    documentType: DOCUMENT_TYPE.IDENTITY_DOCUMENT,
    originalName: 'Aarav_Sharma_National_ID.png',
    mimeType: 'image/png',
    sizeBytes: 312450,
    version: 1,
    status: DOCUMENT_STATUS.ACCEPTED,
    extractionSource: EXTRACTION_SOURCE.OCR,
    extractionConfidence: 0.94,
    extractedFields: {
      fullName: 'Aarav Sharma',
      dateOfBirth: '2006-08-15',
      idNumber: 'XXXX-XXXX-4821',
    },
    uploadedAt: '2026-11-28T10:08:00.000Z',
  },
  {
    id: 'doc-tc-001',
    applicationId: 'app-ev-2026-0001',
    documentType: DOCUMENT_TYPE.TRANSFER_CERTIFICATE,
    originalName: 'Aarav_Sharma_Transfer_Certificate.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 289100,
    version: 1,
    status: DOCUMENT_STATUS.ACCEPTED,
    extractionSource: EXTRACTION_SOURCE.MANUAL,
    extractionConfidence: 1.0,
    extractedFields: {
      studentName: 'Aarav Sharma',
      schoolName: 'Delhi Public School (Synthetic)',
      issueDate: '2025-05-18',
    },
    uploadedAt: '2026-11-28T10:11:00.000Z',
  },
];

const INITIAL_ISSUES = [
  {
    id: 'iss-dob-001',
    applicationId: 'app-ev-2026-0001',
    documentId: 'doc-c10-001',
    issueType: ISSUE_TYPE.FIELD_MISMATCH,
    field: 'dateOfBirth',
    severity: 'high',
    status: ISSUE_STATUS.AWAITING_STUDENT,
    title: 'Date of Birth mismatch with Class 10 Marksheet',
    description:
      'The Date of Birth entered in your application form (2007-08-15) does not match the Date of Birth extracted from your Class 10 Marksheet (2006-08-15).',
    applicationValue: '2007-08-15',
    documentValue: '2006-08-15',
    studentAction:
      'Update your Date of Birth in Personal Details to match your official Class 10 Marksheet, or upload a corrected marksheet if the document is outdated.',
    createdAt: '2026-11-29T14:20:00.000Z',
    updatedAt: '2026-11-29T14:20:00.000Z',
  },
  {
    id: 'iss-c12-001',
    applicationId: 'app-ev-2026-0001',
    documentId: null,
    issueType: ISSUE_TYPE.MISSING_DOCUMENT,
    field: 'class12_marksheet',
    severity: 'high',
    status: ISSUE_STATUS.AWAITING_STUDENT,
    title: 'Class 12 Marksheet not uploaded',
    description:
      'Your application for B.Tech Computer Science (2026) requires a Class 12 Marksheet before final verification can proceed.',
    applicationValue: 'Not uploaded',
    documentValue: 'Required document',
    studentAction:
      'Upload a clear PDF, JPG, or PNG copy of your Class 12 Marksheet on the Documents page, then submit your response.',
    createdAt: '2026-11-29T14:20:00.000Z',
    updatedAt: '2026-11-29T14:20:00.000Z',
  },
];

const INITIAL_TIMELINE = [
  {
    id: 'aud-007',
    actorRole: 'reviewer',
    action: 'CORRECTION_REQUESTED',
    summary:
      'Admissions reviewer flagged Date of Birth mismatch (2007-08-15 vs 2006-08-15) and missing Class 12 Marksheet. Status changed to Action Required.',
    createdAt: '2026-11-29T14:20:00.000Z',
  },
  {
    id: 'aud-006',
    actorRole: 'system',
    action: 'VALIDATION_COMPLETED',
    summary:
      'Automated validation run #1 detected 1 field mismatch (dateOfBirth) and 1 missing document (class12_marksheet).',
    createdAt: '2026-11-28T10:16:00.000Z',
  },
  {
    id: 'aud-005',
    actorRole: 'student',
    action: 'APPLICATION_SUBMITTED',
    summary: 'Aarav Sharma submitted application EV-2026-0001 for B.Tech Computer Science (2026).',
    createdAt: '2026-11-28T10:15:00.000Z',
  },
  {
    id: 'aud-004',
    actorRole: 'student',
    action: 'DOCUMENT_UPLOADED',
    summary: 'Uploaded Transfer Certificate (Aarav_Sharma_Transfer_Certificate.pdf, v1).',
    createdAt: '2026-11-28T10:11:00.000Z',
  },
  {
    id: 'aud-003',
    actorRole: 'student',
    action: 'DOCUMENT_UPLOADED',
    summary: 'Uploaded Identity Document (Aarav_Sharma_National_ID.png, v1).',
    createdAt: '2026-11-28T10:08:00.000Z',
  },
  {
    id: 'aud-002',
    actorRole: 'student',
    action: 'DOCUMENT_UPLOADED',
    summary: 'Uploaded Class 10 Marksheet (Aarav_Sharma_Class10_Marksheet.pdf, v1).',
    createdAt: '2026-11-28T10:05:00.000Z',
  },
  {
    id: 'aud-001',
    actorRole: 'student',
    action: 'APPLICATION_CREATED',
    summary: 'Created draft application EV-2026-0001 for B.Tech Computer Science (Intake 2026).',
    createdAt: '2026-11-28T09:50:00.000Z',
  },
];

export const REQUIREMENT_SPECS = {
  programName: 'B.Tech Computer Science',
  intake: '2026',
  requiredFields: [
    'personalDetails.fullName',
    'personalDetails.dateOfBirth',
    'personalDetails.email',
    'personalDetails.phone',
    'academicDetails.class10Board',
    'academicDetails.class10Year',
    'academicDetails.class10Percentage',
    'academicDetails.class12Board',
    'academicDetails.class12Year',
    'academicDetails.class12Percentage',
  ],
  requiredDocuments: [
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
  ],
};

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

const EXTRA_APPLICATIONS = [
  {
    id: 'app-ev-2026-0002',
    applicationNumber: 'EV-2026-0002',
    studentId: 'stu-priya-002',
    programName: 'B.Sc Data Science',
    intake: '2026',
    status: APPLICATION_STATUS.UNDER_REVIEW,
    personalDetails: {
      fullName: 'Priya Nair',
      dateOfBirth: '2007-03-22',
      email: 'priya.nair@demo.eduvector.in',
      phone: '+91 98111 22334',
    },
    academicDetails: {
      class10Board: 'ICSE',
      class10Year: '2023',
      class10Percentage: '94.0',
      class12Board: 'ISC',
      class12Year: '2025',
      class12Percentage: '91.5',
    },
    completion: {
      percentage: 100,
      missingFields: [],
      missingDocuments: [],
    },
    submittedAt: '2026-11-29T09:10:00.000Z',
    updatedAt: '2026-11-29T09:15:00.000Z',
    decisionReason: null,
    documents: [
      {
        id: 'doc-p-c10',
        documentType: DOCUMENT_TYPE.CLASS10_MARKSHEET,
        originalName: 'Priya_Nair_Class10.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 390120,
        version: 1,
        status: DOCUMENT_STATUS.ACCEPTED,
        extractionSource: EXTRACTION_SOURCE.OCR,
        extractionConfidence: 0.97,
        extractedFields: { studentName: 'Priya Nair', dateOfBirth: '2007-03-22', percentage: '94.0%' },
        uploadedAt: '2026-11-29T09:00:00.000Z',
      },
      {
        id: 'doc-p-c12',
        documentType: DOCUMENT_TYPE.CLASS12_MARKSHEET,
        originalName: 'Priya_Nair_Class12.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 410220,
        version: 1,
        status: DOCUMENT_STATUS.PROCESSED,
        extractionSource: EXTRACTION_SOURCE.OCR,
        extractionConfidence: 0.95,
        extractedFields: { studentName: 'Priya Nair', passingYear: '2025', percentage: '91.5%' },
        uploadedAt: '2026-11-29T09:05:00.000Z',
      },
    ],
    issues: [],
    timeline: [
      {
        id: 'aud-p-002',
        actorRole: 'system',
        action: 'VALIDATION_COMPLETED',
        summary: 'All required fields and documents matched with high confidence.',
        createdAt: '2026-11-29T09:12:00.000Z',
      },
      {
        id: 'aud-p-001',
        actorRole: 'student',
        action: 'APPLICATION_SUBMITTED',
        summary: 'Priya Nair submitted application EV-2026-0002.',
        createdAt: '2026-11-29T09:10:00.000Z',
      },
    ],
  },
  {
    id: 'app-ev-2026-0003',
    applicationNumber: 'EV-2026-0003',
    studentId: 'stu-rohan-003',
    programName: 'B.Tech Electronics & Communication',
    intake: '2026',
    status: APPLICATION_STATUS.VERIFIED,
    personalDetails: {
      fullName: 'Rohan Verma',
      dateOfBirth: '2006-11-04',
      email: 'rohan.verma@demo.eduvector.in',
      phone: '+91 98222 33445',
    },
    academicDetails: {
      class10Board: 'CBSE',
      class10Year: '2023',
      class10Percentage: '88.6',
      class12Board: 'CBSE',
      class12Year: '2025',
      class12Percentage: '86.2',
    },
    completion: {
      percentage: 100,
      missingFields: [],
      missingDocuments: [],
    },
    submittedAt: '2026-11-27T11:00:00.000Z',
    updatedAt: '2026-11-28T16:40:00.000Z',
    decisionReason: 'All supporting documents verified against application details.',
    documents: [],
    issues: [],
    timeline: [
      {
        id: 'aud-r-002',
        actorRole: 'reviewer',
        action: 'APPLICATION_VERIFIED',
        summary: 'Dr. Meera Nair verified application EV-2026-0003.',
        createdAt: '2026-11-28T16:40:00.000Z',
      },
    ],
  },
];

export const mockStore = {
  currentUser: null,
  application: clone(INITIAL_APPLICATION),
  documents: clone(INITIAL_DOCUMENTS),
  issues: clone(INITIAL_ISSUES),
  timeline: clone(INITIAL_TIMELINE),
  extraApplications: clone(EXTRA_APPLICATIONS),
};

export function recalculateMockCompletion() {
  const app = mockStore.application;
  const activeDocs = mockStore.documents.filter((d) => d.status !== DOCUMENT_STATUS.REPLACED);
  const uploadedTypes = new Set(activeDocs.map((d) => d.documentType));

  const missingDocuments = REQUIREMENT_SPECS.requiredDocuments
    .map((r) => r.documentType)
    .filter((dt) => !uploadedTypes.has(dt));

  const missingFields = [];
  const p = app.personalDetails || {};
  const a = app.academicDetails || {};
  if (!p.fullName) missingFields.push('fullName');
  if (!p.dateOfBirth) missingFields.push('dateOfBirth');
  if (!p.email) missingFields.push('email');
  if (!p.phone) missingFields.push('phone');
  if (!a.class10Board) missingFields.push('class10Board');
  if (!a.class10Year) missingFields.push('class10Year');
  if (!a.class10Percentage) missingFields.push('class10Percentage');
  if (!a.class12Board) missingFields.push('class12Board');
  if (!a.class12Year) missingFields.push('class12Year');
  if (!a.class12Percentage) missingFields.push('class12Percentage');

  const totalItems = 10 + REQUIREMENT_SPECS.requiredDocuments.length;
  const completedItems =
    10 - missingFields.length + (REQUIREMENT_SPECS.requiredDocuments.length - missingDocuments.length);
  const percentage =
    missingDocuments.length === 1 && missingFields.length === 0
      ? 80
      : Math.round((completedItems / totalItems) * 100);

  app.completion = {
    percentage,
    missingFields,
    missingDocuments,
  };
}

export function addMockTimelineEvent(actorRole, action, summary) {
  mockStore.timeline.unshift({
    id: `aud-${Date.now()}`,
    actorRole,
    action,
    summary,
    createdAt: new Date().toISOString(),
  });
}

export function delay(ms = 220) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
