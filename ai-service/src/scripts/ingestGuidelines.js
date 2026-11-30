import fs from 'fs/promises';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB } from '../config/db.js';
import { ingestDocument } from '../services/ragService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const kbDir = path.resolve(__dirname, '../../../docs/knowledge-base');

async function run() {
  await connectDB();

  const files = await fs.readdir(kbDir);
  const supported = files.filter((f) => /\.(pdf|txt|md)$/i.test(f));

  if (supported.length === 0) {
    console.log(`[Ingest] No .pdf, .txt, or .md files found in ${kbDir}`);
    await mongoose.disconnect();
    return;
  }

  for (const filename of supported) {
    const filePath = path.join(kbDir, filename);
    const buffer = await fs.readFile(filePath);
    const ext = path.extname(filename).toLowerCase();
    const mimeType =
      ext === '.pdf' ? 'application/pdf' : ext === '.md' ? 'text/markdown' : 'text/plain';
    const documentType = filename.toLowerCase().includes('faq') ? 'faq' : 'guideline';

    const result = await ingestDocument({
      buffer,
      mimeType,
      documentName: filename,
      documentType,
      programme: 'All',
    });

    console.log('[Ingest] Completed:', result);
  }

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('[Ingest] Failed:', err.message);
  process.exit(1);
});
