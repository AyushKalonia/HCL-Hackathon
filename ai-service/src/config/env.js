import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const aiRoot = path.resolve(__dirname, '../..');
const repoRoot = path.resolve(aiRoot, '..');

dotenv.config({ path: path.join(aiRoot, '.env') });
dotenv.config({ path: path.join(repoRoot, '.env') });

const rawModel = process.env.GEMINI_MODEL || process.env.AI_MODEL || 'gemini-3.5-flash-lite';
const resolvedModel =
  rawModel === 'gemini-2.5-flash' || rawModel === 'gemini-3.8-flash'
    ? 'gemini-3.5-flash-lite'
    : rawModel;
const rawEmbedModel = process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001';
const resolvedEmbedModel = rawEmbedModel === 'text-embedding-004' ? 'gemini-embedding-001' : rawEmbedModel;

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || process.env.AI_PORT || 5001),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/eduvector',
  jwtSecret: process.env.JWT_SECRET || 'eduvector-dev-jwt-secret-change-in-prod',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  geminiApiKey: process.env.GEMINI_API_KEY || process.env.AI_PROVIDER_API_KEY || '',
  geminiModel: resolvedModel,
  geminiEmbeddingModel: resolvedEmbedModel,
  useAtlasVectorSearch: process.env.USE_ATLAS_VECTOR_SEARCH === 'true',
  atlasVectorIndexName: process.env.ATLAS_VECTOR_SEARCH_INDEX || 'knowledge_vector_index',
};
