import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../modules/auth/user.model.js';
import { AppError, asyncHandler } from '../utils/apiResponse.js';

export const AUTH_COOKIE_NAME = 'eduvector_token';

export function signAuthToken(user) {
  return jwt.sign(
    { sub: user.id || user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: '24h' }
  );
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    secure: env.nodeEnv === 'production',
    maxAge: 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    secure: env.nodeEnv === 'production',
    path: '/',
  });
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token) {
    throw new AppError(401, 'AUTH_REQUIRED', 'Authentication is required.');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new AppError(401, 'AUTH_REQUIRED', 'Session expired or invalid.');
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) {
    throw new AppError(401, 'AUTH_REQUIRED', 'User account is unavailable.');
  }

  req.user = {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  };
  next();
});

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'AUTH_REQUIRED', 'Authentication is required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action.')
      );
    }
    return next();
  };
}

