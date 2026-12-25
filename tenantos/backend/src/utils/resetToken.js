import { randomToken, sha256Hex } from './security.js';

export const RESET_TTL_MINUTES = 30;
export const RESET_TTL_MS = RESET_TTL_MINUTES * 60 * 1000;

// A reset token is 32 random bytes (64 hex characters). Only its SHA-256 hash is stored, so a copy
// of the database cannot be used to reset anyone's password. The raw token exists only in the email.
export function createResetToken(now = new Date()) {
  const token = randomToken(32);
  return { token, hash: sha256Hex(token), expires: new Date(now.getTime() + RESET_TTL_MS) };
}

// Cheap shape check, so obviously wrong tokens never reach the database.
export const isValidResetTokenFormat = (token) => typeof token === 'string' && /^[a-f0-9]{64}$/.test(token);
