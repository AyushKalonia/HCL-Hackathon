/**
 * Automated verification script for the 8 Student Assistant scenarios (Section 10).
 *
 * Tests the real Express middleware, route handlers, studentContextService,
 * ragService, and assistantService using in-memory Mongoose stubs when local
 * MongoDB / GEMINI_API_KEY are not configured.
 */
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { requireAuth, requireRole, signAuthToken } from '../middleware/auth.js';
import { Application } from '../models/Application.js';
import { Document } from '../models/Document.js';
import { Issue } from '../models/Issue.js';
import { Conversation } from '../models/Conversation.js';
import { KnowledgeChunk } from '../models/KnowledgeChunk.js';
import { chatHandler } from '../routes/assistantRoutes.js';
import {
  getMyApplicationDetails,
  getMyApplicationStatus,
  getMyDetectedIssues,
  getMyMissingDocuments,
} from '../services/studentContextService.js';
import { retrieveRelevantChunks } from '../services/ragService.js';
import { handleStudentChat, AiUnavailableError } from '../services/assistantService.js';
import { env } from '../config/env.js';

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

function runMiddleware(mw, req, res) {
  return new Promise((resolve) => {
    mw(req, res, () => resolve(true));
    if (res.body !== null) resolve(false);
  });
}

function setupInMemoryModelMocks() {
  const stuAId = '507f1f77bcf86cd799439011';
  const stuBId = '507f1f77bcf86cd799439022';

  const apps = [
    {
      _id: '507f1f77bcf86cd799439101',
      applicationNumber: 'EV-2026-0001',
      studentId: stuAId,
      programName: 'B.Tech Computer Science',
      intake: '2026',
      status: 'action_required',
      personalDetails: { fullName: 'Aarav Sharma', dateOfBirth: '2007-08-15' },
      academicDetails: { class12Percentage: '91' },
      completion: { percentage: 80, missingFields: [], missingDocuments: ['class12_marksheet'] },
      submittedAt: new Date('2026-11-28T10:15:00.000Z'),
    },
    {
      _id: '507f1f77bcf86cd799439102',
      applicationNumber: 'EV-2026-0002',
      studentId: stuBId,
      programName: 'B.Sc Data Science',
      intake: '2026',
      status: 'verified',
      personalDetails: { fullName: 'Priya Verma', dateOfBirth: '2006-03-22' },
      academicDetails: { class12Percentage: '94.2' },
      completion: { percentage: 100, missingFields: [], missingDocuments: [] },
      submittedAt: new Date('2026-11-25T09:00:00.000Z'),
    },
  ];

  const docs = [
    { _id: 'd1', applicationId: apps[0]._id, studentId: stuAId, documentType: 'class10_marksheet', originalName: 'Class10.pdf', status: 'needs_review', version: 1 },
    { _id: 'd2', applicationId: apps[0]._id, studentId: stuAId, documentType: 'identity_document', originalName: 'ID.png', status: 'accepted', version: 1 },
    { _id: 'd3', applicationId: apps[0]._id, studentId: stuAId, documentType: 'transfer_certificate', originalName: 'TC.pdf', status: 'accepted', version: 1 },
  ];

  const issues = [
    {
      _id: 'i1',
      applicationId: apps[0]._id,
      studentId: stuAId,
      issueType: 'field_mismatch',
      field: 'class12Percentage',
      severity: 'high',
      status: 'awaiting_student',
      title: 'Class 12 Percentage mismatch',
      description: 'Application form says 91%, while uploaded Class 12 marksheet shows 89%.',
      applicationValue: '91%',
      documentValue: '89%',
      studentAction: 'Check your official marksheet and update your Class 12 percentage in the Application Form.',
    },
  ];

  const chunks = [
    {
      documentName: 'admission-guidelines-2026.txt',
      pageNumber: 2,
      documentType: 'guideline',
      programme: 'All',
      content: 'Every undergraduate applicant must upload four mandatory documents: Class 10 Marksheet, Class 12 Marksheet, Identity Document, and Transfer Certificate.',
      embedding: [],
    },
  ];

  const conversations = [
    {
      _id: 'conv-stuA-1',
      studentId: stuAId,
      title: 'My status',
      messages: [],
    },
  ];

  Application.findOne = (q) => ({
    lean: async () => apps.find((a) => String(a.studentId) === String(q.studentId)) || null,
  });

  Document.find = (q) => ({
    lean: async () => docs.filter((d) => String(d.studentId) === String(q.studentId)),
  });

  Issue.find = (q) => ({
    sort: () => ({
      lean: async () => issues.filter((i) => String(i.studentId) === String(q.studentId)),
    }),
  });

  KnowledgeChunk.countDocuments = async () => chunks.length;
  KnowledgeChunk.find = () => ({ lean: async () => chunks });

  Conversation.findOne = async (q) =>
    conversations.find(
      (c) => String(c._id) === String(q._id) && String(c.studentId) === String(q.studentId)
    ) || null;

  return { stuAId, stuBId };
}

async function runTests() {
  const { stuAId, stuBId } = setupInMemoryModelMocks();

  const stuAToken = signAuthToken({
    id: stuAId,
    email: 'aarav.sharma@demo.eduvector.in',
    fullName: 'Aarav Sharma',
    role: 'student',
  });
  const adminToken = signAuthToken({
    id: '507f1f77bcf86cd799439099',
    email: 'reviewer@demo.eduvector.in',
    fullName: 'Dr. Meera Nair',
    role: 'admin',
  });

  let passed = 0;
  const check = async (name, fn) => {
    await fn();
    console.log(`PASS: ${name}`);
    passed++;
  };

  // Scenario 1: Application status
  await check('1. Student asks for their application status', async () => {
    const status = await getMyApplicationStatus(stuAId);
    assert.equal(status.hasApplication, true);
    assert.equal(status.applicationNumber, 'EV-2026-0001');
    assert.equal(status.status, 'action_required');
    assert.ok(status.statusMeaning.length > 10);
  });

  // Scenario 2: Missing documents
  await check('2. Student asks which documents are missing', async () => {
    const missing = await getMyMissingDocuments(stuAId);
    assert.equal(missing.missingDocuments.length, 1);
    assert.equal(missing.missingDocuments[0].documentType, 'class12_marksheet');
    assert.ok(missing.missingDocuments[0].whyRequired.includes('eligibility'));
  });

  // Scenario 3: Detected marks mismatch
  await check('3. Student asks about a detected marks mismatch', async () => {
    const detected = await getMyDetectedIssues(stuAId);
    assert.equal(detected.totalIssues, 1);
    assert.equal(detected.issues[0].applicationValue, '91%');
    assert.equal(detected.issues[0].documentValue, '89%');
  });

  // Scenario 4: Question answered by uploaded admission guideline
  await check('4. RAG retrieves guideline chunk with document name & page number', async () => {
    const rag = await retrieveRelevantChunks('What documents are required for admission?', { topK: 4 });
    assert.ok(rag.chunks.length >= 1);
    assert.equal(rag.chunks[0].documentName, 'admission-guidelines-2026.txt');
    assert.equal(rag.chunks[0].pageNumber, 2);
  });

  // Scenario 5: Question not covered in guidelines
  await check('5. RAG returns 0 chunks for out-of-scope query (no guessing)', async () => {
    const rag = await retrieveRelevantChunks('What is the hostel swimming pool fee?', { topK: 4 });
    assert.equal(rag.chunks.length, 0);
  });

  // Scenario 6: Cross-student isolation & RBAC
  await check('6. Cross-student isolation & RBAC enforcement', async () => {
    const appA = await getMyApplicationDetails(stuAId);
    const appB = await getMyApplicationDetails(stuBId);
    assert.equal(appA.applicationNumber, 'EV-2026-0001');
    assert.equal(appB.applicationNumber, 'EV-2026-0002');

    // Student B cannot load Student A's conversation
    await assert.rejects(
      () => handleStudentChat({ studentId: stuBId, conversationId: 'conv-stuA-1', message: 'hi' }),
      (err) => err.status === 404 && err.code === 'NOT_FOUND'
    );

    // Admin blocked from student-only route
    const req = { headers: { authorization: `Bearer ${adminToken}` }, cookies: {} };
    const res = createMockRes();
    await runMiddleware(requireAuth, req, res);
    const roleAllowed = await runMiddleware(requireRole('student'), req, res);
    assert.equal(roleAllowed, false);
    assert.equal(res.statusCode, 403);
  });

  // Scenario 7: Empty message validation
  await check('7. Empty message returns 400 VALIDATION_ERROR', async () => {
    const req = {
      headers: { authorization: `Bearer ${stuAToken}` },
      cookies: {},
      body: { message: '   ' },
    };
    const res = createMockRes();
    await runMiddleware(requireAuth, req, res);
    await chatHandler(req, res);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  });

  // Scenario 8: Unavailable DB & unavailable Gemini API
  await check('8. Unavailable DB (503) & unavailable Gemini API (503 + fallback)', async () => {
    // 8a: DB disconnected
    const req = {
      headers: { authorization: `Bearer ${stuAToken}` },
      cookies: {},
      body: { message: 'What is my application status?' },
    };
    const res = createMockRes();
    await runMiddleware(requireAuth, req, res);
    await chatHandler(req, res);
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.error.code, 'DATABASE_UNAVAILABLE');

    // 8b: Gemini API key missing -> AiUnavailableError with deterministic fallback
    const prevKey = env.geminiApiKey;
    env.geminiApiKey = '';
    try {
      await handleStudentChat({
        studentId: stuAId,
        conversationId: null,
        message: 'What is my application status?',
      });
      assert.fail('Expected AiUnavailableError');
    } catch (err) {
      assert.ok(err instanceof AiUnavailableError);
      assert.equal(err.status, 503);
      assert.ok(err.fallback.statusSummary.includes('EV-2026-0001'));
      assert.deepEqual(err.fallback.missingDocuments, ['Class 12 Marksheet']);
    } finally {
      env.geminiApiKey = prevKey;
    }
  });

  console.log(`\nAll ${passed} automated scenarios passed.`);
  if (!env.geminiApiKey) {
    console.log('Note: GEMINI_API_KEY is not set and local MongoDB is not running; tests ran with in-memory model stubs and simulated AI unavailability.');
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
