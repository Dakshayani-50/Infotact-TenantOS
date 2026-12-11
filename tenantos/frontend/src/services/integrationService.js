import axios from 'axios';
import { USE_MOCK } from '../constants';

// ----------------------------------------------------------------------------
// Integration interfaces for the other TenantOS modules.
// Nothing here assumes those modules exist yet. Each module is reached through
// its own base URL (from .env). Until a URL is set, the status is "not configured".
//
// Expected contracts (to agree with teammates) are documented in docs/INTEGRATION.md.
// ----------------------------------------------------------------------------

export const MODULES = [
  {
    key: 'routing',
    name: 'Module 1 · Dynamic Tenant Routing',
    provides: 'Tenant identification (subdomain → organization)',
    url: import.meta.env.VITE_MODULE1_URL || '',
  },
  {
    key: 'isolation',
    name: 'Module 2 · Data Isolation Strategy',
    provides: 'Organization records and tenant database information',
    url: import.meta.env.VITE_MODULE2_URL || '',
  },
  {
    key: 'rbac',
    name: 'Module 3 · Advanced RBAC Engine',
    provides: 'Authentication, user roles and permissions',
    url: import.meta.env.VITE_MODULE3_URL || '',
  },
];

// Calls GET {moduleUrl}/health. Returns 'sample' | 'not-configured' | 'connected' | 'unreachable'.
export async function checkModule(moduleDef) {
  if (USE_MOCK) return { status: 'sample' };
  if (!moduleDef.url) return { status: 'not-configured' };
  try {
    await axios.get(`${moduleDef.url.replace(/\/$/, '')}/health`, { timeout: 5000 });
    return { status: 'connected' };
  } catch {
    return { status: 'unreachable' };
  }
}
