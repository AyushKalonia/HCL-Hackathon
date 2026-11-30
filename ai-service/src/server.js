import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

async function start() {
  try {
    await connectDB();
  } catch {
    console.warn('[AI Server] Starting without active MongoDB connection. Assistant endpoints will return 503 until MongoDB is reachable.');
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[EduVector AI Assistant] Listening on http://localhost:${env.port}`);
  });
}

start();
