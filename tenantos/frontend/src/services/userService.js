import apiClient from './apiClient';
import { USE_MOCK } from '../constants';
import * as mock from './mockApi';

// GET /api/super-admin/users?page&limit&search&role&organizationId
export const getUsers = (params) =>
  USE_MOCK ? mock.getUsers(params) : apiClient.get('/super-admin/users', { params }).then((r) => r.data);
