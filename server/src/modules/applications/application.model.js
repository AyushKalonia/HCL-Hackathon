import mongoose from 'mongoose';
import { APPLICATION_STATUS } from '../../utils/constants.js';

const applicationSchema = new mongoose.Schema(
  {
    applicationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    programName: {
      type: String,
      default: 'B.Tech Computer Science',
      trim: true,
    },
    intake: {
      type: String,
      default: '2026',
      trim: true,
    },
    status: {
      type: String,
      enum: Object.values(APPLICATION_STATUS),
      default: APPLICATION_STATUS.DRAFT,
      index: true,
    },
    personalDetails: {
      fullName: { type: String, default: '' },
      dateOfBirth: { type: String, default: '' },
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
    },
    academicDetails: {
      class10Board: { type: String, default: '' },
      class10Year: { type: String, default: '' },
      class10Percentage: { type: String, default: '' },
      class12Board: { type: String, default: '' },
      class12Year: { type: String, default: '' },
      class12Percentage: { type: String, default: '' },
    },
    completion: {
      percentage: { type: Number, default: 0 },
      missingFields: { type: [String], default: [] },
      missingDocuments: { type: [String], default: [] },
    },
    submittedAt: { type: Date, default: null },
    reviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    decision: { type: String, default: null },
    decisionReason: { type: String, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.studentId = ret.studentId?.toString();
        if (ret.reviewerId) ret.reviewerId = ret.reviewerId.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

applicationSchema.index({ status: 1, submittedAt: -1 });

export const Application = mongoose.model('Application', applicationSchema);

