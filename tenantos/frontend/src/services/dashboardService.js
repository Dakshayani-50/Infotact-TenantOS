import apiClient from './apiClient';
import { USE_MOCK } from '../constants';
import * as mock from './mockApi';
import { adaptDashboard } from './adapters';

// GET /api/super-admin/dashboard?range=12m
export const getDashboard = (params) =>
  USE_MOCK ? mock.getDashboard(params) : apiClient.get('/super-admin/dashboard', { params }).then((r) => adaptDashboard(r.data));
