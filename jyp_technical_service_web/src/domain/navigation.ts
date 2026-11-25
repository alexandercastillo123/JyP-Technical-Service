// ============================================================================
// Navegación por rol (SPEC-QA-WEB-002, RF-06)
// Fuente única de verdad para las vistas que cada rol puede abrir.
// ============================================================================

import { UserRole } from './types';

const SHARED_VIEWS = ['chat-center', 'profile'];

export const ROLE_VIEWS: Record<UserRole, string[]> = {
  admin: [
    'admin-overview',
    'admin-technicians',
    'admin-branches',
    'admin-categories',
    'admin-incidents',
    ...SHARED_VIEWS,
  ],
  technician: [
    'tech-home',
    'tech-profile',
    'tech-marketplace',
    'tech-portal',
    ...SHARED_VIEWS,
  ],
  branch: [
    'branch-dashboard',
    'live-dispatch',
    'branch-marketplace',
    'branch-schedule',
    'branch-team',
    'inventory',
    'branch-orders',
    ...SHARED_VIEWS,
  ],
  client: [
    'client-home',
    'client-request',
    'client-branches',
    'client-store',
    'client-tracking',
    'client-orders',
    ...SHARED_VIEWS,
  ],
};

/** RF-06.1: una vista sólo puede abrirse si pertenece al rol activo. */
export function isViewAllowedForRole(view: string, role: UserRole): boolean {
  return ROLE_VIEWS[role].includes(view);
}
