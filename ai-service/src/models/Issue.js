import mongoose from 'mongoose';

const issueSchema = new mongoose.Schema(
  {
    applicationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Application', required: true, index: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', default: null },
    issueType: {
      type: String,
      enum: ['missing_document', 'field_mismatch', 'missing_field', 'document_quality', 'invalid_file', 'low_confidence'],
      required: true,
    },
    field: { type: String, required: true },
    severity: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    status: {
      type: String,
      enum: ['open', 'awaiting_student', 'resubmitted', 'under_review', 'resolved', 'escalated', 'closed'],
      default: 'open',
    },
    title: { type: String, required: true },
    description: { type: String, required: true },
    applicationValue: { type: String, default: '' },
    documentValue: { type: String, default: '' },
    studentAction: { type: String, default: '' },
    studentResponse: { type: String, default: '' },
  },
  { timestamps: true }
);

export const Issue = mongoose.model('Issue', issueSchema);
