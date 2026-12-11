import apiClient from './apiClient';
import { USE_MOCK } from '../constants';
import * as mock from './mockApi';

// POST /api/auth/super-admin/login   body: { email, password }
// -> { success, data: { token, user: { id, name, email, role } } }
export const login = (credentials) =>
  USE_MOCK ? mock.login(credentials) : apiClient.post('/auth/super-admin/login', credentials).then((r) => r.data);

// GET /api/auth/me  -> { success, data: { user } }
export const me = () => (USE_MOCK ? mock.me() : apiClient.get('/auth/me').then((r) => r.data));
