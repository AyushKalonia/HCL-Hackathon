import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { Application } from '../modules/applications/application.model.js';
import { AuditLog } from '../modules/audit/auditLog.model.js';
import { User } from '../modules/auth/user.model.js';
import { DocumentModel } from '../modules/documents/document.model.js';
import { Issue } from '../modules/issues/issue.model.js';
import { ValidationRun } from '../modules/validation/validationRun.model.js';
import {
  APPLICATION_STATUS,
  DOCUMENT_STATUS,
  DOCUMENT_TYPE,
  EXTRACTION_SOURCE,
  ISSUE_STATUS,
  ISSUE_TYPE,
  ROLES,
} from '../utils/constants.js';

async function seed() {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Application.deleteMany({}),
    DocumentModel.deleteMany({}),
    ValidationRun.deleteMany({}),
    Issue.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);

  const studentHash = await bcrypt.hash('demo-student-123', 10);
  const adminHash = await bcrypt.hash('demo-admin-123', 10);

  const [aarav, priya, rohan, meera] = await User.create([
    {
      email: 'aarav.sharma@demo.eduvector.in',
      passwordHash: studentHash,
      fullName: 'Aarav Sharma',
      role: ROLES.STUDENT,
    },
    {
      email: 'priya.nair@demo.eduvector.in',
      passwordHash: studentHash,
      fullName: 'Priya Nair',
      role: ROLES.STUDENT,
    },
    {
      email: 'rohan.verma@demo.eduvector.in',
      passwordHash: studentHash,
      fullName: 'Rohan Verma',
      role: ROLES.STUDENT,
    },
    {
      email: 'reviewer@demo.eduvector.in',
      passwordHash: adminHash,
      fullName: 'Dr. Meera Nair (Admissions)',
      role: ROLES.ADMIN,
    },
  ]);

  const appAarav = await Application.create({
    applicationNumber: 'EV-2026-0001',
    studentId: aarav._id,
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
    submittedAt: new Date(Date.now() - 36 * 60 * 60 * 1000),
  });

  const [docC10] = await DocumentModel.create([
    {
      applicationId: appAarav._id,
      studentId: aarav._id,
      documentType: DOCUMENT_TYPE.CLASS10_MARKSHEET,
      originalName: 'Aarav_Sharma_Class10_Marksheet.pdf',
      storageKey: 'eduvector-docs/EV-2026-0001-class10-v1',
      storageProvider: 'simulated-cloudinary',
      resourceType: 'raw',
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
      processedAt: new Date(),
    },
    {
      applicationId: appAarav._id,
      studentId: aarav._id,
      documentType: DOCUMENT_TYPE.IDENTITY_DOCUMENT,
      originalName: 'Aarav_Sharma_National_ID.png',
      storageKey: 'eduvector-docs/EV-2026-0001-id-v1',
      storageProvider: 'simulated-cloudinary',
      resourceType: 'image',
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
      processedAt: new Date(),
    },
    {
      applicationId: appAarav._id,
      studentId: aarav._id,
      documentType: DOCUMENT_TYPE.TRANSFER_CERTIFICATE,
      originalName: 'Aarav_Sharma_Transfer_Certificate.pdf',
      storageKey: 'eduvector-docs/EV-2026-0001-tc-v1',
      storageProvider: 'simulated-cloudinary',
      resourceType: 'raw',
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
      processedAt: new Date(),
    },
  ]);

  const valRun = await ValidationRun.create({
    applicationId: appAarav._id,
    runNumber: 1,
    trigger: 'submission',
    overallResult: 'issues_found',
    checks: [
      {
        checkId: 'name_match',
        field: 'Full Name',
        result: 'match',
        applicationValue: 'Aarav Sharma',
        documentValue: 'Aarav Sharma',
        confidence: 0.96,
      },
      {
        checkId: 'dob_match',
        field: 'Date of Birth',
        result: 'mismatch',
        applicationValue: '2007-08-15',
        documentValue: '2006-08-15',
        confidence: 0.96,
      },
      {
        checkId: 'class12_presence',
        field: 'Class 12 Marksheet',
        result: 'missing',
        applicationValue: '89.5% (CBSE)',
        documentValue: 'Missing document',
        confidence: null,
      },
    ],
  });

  await Issue.create([
    {
      applicationId: appAarav._id,
      studentId: aarav._id,
      documentId: docC10._id,
      validationRunId: valRun._id,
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
        'Update your Date of Birth in Personal Details to match your official Class 10 Marksheet, or upload a corrected marksheet.',
    },
    {
      applicationId: appAarav._id,
      studentId: aarav._id,
      validationRunId: valRun._id,
      issueType: ISSUE_TYPE.MISSING_DOCUMENT,
      field: DOCUMENT_TYPE.CLASS12_MARKSHEET,
      severity: 'high',
      status: ISSUE_STATUS.AWAITING_STUDENT,
      title: 'Class 12 Marksheet not uploaded',
      description:
        'Your application for B.Tech Computer Science (2026) requires a Class 12 Marksheet before final verification can proceed.',
      applicationValue: 'Not uploaded',
      documentValue: 'Required document',
      studentAction:
        'Upload a clear PDF, JPG, or PNG copy of your Class 12 Marksheet on the Documents page, then submit your response.',
    },
  ]);

  await AuditLog.create([
    {
      actorId: meera._id.toString(),
      actorRole: 'reviewer',
      action: 'CORRECTION_REQUESTED',
      entityType: 'application',
      entityId: appAarav._id.toString(),
      applicationId: appAarav._id,
      summary:
        'Admissions reviewer flagged Date of Birth mismatch (2007-08-15 vs 2006-08-15) and missing Class 12 Marksheet. Status changed to Action Required.',
    },
    {
      actorId: aarav._id.toString(),
      actorRole: 'student',
      action: 'APPLICATION_SUBMITTED',
      entityType: 'application',
      entityId: appAarav._id.toString(),
      applicationId: appAarav._id,
      summary: 'Aarav Sharma submitted application EV-2026-0001 for B.Tech Computer Science (2026).',
    },
  ]);

  // Peer applications for Admin Queue
  await Application.create([
    {
      applicationNumber: 'EV-2026-0002',
      studentId: priya._id,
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
      completion: { percentage: 100, missingFields: [], missingDocuments: [] },
      submittedAt: new Date(Date.now() - 20 * 60 * 60 * 1000),
    },
    {
      applicationNumber: 'EV-2026-0003',
      studentId: rohan._id,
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
      completion: { percentage: 100, missingFields: [], missingDocuments: [] },
      submittedAt: new Date(Date.now() - 48 * 60 * 60 * 1000),
      reviewerId: meera._id,
      decision: 'verified',
      decisionReason: 'All supporting documents verified against application details.',
    },
  ]);

  console.log('Seeded EduVector synthetic demo data successfully.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

