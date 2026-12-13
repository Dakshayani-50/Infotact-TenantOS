import crypto from 'node:crypto';

export const sha256Hex = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');

// Cryptographically secure random token (hex).
export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('hex');

// Compares two strings without leaking, through timing, where they first differ.
export function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// Minimal Cookie header parser (so we do not need an extra dependency).
export function parseCookies(header = '') {
  const out = {};
  String(header)
    .split(';')
    .forEach((part) => {
      const i = part.indexOf('=');
      if (i < 0) return;
      const key = part.slice(0, i).trim();
      if (key) out[key] = decodeURIComponent(part.slice(i + 1).trim());
    });
  return out;
}
