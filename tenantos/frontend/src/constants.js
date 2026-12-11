// Central place for app-wide constants.

export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

// Base domain used to display tenant URLs. Module 1 (Dynamic Tenant Routing) owns the real value.
export const BASE_DOMAIN = 'tenantos.io';

export const ORG_STATUSES = ['active', 'suspended', 'pending'];
export const USER_ROLES = ['admin', 'manager', 'viewer'];

export const ACTION_OPTIONS = [
  { value: 'organization_created', label: 'Organization created' },
  { value: 'organization_activated', label: 'Organization activated' },
  { value: 'organization_suspended', label: 'Organization suspended' },
  { value: 'user_registered', label: 'User registered' },
  { value: 'admin_action', label: 'Admin action' },
  { value: 'login', label: 'Login' },
];

export const ACTION_LABELS = Object.fromEntries(ACTION_OPTIONS.map((a) => [a.value, a.label]));
