import apiClient from './apiClient';
import { USE_MOCK } from '../constants';
import * as mock from './mockApi';

// GET /api/super-admin/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD
export const getAnalytics = (params) =>
  USE_MOCK ? mock.getAnalytics(params) : apiClient.get('/super-admin/analytics', { params }).then((r) => r.data);
