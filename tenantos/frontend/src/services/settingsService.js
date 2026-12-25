import apiClient from './apiClient';
import { USE_MOCK } from '../constants';
import * as mock from './mockApi';
import { toProfileBody, toPlatformConfigBody } from './adapters';

// GET /api/super-admin/profile
export const getProfile = () => (USE_MOCK ? mock.getProfile() : apiClient.get('/super-admin/profile').then((r) => r.data));
// PUT /api/super-admin/profile            body: { name, phone }   (email cannot be changed)
export const updateProfile = (body) =>
  USE_MOCK ? mock.updateProfile(body) : apiClient.put('/super-admin/profile', toProfileBody(body)).then((r) => r.data);
// PUT /api/super-admin/password           body: { currentPassword, newPassword }
export const changePassword = (body) =>
  USE_MOCK ? mock.changePassword(body) : apiClient.put('/super-admin/password', body).then((r) => r.data);
// GET /api/super-admin/platform-config
export const getPlatformConfig = () =>
  USE_MOCK ? mock.getPlatformConfig() : apiClient.get('/super-admin/platform-config').then((r) => r.data);
// PUT /api/super-admin/platform-config    body: { platformName, supportEmail, ... }
export const updatePlatformConfig = (body) =>
  USE_MOCK ? mock.updatePlatformConfig(body) : apiClient.put('/super-admin/platform-config', toPlatformConfigBody(body)).then((r) => r.data);

// Sample-data helper (mock mode only).
export const resetSampleData = () => mock.resetSampleData();
