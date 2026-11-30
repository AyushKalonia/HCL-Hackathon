import dotenv from 'dotenv';

dotenv.config();

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable must be set in production.');
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/eduvector',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-change-before-prod',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  cloudinary: {
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
    folder: (process.env.CLOUDINARY_FOLDER || 'eduvector-docs').trim(),
  },
  ai: {
    serviceUrl: (process.env.AI_SERVICE_URL || 'http://localhost:5001').trim(),
    provider: process.env.AI_PROVIDER || 'gemini',
    apiKey: process.env.AI_PROVIDER_API_KEY || '',
    model: process.env.AI_MODEL || 'gemini-2.5-flash',
  },
};

export function isCloudinaryConfigured() {
  return Boolean(
    env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
  );
}

