import apiClient from './apiClient';
import { USE_MOCK } from '../constants';
import * as mock from './mockApi';
import { adaptUsers, toUserParams, clean } from './adapters';

// The Users page needs the user list, platform-wide statistics and the organization names for its filter.
// Live mode gets them from three endpoints and joins them here:
//   GET /api/super-admin/users?page&limit&search&role&organization
//   GET /api/super-admin/users/stats?range=6m
//   GET /api/super-admin/organizations?limit=100
export async function getUsers(params) {
  if (USE_MOCK) return mock.getUsers(params);
  const [list, stats, orgs] = await Promise.all([
    apiClient.get('/super-admin/users', { params: toUserParams(params) }),
    apiClient.get('/super-admin/users/stats', { params: { range: '6m' } }),
    apiClient.get('/super-admin/organizations', { params: clean({ limit: 100, sort: 'name', order: 'asc' }) }),
  ]);
  return adaptUsers(list.data, stats.data, orgs.data);
}
