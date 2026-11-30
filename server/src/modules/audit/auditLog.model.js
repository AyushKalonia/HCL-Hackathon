import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    actorId: { type: String, default: 'system' },
    actorRole: {
      type: String,
      enum: ['student', 'reviewer', 'admin', 'system'],
      required: true,
    },
    action: { type: String, required: true },
    entityType: {
      type: String,
      enum: ['application', 'document', 'issue'],
      required: true,
    },
    entityId: { type: String, required: true },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
    summary: { type: String, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.applicationId = ret.applicationId?.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

auditLogSchema.index({ applicationId: 1, createdAt: -1 });

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);

