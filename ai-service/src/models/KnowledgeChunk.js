import mongoose from 'mongoose';

const knowledgeChunkSchema = new mongoose.Schema(
  {
    documentName: { type: String, required: true, index: true },
    pageNumber: { type: Number, default: 1 },
    documentType: { type: String, default: 'guideline' },
    programme: { type: String, default: 'All' },
    chunkIndex: { type: Number, default: 0 },
    content: { type: String, required: true },
    embedding: { type: [Number], default: [] },
  },
  { timestamps: true }
);

export const KnowledgeChunk = mongoose.model('KnowledgeChunk', knowledgeChunkSchema);
