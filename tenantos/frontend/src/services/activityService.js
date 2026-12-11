import apiClient from './apiClient';
import { USE_MOCK } from '../constants';
import * as mock from './mockApi';

// GET /api/super-admin/activity-logs?page&limit&search&action&from&to
export const getActivityLogs = (params) =>
  USE_MOCK ? mock.getActivityLogs(params) : apiClient.get('/super-admin/activity-logs', { params }).then((r) => r.data);
