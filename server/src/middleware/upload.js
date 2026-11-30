import multer from 'multer';
import { AppError } from '../utils/apiResponse.js';
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE_BYTES } from '../utils/constants.js';

const storage = multer.memoryStorage();

export const uploadSingleDocument = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(
        new AppError(
          400,
          'FILE_INVALID',
          'Unsupported file type. Only PDF, JPG, and PNG files are allowed.'
        )
      );
    }
    cb(null, true);
  },
}).single('file');

