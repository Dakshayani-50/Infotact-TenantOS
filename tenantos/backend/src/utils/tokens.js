import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

const { secret, expiresIn, issuer, audience } = config.jwt;

// Access token for a Super Admin. The payload says WHO (subject) and WHAT KIND (role + type).
export const signAccessToken = (admin) =>
  jwt.sign({ role: 'super_admin', type: 'platform' }, secret, {
    subject: String(admin._id),
    expiresIn,
    issuer,
    audience,
    algorithm: 'HS256',
  });

export const verifyAccessToken = (token) => jwt.verify(token, secret, { issuer, audience, algorithms: ['HS256'] });

// Short-lived signed "state" used to protect the Google/Microsoft redirect from forgery (CSRF).
export const signOAuthState = (provider, nonce) =>
  jwt.sign({ provider, nonce }, secret, { expiresIn: '10m', issuer, audience: 'oauth-state', algorithm: 'HS256' });

export const verifyOAuthState = (state) => jwt.verify(state, secret, { issuer, audience: 'oauth-state', algorithms: ['HS256'] });
