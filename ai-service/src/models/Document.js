import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    applicationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Application', required: true, index: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    documentType: {
      type: String,
      enum: ['class10_marksheet', 'class12_marksheet', 'identity_document', 'transfer_certificate'],
      required: true,
    },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    version: { type: Number, default: 1 },
    status: {
      type: String,
      enum: ['uploaded', 'processing', 'processed', 'needs_review', 'accepted', 'rejected', 'replaced'],
      default: 'uploaded',
    },
    extractionSource: { type: String, enum: ['ocr', 'fixture', 'manual'], default: 'fixture' },
    extractionConfidence: { type: Number, default: 0.95 },
    extractedFields: { type: mongoose.Schema.Types.Mixed, default: {} },
    uploadedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Document = mongoose.model('Document', documentSchema);
