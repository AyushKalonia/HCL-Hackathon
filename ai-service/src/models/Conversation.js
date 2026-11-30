import mongoose from 'mongoose';

const sourceRefSchema = new mongoose.Schema(
  {
    documentName: { type: String, required: true },
    pageNumber: { type: Number, default: null },
    documentType: { type: String, default: '' },
    programme: { type: String, default: '' },
    snippet: { type: String, default: '' },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    sources: { type: [sourceRefSchema], default: [] },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const conversationSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, default: 'Admission Assistant Chat' },
    messages: { type: [messageSchema], default: [] },
  },
  { timestamps: true }
);

export const Conversation = mongoose.model('Conversation', conversationSchema);
