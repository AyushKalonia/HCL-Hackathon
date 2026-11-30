import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { createRequire } from 'module';
import { env } from '../config/env.js';
import { KnowledgeChunk } from '../models/KnowledgeChunk.js';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');

function getEmbeddingsModel() {
  if (!env.geminiApiKey) {
    return null;
  }
  return new GoogleGenerativeAIEmbeddings({
    apiKey: env.geminiApiKey,
    model: env.geminiEmbeddingModel,
  });
}

function splitPagesFromText(rawText) {
  const pageMarkerRegex = /---\s*Page\s*(\d+)\s*---/gi;
  if (pageMarkerRegex.test(rawText)) {
    const parts = rawText.split(/---\s*Page\s*(\d+)\s*---/i);
    const pages = [];
    for (let i = 1; i < parts.length; i += 2) {
      const pageNumber = Number(parts[i]) || 1;
      const text = (parts[i + 1] || '').trim();
      if (text) {
        pages.push({ pageNumber, text });
      }
    }
    if (pages.length > 0) return pages;
  }

  if (rawText.includes('\f')) {
    return rawText
      .split('\f')
      .map((t, idx) => ({ pageNumber: idx + 1, text: t.trim() }))
      .filter((p) => p.text.length > 0);
  }

  return [{ pageNumber: 1, text: rawText.trim() }];
}

export async function extractDocumentPages({ buffer, mimeType, originalName }) {
  const lowerName = (originalName || '').toLowerCase();
  if (mimeType === 'application/pdf' || lowerName.endsWith('.pdf')) {
    const parsed = await pdfParse(buffer);
    return splitPagesFromText(parsed.text || '');
  }
  const text = buffer.toString('utf-8');
  return splitPagesFromText(text);
}

export async function ingestDocument({
  buffer,
  mimeType,
  documentName,
  documentType = 'guideline',
  programme = 'All',
}) {
  const pages = await extractDocumentPages({ buffer, mimeType, originalName: documentName });
  if (pages.length === 0) {
    throw new Error('No extractable text found in the uploaded document.');
  }

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 800,
    chunkOverlap: 120,
  });

  const chunksToStore = [];
  let chunkIndex = 0;

  for (const page of pages) {
    const splits = await splitter.splitText(page.text);
    for (const content of splits) {
      chunksToStore.push({
        documentName,
        pageNumber: page.pageNumber,
        documentType,
        programme,
        chunkIndex: chunkIndex++,
        content,
      });
    }
  }

  const embeddingsModel = getEmbeddingsModel();
  let embeddedCount = 0;

  if (embeddingsModel && chunksToStore.length > 0) {
    try {
      const vectors = await embeddingsModel.embedDocuments(chunksToStore.map((c) => c.content));
      for (let i = 0; i < chunksToStore.length; i++) {
        chunksToStore[i].embedding = vectors[i] || [];
        if (chunksToStore[i].embedding.length > 0) embeddedCount++;
      }
    } catch (err) {
      console.warn(`[RAG] Embedding generation failed during ingestion (${err.message}). Storing chunks without vectors.`);
    }
  }

  await KnowledgeChunk.deleteMany({ documentName });
  const inserted = await KnowledgeChunk.insertMany(chunksToStore);

  return {
    documentName,
    documentType,
    programme,
    pagesProcessed: pages.length,
    chunksStored: inserted.length,
    embeddingsGenerated: embeddedCount,
  };
}

function cosineSimilarity(vecA, vecB) {
  if (!vecA?.length || !vecB?.length || vecA.length !== vecB.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

function keywordOverlapScore(query, text) {
  const stopWords = new Set(['what', 'which', 'how', 'when', 'where', 'the', 'is', 'are', 'for', 'and', 'can', 'my', 'i', 'to', 'in', 'of', 'a', 'an']);
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !stopWords.has(t));
  if (tokens.length === 0) return 0;
  const lowerText = text.toLowerCase();
  let hits = 0;
  for (const token of tokens) {
    if (lowerText.includes(token)) hits++;
  }
  return hits / tokens.length;
}

export async function retrieveRelevantChunks(query, { topK = 4 } = {}) {
  const totalChunks = await KnowledgeChunk.countDocuments();
  if (totalChunks === 0) {
    return { chunks: [], retrievalMode: 'empty' };
  }

  const embeddingsModel = getEmbeddingsModel();
  let queryVector = null;

  if (embeddingsModel) {
    try {
      queryVector = await embeddingsModel.embedQuery(query);
    } catch (err) {
      console.warn(`[RAG] Query embedding failed (${err.message}). Falling back to keyword retrieval.`);
    }
  }

  // 1. Try MongoDB Atlas Vector Search if explicitly enabled and queryVector is available
  if (env.useAtlasVectorSearch && queryVector?.length) {
    try {
      const atlasResults = await KnowledgeChunk.aggregate([
        {
          $vectorSearch: {
            index: env.atlasVectorIndexName,
            path: 'embedding',
            queryVector,
            numCandidates: Math.max(topK * 10, 40),
            limit: topK,
          },
        },
        {
          $project: {
            documentName: 1,
            pageNumber: 1,
            documentType: 1,
            programme: 1,
            content: 1,
            score: { $meta: 'vectorSearchScore' },
          },
        },
      ]);

      if (atlasResults.length > 0) {
        return { chunks: atlasResults, retrievalMode: 'atlas_vector_search' };
      }
    } catch (err) {
      console.warn(`[RAG] Atlas $vectorSearch unavailable (${err.message}). Falling back to in-app cosine similarity.`);
    }
  }

  // 2. In-app cosine similarity over stored embeddings (works on local MongoDB & Atlas without vector index)
  const allChunks = await KnowledgeChunk.find(
    {},
    { documentName: 1, pageNumber: 1, documentType: 1, programme: 1, content: 1, embedding: 1 }
  ).lean();

  const hasEmbeddings = queryVector?.length && allChunks.some((c) => c.embedding?.length === queryVector.length);

  if (hasEmbeddings) {
    const scored = allChunks
      .map((chunk) => ({
        documentName: chunk.documentName,
        pageNumber: chunk.pageNumber,
        documentType: chunk.documentType,
        programme: chunk.programme,
        content: chunk.content,
        score: cosineSimilarity(queryVector, chunk.embedding),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
      .filter((c) => c.score > 0.25);

    return { chunks: scored, retrievalMode: 'cosine_similarity' };
  }

  // 3. Keyword fallback when embeddings are not configured
  const keywordScored = allChunks
    .map((chunk) => ({
      documentName: chunk.documentName,
      pageNumber: chunk.pageNumber,
      documentType: chunk.documentType,
      programme: chunk.programme,
      content: chunk.content,
      score: keywordOverlapScore(query, chunk.content),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .filter((c) => c.score > 0);

  return { chunks: keywordScored, retrievalMode: 'keyword_fallback' };
}
