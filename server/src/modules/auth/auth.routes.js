import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signAuthToken,
} from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { AppError, asyncHandler, sendSuccess } from '../../utils/apiResponse.js';
import { ROLES } from '../../utils/constants.js';
import { User } from './user.model.js';

const router = Router();

const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const demoLoginSchema = z.object({
  role: z.enum(['student', 'admin']).default('student'),
});

router.post(
  '/register',
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const { fullName, email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new AppError(409, 'VALIDATION_ERROR', 'An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      fullName,
      email: normalizedEmail,
      passwordHash,
      role: ROLES.STUDENT,
    });

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return sendSuccess(res, { user: user.toJSON() }, 201);
  })
);

router.post(
  '/login',
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');

    if (!user || !user.isActive) {
      throw new AppError(401, 'AUTH_REQUIRED', 'Invalid email or password.');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'AUTH_REQUIRED', 'Invalid email or password.');
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return sendSuccess(res, { user: user.toJSON() });
  })
);

router.post(
  '/demo-login',
  validateBody(demoLoginSchema),
  asyncHandler(async (req, res) => {
    const { role } = req.body;
    const targetEmail =
      role === 'admin'
        ? 'reviewer@demo.eduvector.in'
        : 'aarav.sharma@demo.eduvector.in';

    const user = await User.findOne({ email: targetEmail });
    if (!user) {
      throw new AppError(
        404,
        'NOT_FOUND',
        'Demo account not seeded yet. Run `npm run seed` in server/.'
      );
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return sendSuccess(res, { user: user.toJSON() });
  })
);

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  return sendSuccess(res, { loggedOut: true });
});

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    return sendSuccess(res, { user: req.user });
  })
);

export default router;

