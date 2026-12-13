import apiClient from './apiClient';
import { API_BASE_URL, USE_MOCK } from '../constants';
import * as mock from './mockApi';

// POST /api/auth/super-admin/login   body: { email, password }
// -> { success, data: { token, user: { id, name, email, role } } }
export const login = (credentials) =>
  USE_MOCK ? mock.login(credentials) : apiClient.post('/auth/super-admin/login', credentials).then((r) => r.data);

// POST /api/auth/forgot-password   body: { email }
// -> { success, data: { message, devResetLink? } }  (same reply whether or not the email exists)
export const forgotPassword = (body) =>
  USE_MOCK ? mock.forgotPassword(body) : apiClient.post('/auth/forgot-password', body).then((r) => r.data);

// POST /api/auth/reset-password    body: { token, password }  -> { success, data: { message } }
export const resetPassword = (body) =>
  USE_MOCK ? mock.resetPassword(body) : apiClient.post('/auth/reset-password', body).then((r) => r.data);

// Sample mode only: simulated Google/Microsoft sign-in.
// Live mode does NOT call this. The browser is sent to GET /api/auth/oauth/:provider instead
// (see oauthStartUrl) and comes back with a token. That backend part is a later step.
export const oauthLogin = (body) => mock.oauthLogin(body);
export const oauthStartUrl = (provider) => `${API_BASE_URL}/auth/oauth/${provider}`;

// GET /api/auth/me  -> { success, data: { user } }
export const me = () => (USE_MOCK ? mock.me() : apiClient.get('/auth/me').then((r) => r.data));