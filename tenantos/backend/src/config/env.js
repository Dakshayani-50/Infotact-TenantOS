// Reads and validates environment variables once, at start-up.
// If something important is missing the server refuses to start with a clear message.
import 'dotenv/config';

const env = process.env;

function required(name) {
  const value = env[name];
  if (!value || !value.trim()) {
    throw new Error(`Missing environment variable ${name}. Copy .env.example to .env and fill it in.`);
  }
  return value.trim();
}

const bool = (name, fallback = false) => (env[name] === undefined || env[name] === '' ? fallback : env[name].toLowerCase() === 'true');
const trimSlash = (s) => s.replace(/\/+$/, '');

const jwtSecret = required('JWT_SECRET');
if (jwtSecret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters long.');
if (env.NODE_ENV === 'production' && jwtSecret.startsWith('replace-this')) {
  throw new Error('JWT_SECRET is still the example value. Set a real secret before running in production.');
}

const publicApiUrl = trimSlash(env.PUBLIC_API_URL || `http://localhost:${env.PORT || 5000}`);

export const config = {
  env: env.NODE_ENV || 'development',
  isProduction: env.NODE_ENV === 'production',
  port: Number(env.PORT) || 5000,
  mongoUri: required('MONGODB_URI'),
  frontendUrl: trimSlash(env.FRONTEND_URL || 'http://localhost:5173'),
  publicApiUrl,
  allowAdminSignup: bool('ALLOW_ADMIN_SIGNUP', true),
  devShowResetLink: bool('DEV_SHOW_RESET_LINK', false),
  jwt: {
    secret: jwtSecret,
    expiresIn: env.JWT_EXPIRES_IN || '8h',
    issuer: 'tenantos-module4',
    audience: 'tenantos-platform',
  },
  smtp: {
    host: env.SMTP_HOST || '',
    port: Number(env.SMTP_PORT) || 587,
    user: env.SMTP_USER || '',
    pass: env.SMTP_PASS || '',
    from: env.MAIL_FROM || 'TenantOS <no-reply@tenantos.io>',
  },
  oauth: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID || '',
      clientSecret: env.GOOGLE_CLIENT_SECRET || '',
    },
    microsoft: {
      clientId: env.MICROSOFT_CLIENT_ID || '',
      clientSecret: env.MICROSOFT_CLIENT_SECRET || '',
      tenantId: env.MICROSOFT_TENANT_ID || '',
    },
  },
  collections: {
    organizations: env.ORGANIZATIONS_COLLECTION || 'organizations',
    users: env.USERS_COLLECTION || 'users',
    activityLogs: env.ACTIVITY_LOGS_COLLECTION || 'activity_logs',
    platformAdmins: env.PLATFORM_ADMINS_COLLECTION || 'platform_admins',
  },
};
