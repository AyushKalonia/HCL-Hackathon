import mongoose from 'mongoose';
import { ISSUE_STATUS, ISSUE_TYPE } from '../../utils/constants.js';

const internalNoteSchema = new mongoose.Schema(
  {
    author: { type: String, required: true },
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const issueSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document',
      default: null,
    },
    validationRunId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ValidationRun',
      default: null,
    },
    issueType: {
      type: String,
      enum: Object.values(ISSUE_TYPE),
      required: true,
    },
    field: { type: String, default: null },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: Object.values(ISSUE_STATUS),
      default: ISSUE_STATUS.OPEN,
      index: true,
    },
    title: { type: String, required: true },
    description: { type: String, required: true },
    applicationValue: { type: String, default: '' },
    documentValue: { type: String, default: '' },
    studentAction: { type: String, required: true },
    studentResponse: { type: String, default: '' },
    internalNotes: { type: [internalNoteSchema], default: [] },
    resolvedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.applicationId = ret.applicationId?.toString();
        ret.studentId = ret.studentId?.toString();
        if (ret.documentId) ret.documentId = ret.documentId.toString();
        if (ret.validationRunId) ret.validationRunId = ret.validationRunId.toString();
        if (Array.isArray(ret.internalNotes)) {
          ret.internalNotes = ret.internalNotes.map((n) => ({
            id: n._id?.toString(),
            author: n.author,
            text: n.text,
            createdAt: n.createdAt,
          }));
        }
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export function sanitizeIssueForStudent(issueDoc) {
  const obj = typeof issueDoc.toJSON === 'function' ? issueDoc.toJSON() : { ...issueDoc };
  delete obj.internalNotes;
  return obj;
}

export const Issue = mongoose.model('Issue', issueSchema);

