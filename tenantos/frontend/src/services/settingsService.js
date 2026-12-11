import apiClient from './apiClient';
import { USE_MOCK } from '../constants';
import * as mock from './mockApi';

// These endpoints are NOT in the original required list. They are proposed here so the
// Settings page can work end to end. Confirm them with your mentor/team before relying on them.

// GET   /api/super-admin/profile
export const getProfile = () => (USE_MOCK ? mock.getProfile() : apiClient.get('/super-admin/profile').then((r) => r.data));
// PATCH /api/super-admin/profile            body: { name, email, phone }
export const updateProfile = (body) =>
  USE_MOCK ? mock.updateProfile(body) : apiClient.patch('/super-admin/profile', body).then((r) => r.data);
// PATCH /api/super-admin/password           body: { currentPassword, newPassword }
export const changePassword = (body) =>
  USE_MOCK ? mock.changePassword(body) : apiClient.patch('/super-admin/password', body).then((r) => r.data);
// GET   /api/super-admin/platform-config
export const getPlatformConfig = () =>
  USE_MOCK ? mock.getPlatformConfig() : apiClient.get('/super-admin/platform-config').then((r) => r.data);
// PATCH /api/super-admin/platform-config    body: { platformName, supportEmail, ... }
export const updatePlatformConfig = (body) =>
  USE_MOCK ? mock.updatePlatformConfig(body) : apiClient.patch('/super-admin/platform-config', body).then((r) => r.data);

// Sample-data helper (mock mode only).
export const resetSampleData = () => mock.resetSampleData();
