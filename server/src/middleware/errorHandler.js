import mongoose from 'mongoose';
import multer from 'multer';
import { AppError, sendError } from '../utils/apiResponse.js';

export function notFoundHandler(req, res) {
  return sendError(res, 404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`);
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.code, err.message, err.details);
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, 400, 'FILE_TOO_LARGE', 'File exceeds the 5 MB maximum upload limit.');
    }
    return sendError(res, 400, 'FILE_INVALID', err.message);
  }

  if (err instanceof mongoose.Error.CastError) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid resource identifier.');
  }

  if (err?.code === 11000) {
    return sendError(res, 409, 'VALIDATION_ERROR', 'A record with this value already exists.');
  }

  console.error('Unhandled server error:', err?.message || err);
  return sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected server error occurred.');
}

