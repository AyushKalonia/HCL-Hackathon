import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { isDBConnected } from './config/db.js';
import { env } from './config/env.js';
import assistantRoutes from './routes/assistantRoutes.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      service: 'eduvector-ai-assistant',
      status: 'ok',
      dbConnected: isDBConnected(),
    });
  });

  app.use('/api/assistant', assistantRoutes);

  app.use((err, _req, res, _next) => {
    console.error('[AI Assistant Server Error]', err);
    res.status(err.status || 500).json({
      success: false,
      error: {
        code: err.code || 'INTERNAL_ERROR',
        message: err.message || 'Internal server error',
      },
    });
  });

  return app;
}
