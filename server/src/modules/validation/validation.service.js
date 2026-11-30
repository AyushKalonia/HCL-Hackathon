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
  const num = parseFloat(String(val || '').replace(/%/g, '').trim());
  if (Number.isNaN(num)) return String(val || '').replace(/%/g, '').trim();
  return String(num);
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

  const percentage = Math.round((completedItems / totalItems) * 100);

  application.completion = {
    percentage,
    missingFields,
    missingDocuments,
  };
  await application.save();

  return { application, activeDocs };
}

function findFirstDocWithField(docs, fieldNames) {
  for (const doc of docs) {
    for (const key of fieldNames) {
      const val = doc.extractedFields?.[key];
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        return { doc, value: String(val).trim() };
      }
    }
  }
  return null;
}

export function buildComparisonRows(application, docs) {
  const p = application.personalDetails || {};
  const a = application.academicDetails || {};
  const activeDocs = docs.filter((d) => d.status !== DOCUMENT_STATUS.REPLACED);

  const c10 = activeDocs.find((d) => d.documentType === DOCUMENT_TYPE.CLASS10_MARKSHEET);
  const c12 = activeDocs.find((d) => d.documentType === DOCUMENT_TYPE.CLASS12_MARKSHEET);
  const idDoc = activeDocs.find((d) => d.documentType === DOCUMENT_TYPE.IDENTITY_DOCUMENT);

  const nameSource = findFirstDocWithField([c10, idDoc, c12].filter(Boolean), [
    'studentName',
    'fullName',
  ]);
  const dobSource = findFirstDocWithField([c10, idDoc].filter(Boolean), ['dateOfBirth']);
  const c10PctVal = c10?.extractedFields?.percentage;
  const c12PctVal = c12?.extractedFields?.percentage;

  const rows = [
    {
      checkId: 'name_match',
      field: 'Full Name',
      documentId: nameSource?.doc?._id || null,
      applicationValue: p.fullName || '—',
      documentValue: nameSource?.value || 'Not extracted',
      confidence: nameSource?.doc?.extractionConfidence ?? null,
      result: !nameSource
        ? 'missing'
        : !p.fullName
          ? 'missing'
          : normalizeText(p.fullName) === normalizeText(nameSource.value)
            ? 'match'
            : 'mismatch',
    },
    {
      checkId: 'dob_match',
      field: 'Date of Birth',
      documentId: dobSource?.doc?._id || null,
      applicationValue: p.dateOfBirth || '—',
      documentValue: dobSource?.value || 'Not extracted',
      confidence: dobSource?.doc?.extractionConfidence ?? null,
      result: !dobSource
        ? 'missing'
        : !p.dateOfBirth
          ? 'missing'
          : normalizeDate(p.dateOfBirth) === normalizeDate(dobSource.value)
            ? 'match'
            : 'mismatch',
    },
    {
      checkId: 'class10_pct_match',
      field: 'Class 10 Percentage',
      documentId: c10?._id || null,
      applicationValue: a.class10Percentage ? `${normalizeNumberStr(a.class10Percentage)}%` : '—',
      documentValue: c10PctVal ? `${normalizeNumberStr(c10PctVal)}%` : 'Not extracted',
      confidence: c10?.extractionConfidence ?? null,
      result: !c10 || !c10PctVal || !a.class10Percentage
        ? 'missing'
        : normalizeNumberStr(a.class10Percentage) === normalizeNumberStr(c10PctVal)
          ? 'match'
          : 'mismatch',
    },
    {
      checkId: 'class12_pct_match',
      field: 'Class 12 Percentage',
      documentId: c12?._id || null,
      applicationValue: a.class12Percentage ? `${normalizeNumberStr(a.class12Percentage)}%` : '—',
      documentValue: c12PctVal ? `${normalizeNumberStr(c12PctVal)}%` : 'Not extracted',
      confidence: c12?.extractionConfidence ?? null,
      result: !c12 || !c12PctVal || !a.class12Percentage
        ? 'missing'
        : normalizeNumberStr(a.class12Percentage) === normalizeNumberStr(c12PctVal)
          ? 'match'
          : 'mismatch',
    },
    {
      checkId: 'class12_presence',
      field: 'Class 12 Marksheet',
      documentId: c12?._id || null,
      applicationValue: a.class12Percentage
        ? `${normalizeNumberStr(a.class12Percentage)}% (${a.class12Board || ''})`
        : '—',
      documentValue: c12 ? c12.originalName || 'Uploaded' : 'Missing document',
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
    existing.documentId = documentId;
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

async function resolveFieldIssue(applicationId, field, issueType = ISSUE_TYPE.FIELD_MISMATCH) {
  await Issue.updateMany(
    {
      applicationId,
      issueType,
      field,
      status: { $nin: [ISSUE_STATUS.RESOLVED, ISSUE_STATUS.CLOSED] },
    },
    { $set: { status: ISSUE_STATUS.RESOLVED, resolvedAt: new Date() } }
  );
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

  // 1. Field-level mismatch checks (Name, DOB, Class 10 %, Class 12 %)
  const fieldRules = [
    {
      checkId: 'name_match',
      field: 'fullName',
      severity: 'high',
      title: 'Full Name mismatch with uploaded document',
      studentAction:
        'Check your Full Name in Personal Details or upload a document matching your official name.',
    },
    {
      checkId: 'dob_match',
      field: 'dateOfBirth',
      severity: 'high',
      title: 'Date of Birth mismatch with uploaded document',
      studentAction:
        'Update your Date of Birth in Personal Details to match your official Class 10 Marksheet or ID, or upload a corrected document.',
    },
    {
      checkId: 'class10_pct_match',
      field: 'class10Percentage',
      severity: 'medium',
      title: 'Class 10 Percentage mismatch with marksheet',
      studentAction:
        'Update your Class 10 Percentage in Academic Details to match your uploaded Class 10 Marksheet.',
    },
    {
      checkId: 'class12_pct_match',
      field: 'class12Percentage',
      severity: 'medium',
      title: 'Class 12 Percentage mismatch with marksheet',
      studentAction:
        'Update your Class 12 Percentage in Academic Details to match your uploaded Class 12 Marksheet.',
    },
  ];

  for (const rule of fieldRules) {
    const check = comparisons.find((c) => c.checkId === rule.checkId);
    if (!check) continue;

    if (check.result === 'mismatch') {
      const res = await upsertIssueForFinding({
        application,
        documentId: check.documentId,
        validationRunId: run._id,
        issueType: ISSUE_TYPE.FIELD_MISMATCH,
        field: rule.field,
        severity: rule.severity,
        title: rule.title,
        description: `Your application form lists "${check.applicationValue}", while the uploaded document extracted "${check.documentValue}".`,
        applicationValue: check.applicationValue,
        documentValue: check.documentValue,
        studentAction: rule.studentAction,
      });
      if (res.created) issuesCreated += 1;
    } else if (check.result === 'match') {
      await resolveFieldIssue(application._id, rule.field, ISSUE_TYPE.FIELD_MISMATCH);
    }
  }

  // 2. Low-confidence OCR check
  for (const doc of activeDocs) {
    if (doc.extractionConfidence > 0 && doc.extractionConfidence < 0.7) {
      const res = await upsertIssueForFinding({
        application,
        documentId: doc._id,
        validationRunId: run._id,
        issueType: ISSUE_TYPE.LOW_CONFIDENCE,
        field: doc.documentType,
        severity: 'medium',
        title: `Low OCR confidence on ${doc.documentType.replace(/_/g, ' ')}`,
        description: `The uploaded file "${doc.originalName}" had low extraction confidence (${Math.round(
          doc.extractionConfidence * 100
        )}%) and needs clearer imaging or manual review.`,
        applicationValue: `${Math.round(doc.extractionConfidence * 100)}% confidence`,
        documentValue: doc.originalName,
        studentAction:
          'Upload a sharper, well-lit scan/PDF of this document if any details are blurry, or wait for reviewer verification.',
      });
      if (res.created) issuesCreated += 1;
    } else if (doc.extractionConfidence >= 0.7) {
      await resolveFieldIssue(application._id, doc.documentType, ISSUE_TYPE.LOW_CONFIDENCE);
    }
  }

  // 3. Missing required documents (only enforce on submission/resubmission or update existing)
  if (trigger !== 'upload') {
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
    summary: `Validation run #${run.runNumber} (${trigger}) completed (${run.overallResult}). Open issues: ${openIssueCount}.`,
  });

  return { run, issuesCreated, openIssueCount, comparisons };
}
