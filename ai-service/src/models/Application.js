import mongoose from 'mongoose';

const applicationSchema = new mongoose.Schema(
  {
    applicationNumber: { type: String, required: true, unique: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    programName: { type: String, required: true },
    intake: { type: String, required: true },
    status: {
      type: String,
      enum: ['draft', 'submitted', 'under_review', 'action_required', 'verified', 'rejected', 'withdrawn'],
      default: 'draft',
    },
    personalDetails: {
      fullName: String,
      dateOfBirth: String,
      email: String,
      phone: String,
    },
    academicDetails: {
      class10Board: String,
      class10Year: String,
      class10Percentage: String,
      class12Board: String,
      class12Year: String,
      class12Percentage: String,
    },
    completion: {
      percentage: { type: Number, default: 0 },
      missingFields: [{ type: String }],
      missingDocuments: [{ type: String }],
    },
    submittedAt: { type: Date, default: null },
    decisionReason: { type: String, default: null },
  },
  { timestamps: true }
);

export const Application = mongoose.model('Application', applicationSchema);
