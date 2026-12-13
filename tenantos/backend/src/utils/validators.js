// Small, dependency-free input validators. All of them accept untrusted input.

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isEmail = (v) => typeof v === 'string' && v.length <= 254 && EMAIL_RE.test(v.trim());

// bcrypt only uses the first 72 bytes, so we cap the length instead of silently truncating.
export function passwordProblem(pw) {
  if (typeof pw !== 'string' || pw.length < 8) return 'Password must be at least 8 characters.';
  if (pw.length > 72) return 'Password must be 72 characters or fewer.';
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Password must include at least one letter and one number.';
  return null;
}

// Always returns a string (never an object), trimmed and length-limited.
// Returning strings only is what protects us from NoSQL operator injection such as { "$ne": "" }.
export const cleanString = (v, { max = 200 } = {}) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Accepts YYYY-MM-DD only.
export function parseIsoDate(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? null : d;
}

export const oneOf = (v, allowed, fallback = '') => (allowed.includes(v) ? v : fallback);
