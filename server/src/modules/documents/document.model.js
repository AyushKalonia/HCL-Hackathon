import mongoose from 'mongoose';
import {
  DOCUMENT_STATUS,
  DOCUMENT_TYPE,
  EXTRACTION_SOURCE,
} from '../../utils/constants.js';

const documentSchema = new mongoose.Schema(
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
    documentType: {
      type: String,
      enum: Object.values(DOCUMENT_TYPE),
      required: true,
      index: true,
    },
    originalName: { type: String, required: true },
    storageKey: { type: String, required: true },
    storageProvider: { type: String, default: 'cloudinary' },
    deliveryType: { type: String, default: 'private' },
    resourceType: { type: String, default: 'image' },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    version: { type: Number, default: 1 },
    status: {
      type: String,
      enum: Object.values(DOCUMENT_STATUS),
      default: DOCUMENT_STATUS.UPLOADED,
      index: true,
    },
    extractedFields: { type: mongoose.Schema.Types.Mixed, default: {} },
    extractionConfidence: { type: Number, default: 0 },
    extractionSource: {
      type: String,
      enum: Object.values(EXTRACTION_SOURCE),
      default: EXTRACTION_SOURCE.FIXTURE,
    },
    uploadedAt: { type: Date, default: Date.now },
    processedAt: { type: Date, default: null },
    replacedByDocumentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.applicationId = ret.applicationId?.toString();
        ret.studentId = ret.studentId?.toString();
        if (ret.replacedByDocumentId) {
          ret.replacedByDocumentId = ret.replacedByDocumentId.toString();
        }
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const DocumentModel = mongoose.model('Document', documentSchema);

