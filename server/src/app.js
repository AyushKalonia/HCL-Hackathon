import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import adminRoutes from './modules/admin/admin.routes.js';
import aiRoutes from './modules/ai/ai.routes.js';
import applicationRoutes from './modules/applications/application.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import documentRoutes from './modules/documents/document.routes.js';
import issueRoutes from './modules/issues/issue.routes.js';
import validationRoutes from './modules/validation/validation.routes.js';
import { sendSuccess } from './utils/apiResponse.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
  });

  const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.get('/health', (_req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    return sendSuccess(res, {
      status: 'ok',
      service: 'eduvector-server',
      database: dbReady ? 'connected' : 'disconnected',
    });
  });

  app.use('/api/v1/auth', authLimiter, authRoutes);
  app.use('/api/v1/applications', applicationRoutes);
  app.use('/api/v1/documents', documentRoutes);
  app.use('/api/v1/validation', validationRoutes);
  app.use('/api/v1/issues', issueRoutes);
  app.use('/api/v1/admin', adminRoutes);
  app.use('/api/v1/ai', aiLimiter, aiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

