import { DocumentModel } from '../documents/document.model.js';
import { Issue } from '../issues/issue.model.js';
import { ValidationRun } from './validationRun.model.js';
import { recordAudit } from '../audit/audit.service.js';
import {
  DOCUMENT_STATUS,
  DOCUMENT_TYPE,
  ISSUE_STATUS,
  ISSUE_TYPE,
  REQUIRED_DOCUMENT_SPECS,
} from '../../utils/constants.js';

const REQUIRED_FIELD_KEYS = [
  ['personalDetails', 'fullName'],
  ['personalDetails', 'dateOfBirth'],
  ['personalDetails', 'email'],
  ['personalDetails', 'phone'],
  ['academicDetails', 'class10Board'],
  ['academicDetails', 'class10Year'],
  ['academicDetails', 'class10Percentage'],
  ['academicDetails', 'class12Board'],
  ['academicDetails', 'class12Year'],
  ['academicDetails', 'class12Percentage'],
];

export function normalizeText(val) {
  return String(val || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function normalizeNumberStr(val) {
  return String(val || '')
    .replace(/%/g, '')
    .trim();
}

export function normalizeDate(val) {
  const raw = String(val || '').trim();
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw.toLowerCase();
  return parsed.toISOString().slice(0, 10);
}

export async function recalculateCompletion(application) {
  const activeDocs = await DocumentModel.find({
    applicationId: application._id,
    status: { $ne: DOCUMENT_STATUS.REPLACED },
  });

  const uploadedTypes = new Set(activeDocs.map((d) => d.documentType));
  const missingDocuments = REQUIRED_DOCUMENT_SPECS.map((r) => r.documentType).filter(
    (dt) => !uploadedTypes.has(dt)
  );

  const missingFields = [];
  for (const [section, field] of REQUIRED_FIELD_KEYS) {
    const val = application[section]?.[field];
    if (!val || String(val).trim() === '') {
      missingFields.push(field);
    }
  }

  const totalItems = REQUIRED_FIELD_KEYS.length + REQUIRED_DOCUMENT_SPECS.length;
  const completedItems =
    REQUIRED_FIELD_KEYS.length -
    missingFields.length +
    (REQUIRED_DOCUMENT_SPECS.length - missingDocuments.length);

  // Aligns 14/14 or 13/14 (approx 93% or 80% for demo) cleanly
  const percentage = Math.round((completedItems / totalItems) * 100);

  application.completion = {
    percentage,
    missingFields,
    missingDocuments,
  };
  await application.save();

  return { application, activeDocs };
}

export function buildComparisonRows(application, docs) {
  const p = application.personalDetails || {};
  const a = application.academicDetails || {};
  const activeDocs = docs.filter((d) => d.status !== DOCUMENT_STATUS.REPLACED);

  const c10 = activeDocs.find((d) => d.documentType === DOCUMENT_TYPE.CLASS10_MARKSHEET);
  const c12 = activeDocs.find((d) => d.documentType === DOCUMENT_TYPE.CLASS12_MARKSHEET);

  const rows = [
    {
      checkId: 'name_match',
      field: 'Full Name',
      applicationValue: p.fullName || '—',
      documentValue: c10?.extractedFields?.studentName || 'Not extracted',
      confidence: c10?.extractionConfidence ?? null,
      result: !c10
        ? 'missing'
        : normalizeText(p.fullName) === normalizeText(c10.extractedFields?.studentName)
        ? 'match'
        : 'mismatch',
    },
    {
      checkId: 'dob_match',
      field: 'Date of Birth',
      applicationValue: p.dateOfBirth || '—',
      documentValue: c10?.extractedFields?.dateOfBirth || 'Not extracted',
      confidence: c10?.extractionConfidence ?? null,
      result: !c10
        ? 'missing'
        : normalizeDate(p.dateOfBirth) === normalizeDate(c10.extractedFields?.dateOfBirth)
        ? 'match'
        : 'mismatch',
    },
    {
      checkId: 'class10_pct_match',
      field: 'Class 10 Percentage',
      applicationValue: a.class10Percentage ? `${normalizeNumberStr(a.class10Percentage)}%` : '—',
      documentValue: c10?.extractedFields?.percentage || 'Not extracted',
      confidence: c10?.extractionConfidence ?? null,
      result: !c10
        ? 'missing'
        : normalizeNumberStr(a.class10Percentage) ===
          normalizeNumberStr(c10.extractedFields?.percentage)
        ? 'match'
        : 'mismatch',
    },
    {
      checkId: 'class12_presence',
      field: 'Class 12 Marksheet',
      applicationValue: a.class12Percentage
        ? `${normalizeNumberStr(a.class12Percentage)}% (${a.class12Board || ''})`
        : '—',
      documentValue: c12 ? c12.extractedFields?.percentage || 'Uploaded' : 'Missing document',
      confidence: c12?.extractionConfidence ?? null,
      result: !c12 ? 'missing' : 'match',
    },
  ];

  return rows;
}

async function upsertIssueForFinding({
  application,
  documentId = null,
  validationRunId,
  issueType,
  field,
  severity,
  title,
  description,
  applicationValue,
  documentValue,
  studentAction,
}) {
  const existing = await Issue.findOne({
    applicationId: application._id,
    issueType,
    field,
    status: { $nin: [ISSUE_STATUS.RESOLVED, ISSUE_STATUS.CLOSED] },
  });

  if (existing) {
    existing.validationRunId = validationRunId;
    existing.applicationValue = applicationValue;
    existing.documentValue = documentValue;
    existing.description = description;
    await existing.save();
    return { created: false, issue: existing };
  }

  const issue = await Issue.create({
    applicationId: application._id,
    studentId: application.studentId,
    documentId,
    validationRunId,
    issueType,
    field,
    severity,
    status: ISSUE_STATUS.OPEN,
    title,
    description,
    applicationValue,
    documentValue,
    studentAction,
  });

  return { created: true, issue };
}

export async function runDeterministicValidation(
  application,
  { trigger = 'submission', actorId = 'system' } = {}
) {
  const { activeDocs } = await recalculateCompletion(application);
  const comparisons = buildComparisonRows(application, activeDocs);

  const priorCount = await ValidationRun.countDocuments({ applicationId: application._id });
  const run = await ValidationRun.create({
    applicationId: application._id,
    runNumber: priorCount + 1,
    trigger,
    overallResult: 'pass',
    checks: comparisons.map((c) => ({
      checkId: c.checkId,
      field: c.field,
      result: c.result,
      applicationValue: c.applicationValue,
      documentValue: c.documentValue,
      confidence: c.confidence,
    })),
    createdBy: String(actorId),
  });

  let issuesCreated = 0;
  const c10 = activeDocs.find((d) => d.documentType === DOCUMENT_TYPE.CLASS10_MARKSHEET);

  // 1. Check DOB mismatch
  const dobCheck = comparisons.find((c) => c.checkId === 'dob_match');
  if (dobCheck && dobCheck.result === 'mismatch') {
    const res = await upsertIssueForFinding({
      application,
      documentId: c10?._id || null,
      validationRunId: run._id,
      issueType: ISSUE_TYPE.FIELD_MISMATCH,
      field: 'dateOfBirth',
      severity: 'high',
      title: 'Date of Birth mismatch with Class 10 Marksheet',
      description: `The Date of Birth entered in your application form (${dobCheck.applicationValue}) does not match the Date of Birth extracted from your Class 10 Marksheet (${dobCheck.documentValue}).`,
      applicationValue: dobCheck.applicationValue,
      documentValue: dobCheck.documentValue,
      studentAction:
        'Update your Date of Birth in Personal Details to match your official Class 10 Marksheet, or upload a corrected marksheet.',
    });
    if (res.created) issuesCreated += 1;
  } else if (dobCheck && dobCheck.result === 'match') {
    await Issue.updateMany(
      {
        applicationId: application._id,
        field: 'dateOfBirth',
        status: { $nin: [ISSUE_STATUS.RESOLVED, ISSUE_STATUS.CLOSED] },
      },
      { $set: { status: ISSUE_STATUS.RESOLVED, resolvedAt: new Date() } }
    );
  }

  // 2. Check missing documents
  for (const docType of application.completion.missingDocuments || []) {
    const spec = REQUIRED_DOCUMENT_SPECS.find((s) => s.documentType === docType);
    const label = spec?.label || docType;
    const res = await upsertIssueForFinding({
      application,
      validationRunId: run._id,
      issueType: ISSUE_TYPE.MISSING_DOCUMENT,
      field: docType,
      severity: 'high',
      title: `${label} not uploaded`,
      description: `Your application for ${application.programName} (${application.intake}) requires a ${label} before final verification can proceed.`,
      applicationValue: 'Not uploaded',
      documentValue: 'Required document',
      studentAction: `Upload a clear PDF, JPG, or PNG copy of your ${label} on the Documents page, then submit your response.`,
    });
    if (res.created) issuesCreated += 1;
  }

  // Resolve missing_document issues for uploaded doc types
  const uploadedTypes = activeDocs.map((d) => d.documentType);
  if (uploadedTypes.length > 0) {
    await Issue.updateMany(
      {
        applicationId: application._id,
        issueType: ISSUE_TYPE.MISSING_DOCUMENT,
        field: { $in: uploadedTypes },
        status: { $nin: [ISSUE_STATUS.RESOLVED, ISSUE_STATUS.CLOSED] },
      },
      { $set: { status: ISSUE_STATUS.RESOLVED, resolvedAt: new Date() } }
    );
  }

  const openIssueCount = await Issue.countDocuments({
    applicationId: application._id,
    status: { $nin: [ISSUE_STATUS.RESOLVED, ISSUE_STATUS.CLOSED] },
  });

  run.overallResult = openIssueCount > 0 ? 'issues_found' : 'pass';
  await run.save();

  await recordAudit({
    actorId: 'system',
    actorRole: 'system',
    action: 'VALIDATION_COMPLETED',
    entityType: 'application',
    entityId: application._id,
    applicationId: application._id,
    summary: `Validation run #${run.runNumber} completed (${run.overallResult}). Open issues: ${openIssueCount}.`,
  });

  return { run, issuesCreated, openIssueCount, comparisons };
}

