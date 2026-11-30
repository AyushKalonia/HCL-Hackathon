import mongoose from 'mongoose';

const checkSchema = new mongoose.Schema(
  {
    checkId: { type: String, required: true },
    field: { type: String, required: true },
    result: {
      type: String,
      enum: ['match', 'mismatch', 'missing', 'low_confidence', 'not_applicable'],
      required: true,
    },
    applicationValue: { type: String, default: '' },
    documentValue: { type: String, default: '' },
    confidence: { type: Number, default: null },
    ruleVersion: { type: String, default: '1' },
  },
  { _id: false }
);

const validationRunSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document',
      default: null,
    },
    runNumber: { type: Number, required: true },
    trigger: {
      type: String,
      enum: ['submission', 'upload', 'resubmission', 'reviewer', 'manual'],
      default: 'submission',
    },
    overallResult: {
      type: String,
      enum: ['pass', 'needs_review', 'issues_found', 'failed'],
      required: true,
    },
    checks: { type: [checkSchema], default: [] },
    createdBy: { type: String, default: 'system' },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.applicationId = ret.applicationId?.toString();
        if (ret.documentId) ret.documentId = ret.documentId.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

validationRunSchema.index({ applicationId: 1, createdAt: -1 });

export const ValidationRun = mongoose.model('ValidationRun', validationRunSchema);

