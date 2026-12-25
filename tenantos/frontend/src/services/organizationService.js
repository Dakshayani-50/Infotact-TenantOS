import apiClient from './apiClient';
import { USE_MOCK } from '../constants';
import * as mock from './mockApi';
import { toOrganizationParams } from './adapters';

// GET /api/super-admin/organizations?page&limit&search&status&sort&order   (the pages call "sort" sortBy)
export const getOrganizations = (params) =>
  USE_MOCK
    ? mock.getOrganizations(params)
    : apiClient.get('/super-admin/organizations', { params: toOrganizationParams(params) }).then((r) => r.data);

// GET /api/super-admin/organizations/:id
export const getOrganizationById = (id) =>
  USE_MOCK ? mock.getOrganizationById(id) : apiClient.get(`/super-admin/organizations/${id}`).then((r) => r.data);

// PATCH /api/super-admin/organizations/:id/status   body: { status: 'active'|'suspended', reason? }
export const updateOrganizationStatus = (id, body) =>
  USE_MOCK
    ? mock.updateOrganizationStatus(id, body)
    : apiClient.patch(`/super-admin/organizations/${id}/status`, body).then((r) => r.data);
