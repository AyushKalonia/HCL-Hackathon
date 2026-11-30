import { Application } from '../models/Application.js';
import { Document } from '../models/Document.js';
import { Issue } from '../models/Issue.js';

const STATUS_EXPLANATIONS = {
  draft: 'Your application is saved as a draft and has not been submitted yet. You can still edit details and upload documents.',
  submitted: 'Your application has been submitted and is waiting for automated checks and reviewer assignment.',
  under_review: 'An admissions reviewer is actively verifying your application details and uploaded documents.',
  action_required: 'One or more issues or missing mandatory documents were detected. You need to update your form or upload corrected documents and resubmit.',
  verified: 'All mandatory documents and details have been verified by the admissions team.',
  rejected: 'Your application was not approved. Please check the recorded decision reason for details.',
  withdrawn: 'Your application has been withdrawn.',
};

const MANDATORY_DOCUMENT_REQUIREMENTS = [
  {
    documentType: 'class10_marksheet',
    label: 'Class 10 Marksheet',
    whyRequired: 'Required as official primary proof of your Date of Birth and secondary school completion.',
  },
  {
    documentType: 'class12_marksheet',
    label: 'Class 12 Marksheet',
    whyRequired: 'Required to verify your qualifying board examination subjects and aggregate percentage for programme eligibility.',
  },
  {
    documentType: 'identity_document',
    label: 'Identity Document (Aadhaar / Passport / Govt ID)',
    whyRequired: 'Required to verify your legal name and applicant identity.',
  },
  {
    documentType: 'transfer_certificate',
    label: 'Transfer Certificate',
    whyRequired: 'Required from your last attended school to confirm bonafide academic transfer.',
  },
];

/**
 * Strictly scoped to authenticated studentId from verified JWT.
 */
export async function getMyApplicationStatus(studentId) {
  const app = await Application.findOne({ studentId }).lean();
  if (!app) {
    return {
      hasApplication: false,
      message: 'No application found for your account yet. Start a new application from the Application Form page.',
    };
  }

  return {
    hasApplication: true,
    applicationNumber: app.applicationNumber,
    programName: app.programName,
    intake: app.intake,
    status: app.status,
    statusMeaning: STATUS_EXPLANATIONS[app.status] || 'Status is currently being processed.',
    completionPercentage: app.completion?.percentage ?? 0,
    submittedAt: app.submittedAt,
    decisionReason: app.decisionReason,
  };
}

/**
 * Strictly scoped to authenticated studentId from verified JWT.
 */
export async function getMyMissingDocuments(studentId) {
  const app = await Application.findOne({ studentId }).lean();
  if (!app) {
    return {
      hasApplication: false,
      missingDocuments: MANDATORY_DOCUMENT_REQUIREMENTS,
      uploadedDocuments: [],
    };
  }

  const activeDocs = await Document.find({
    studentId,
    applicationId: app._id,
    status: { $ne: 'replaced' },
  }).lean();

  const uploadedTypes = new Set(activeDocs.map((d) => d.documentType));
  const missingDocuments = MANDATORY_DOCUMENT_REQUIREMENTS.filter(
    (req) => !uploadedTypes.has(req.documentType)
  ).map((req) => ({
    ...req,
    nextStep: `Upload a clear PDF, JPG, or PNG (max 5 MB) of your ${req.label} on the Documents page.`,
  }));

  return {
    hasApplication: true,
    applicationNumber: app.applicationNumber,
    missingDocuments,
    uploadedDocuments: activeDocs.map((d) => ({
      documentType: d.documentType,
      originalName: d.originalName,
      status: d.status,
      version: d.version,
    })),
  };
}

/**
 * Strictly scoped to authenticated studentId from verified JWT.
 * Retrieves only issues already detected in MongoDB; never invents issues.
 */
export async function getMyDetectedIssues(studentId) {
  const issues = await Issue.find({ studentId }).sort({ createdAt: -1 }).lean();

  return {
    totalIssues: issues.length,
    openIssuesCount: issues.filter((i) => i.status !== 'resolved' && i.status !== 'closed').length,
    issues: issues.map((i) => ({
      id: String(i._id),
      issueType: i.issueType,
      field: i.field,
      severity: i.severity,
      status: i.status,
      title: i.title,
      description: i.description,
      applicationValue: i.applicationValue,
      documentValue: i.documentValue,
      studentAction: i.studentAction,
    })),
  };
}

/**
 * Strictly scoped to authenticated studentId from verified JWT.
 */
export async function getMyApplicationDetails(studentId) {
  const app = await Application.findOne({ studentId }).lean();
  if (!app) {
    return { hasApplication: false };
  }

  return {
    hasApplication: true,
    applicationNumber: app.applicationNumber,
    programName: app.programName,
    intake: app.intake,
    status: app.status,
    personalDetails: app.personalDetails || {},
    academicDetails: app.academicDetails || {},
    completion: app.completion || { percentage: 0, missingFields: [], missingDocuments: [] },
  };
}
