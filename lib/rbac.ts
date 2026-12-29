/**
 * Author: Antigravity Team
 * Date: 2026-12-27
 * Task: Platform Operator Control Plane & Internal Staff RBAC
 *
 * CodeBridges Role-Based Access Control (RBAC) & Scope Matrix
 *
 * Supports the 3 parent roles plus internal Platform Operator roles:
 *  1. 'super_admin'  - Global platform owners & internal platform operators
 *  2. 'organization' - Workspace/store owners
 *  3. 'employee'     - Frontline staff (cashier, inventory_clerk, accountant, meeting_organizer, dynamic staff roles)
 */

export interface UserAuthProfile {
  id?: number | string;
  name?: string;
  email?: string;
  role?: string;
  role_slug?: string;
  role_name?: string;
  parent_role?: 'super_admin' | 'organization' | 'employee' | string;
  scope?: 'platform' | 'tenant' | string;
  is_platform_operator?: boolean;
  platform_permissions?: string[];
  permissions?: string[];
  assigned_modules?: string[];
  tenant_id?: number | string;
  outlet_id?: number | string;
  tenant_name?: string;
  company_name?: string;
  [key: string]: any;
}

export const PLATFORM_OPERATOR_ROLE_SLUGS = [
  'super_admin',
  'platform_billing',
  'platform_support',
  'platform_ops',
  'platform_devops',
  'platform_auditor',
] as const;

const DEFAULT_PLATFORM_ROLE_PERMISSIONS: Record<string, string[]> = {
  platform_billing: [
    'platform.dashboard.view',
    'platform.billing.manage',
    'platform.promos.manage',
    'platform.radar.manage',
    'platform.reconciliation.manage',
    'platform.reports.view',
  ],
  platform_support: [
    'platform.dashboard.view',
    'platform.support.manage',
    'platform.communications.manage',
    'platform.orders.view',
    'platform.tenants.view',
    'platform.users.view',
    'platform.impersonate.request',
  ],
  platform_ops: [
    'platform.dashboard.view',
    'platform.tenants.manage',
    'platform.tenants.view',
    'platform.quotas.manage',
    'platform.modules.manage',
    'platform.users.view',
  ],
  platform_devops: [
    'platform.dashboard.view',
    'platform.infra.manage',
    'platform.api_keys.manage',
    'platform.telemetry.view',
    'platform.deliveries.replay',
    'platform.smoke_tests.manage',
  ],
  platform_auditor: [
    'platform.dashboard.view',
    'platform.analytics.view',
    'platform.audit.view',
    'platform.security.view',
    'platform.sessions.view',
    'platform.roles.view',
    'platform.reports.view',
  ],
};

export const SUPER_ADMIN_ROUTE_PERMISSIONS: Record<string, string> = {
  '/super-admin/dashboard': 'platform.dashboard.view',
  '/super-admin/analytics': 'platform.analytics.view',
  '/super-admin/platform/tenants': 'platform.tenants.view|platform.tenants.manage',
  '/super-admin/users': 'platform.users.view|platform.users.manage',
  '/super-admin/platform/modules': 'platform.modules.manage',
  '/super-admin/platform/quotas': 'platform.quotas.manage',
  '/super-admin/finance/billing': 'platform.billing.manage',
  '/super-admin/finance/reconciliation': 'platform.reconciliation.manage',
  '/super-admin/finance/reports': 'platform.reports.view',
  '/super-admin/communications': 'platform.communications.manage',
  '/super-admin/security/support': 'platform.support.manage',
  '/super-admin/platform/orders': 'platform.orders.view',
  '/super-admin/smoke-tests': 'platform.smoke_tests.manage',
  '/super-admin/infrastructure/requests': 'platform.telemetry.view|platform.infra.manage',
  '/super-admin/infrastructure': 'platform.infra.manage',
  '/super-admin/api-keys': 'platform.api_keys.manage',
  '/super-admin/security/audit-logs': 'platform.audit.view',
  '/super-admin/security/events': 'platform.security.view',
  '/super-admin/security/ip-rules': 'platform.security.view',
  '/super-admin/security/sessions': 'platform.sessions.view',
  '/super-admin/security/roles': 'platform.roles.view',
  '/super-admin/settings': 'platform.settings.manage',
};

export const MODULE_CANONICAL_MAP: Record<string, string> = {
  // POS
  'pos': 'pos',
  'pos-management': 'pos',
  'cashier': 'pos',
  'kds': 'pos',
  'kds-kitchen': 'pos',
  'cfd': 'pos',
  'cfd-display': 'pos',
  'cfd-service': 'pos',

  // Inventory & Operations
  'inventory': 'inventory',
  'inventory-suite': 'inventory',
  'operations': 'inventory',
  'inventory-service': 'inventory',
  'operations-service': 'inventory',

  // Finance & Accounting
  'finance': 'finance',
  'accounting': 'finance',
  'financial': 'finance',
  'financial-management': 'finance',
  'accounting-ledger': 'finance',
  'finance-service': 'finance',

  // Meeting Management Systems
  'meetings': 'meetings',
  'meeting': 'meetings',
  'meeting-management': 'meetings',
  'mms': 'meetings',
  'meeting-systems': 'meetings',

  // HRM
  'hrm': 'hrm',
  'staff-hrm': 'hrm',
  'hr': 'hrm',
  'hrm-service': 'hrm',

  // CRM
  'crm': 'crm',
  'crm-loyalty': 'crm',
  'crm-service': 'crm',

  // Core Utilities
  'bill-subscription': 'bill-subscription',
  'subscription': 'bill-subscription',
  'organization': 'organization',
  'workspace': 'organization',
};

/**
 * Normalizes any module key or alias to its primary canonical key.
 */
export function normalizeModuleKey(moduleId: string): string {
  if (!moduleId) return '';
  const key = moduleId.toLowerCase().trim();
  return MODULE_CANONICAL_MAP[key] || key;
}

/**
 * Returns true if the user is a platform-wide Super Admin.
 */
export function isSuperAdmin(user?: UserAuthProfile | null): boolean {
  if (!user) return false;
  const parent = user.parent_role?.toLowerCase();
  const slug = (user.role_slug || user.role || '').toLowerCase();
  return parent === 'super_admin' || slug === 'super_admin';
}

/**
 * Returns true if the user is a Platform Operator (Super Admin or internal platform staff role).
 */
export function isPlatformOperator(user?: UserAuthProfile | null): boolean {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  if (user.is_platform_operator === true) return true;
  if (user.scope?.toLowerCase() === 'platform') return true;
  const slug = (user.role_slug || user.role || '').toLowerCase();
  return (PLATFORM_OPERATOR_ROLE_SLUGS as readonly string[]).includes(slug);
}

function matchesSinglePlatformPermission(granted: string[], required: string): boolean {
  if (granted.includes('*') || granted.includes('platform.*') || granted.includes(required)) {
    return true;
  }
  return granted.some((perm) => perm.endsWith('.*') && required.startsWith(perm.slice(0, -1)));
}

/**
 * Checks whether a Platform Operator holds the required platform permission(s).
 * Supports `|` OR-separated permissions and `.*` prefix wildcards.
 */
export function hasPlatformPermission(
  user?: UserAuthProfile | null,
  permission?: string
): boolean {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;
  if (!permission) return isPlatformOperator(user);

  const slug = (user.role_slug || user.role || '').toLowerCase();
  let granted: string[] = [];

  if (Array.isArray(user.platform_permissions)) {
    granted = user.platform_permissions;
  } else if (
    Array.isArray(user.permissions) &&
    user.permissions.some((p) => p === '*' || p.startsWith('platform.'))
  ) {
    granted = user.permissions;
  } else if (DEFAULT_PLATFORM_ROLE_PERMISSIONS[slug]) {
    granted = DEFAULT_PLATFORM_ROLE_PERMISSIONS[slug];
  }

  if (granted.length === 0) return false;

  const alternatives = permission
    .split('|')
    .map((p) => p.trim())
    .filter(Boolean);

  if (alternatives.length === 0) return isPlatformOperator(user);

  return alternatives.some((req) => matchesSinglePlatformPermission(granted, req));
}

/**
 * Checks whether a Platform Operator can access a given `/super-admin/*` route.
 * Always allows `/super-admin/security/profile` for any Platform Operator.
 */
export function canAccessSuperAdminRoute(
  user: UserAuthProfile | null | undefined,
  pathname: string
): boolean {
  if (!isPlatformOperator(user)) return false;
  if (isSuperAdmin(user)) return true;

  const cleanPath = (pathname || '').split('?')[0].replace(/\/+$/, '') || '/';
  if (
    cleanPath === '/super-admin/security/profile' ||
    cleanPath.startsWith('/super-admin/security/profile/')
  ) {
    return true;
  }

  let matchedPrefix = '';
  for (const prefix of Object.keys(SUPER_ADMIN_ROUTE_PERMISSIONS)) {
    if (cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)) {
      if (prefix.length > matchedPrefix.length) {
        matchedPrefix = prefix;
      }
    }
  }

  if (!matchedPrefix) {
    return isPlatformOperator(user);
  }

  return hasPlatformPermission(user, SUPER_ADMIN_ROUTE_PERMISSIONS[matchedPrefix]);
}

/**
 * Returns true if the user is an Organization / Tenant Admin or Owner.
 */
export function isOrgAdmin(user?: UserAuthProfile | null): boolean {
  if (!user) return false;
  const parent = user.parent_role?.toLowerCase();
  const slug = (user.role_slug || user.role || '').toLowerCase();
  if (parent === 'organization') return true;
  return ['organization', 'organization_owner', 'tenant_admin', 'admin', 'administrator', 'owner'].includes(slug);
}

/**
 * Returns true if the user is frontline operational staff (parent role: 'employee').
 */
export function isEmployee(user?: UserAuthProfile | null): boolean {
  if (!user) return false;
  if (isSuperAdmin(user) || isOrgAdmin(user)) return false;
  const parent = user.parent_role?.toLowerCase();
  const slug = (user.role_slug || user.role || '').toLowerCase();
  if (parent === 'employee') return true;
  return [
    'employee',
    'cashier',
    'inventory_clerk',
    'accountant',
    'hr_manager',
    'hr_admin',
    'crm_manager',
    'sales_manager',
    'outlet_manager',
    'supervisor',
    'meeting_organizer',
    'staff',
    'clerk',
    'finance',
    'inventory',
  ].includes(slug);
}

/**
 * Returns true if the user is a personal/individual account (not yet bound to an organization).
 */
export function isPersonalUser(user?: UserAuthProfile | null): boolean {
  if (!user) return false;
  return !isSuperAdmin(user) && !isOrgAdmin(user) && !isEmployee(user);
}

/**
 * Resolves the list of canonical module IDs assigned to the given user.
 */
export function getUserAssignedModules(user?: UserAuthProfile | null): string[] {
  if (!user) return [];

  // Super Admins and Organization Owners have access to all modules
  if (isSuperAdmin(user) || isOrgAdmin(user)) {
    return ['pos', 'inventory', 'finance', 'meetings', 'hrm', 'crm', 'bill-subscription', 'organization'];
  }

  // If backend provided assigned_modules, normalize and return them
  if (Array.isArray(user.assigned_modules) && user.assigned_modules.length > 0) {
    return Array.from(new Set(user.assigned_modules.map(normalizeModuleKey).filter(Boolean)));
  }

  // Fallback deduction based on role_slug / permissions for legacy/cached sessions
  const permissions = Array.isArray(user.permissions) ? user.permissions : [];
  const slug = (user.role_slug || user.role || '').toLowerCase();
  const inferred = new Set<string>();

  if (
    slug.includes('cashier') ||
    slug.includes('pos') ||
    ['outlet_manager', 'supervisor'].includes(slug) ||
    permissions.some((p) => p.startsWith('pos.'))
  ) {
    inferred.add('pos');
  }

  if (
    slug.includes('inventory') ||
    slug.includes('clerk') ||
    slug.includes('stock') ||
    slug.includes('warehouse') ||
    ['outlet_manager', 'supervisor'].includes(slug) ||
    permissions.some((p) => p.startsWith('inventory.') || p.startsWith('catalog.'))
  ) {
    inferred.add('inventory');
  }

  if (
    slug.includes('accountant') ||
    slug.includes('finance') ||
    slug.includes('bookkeeper') ||
    permissions.some((p) => p.startsWith('finance.'))
  ) {
    inferred.add('finance');
  }

  if (
    slug.includes('meeting') ||
    slug.includes('mms') ||
    permissions.some((p) => p.startsWith('meetings.'))
  ) {
    inferred.add('meetings');
  }

  if (
    slug.includes('hr') ||
    slug.includes('hrm') ||
    permissions.some((p) => p.startsWith('hrm.'))
  ) {
    inferred.add('hrm');
    inferred.add('meetings');
  }

  if (
    slug.includes('crm') ||
    slug.includes('sales') ||
    slug.includes('loyalty') ||
    permissions.some((p) => p.startsWith('crm.'))
  ) {
    inferred.add('crm');
    inferred.add('meetings');
  }

  // Dual-hat Platform Operators belonging to an internal company workspace (e.g. CodeBridges HQ) get ESS/HRM & Meetings
  if (isPlatformOperator(user) && user.tenant_id) {
    inferred.add('hrm');
    inferred.add('meetings');
  }

  return Array.from(inferred);
}

/**
 * Checks whether the user can access a specific module.
 *
 * Requirements:
 * - Super Admins can access everything.
 * - Org Admins can access modules enabled for their organization (or core utilities).
 * - Employees can ONLY access modules that are:
 *     1. Assigned to their role (assigned_modules), AND
 *     2. Enabled by their organization (orgEnabledModules).
 */
export function canUserAccessModule(
  user?: UserAuthProfile | null,
  moduleId?: string,
  orgEnabledModules?: string[]
): boolean {
  if (!user || !moduleId) return false;

  // Super Admins have universal platform access
  if (isSuperAdmin(user)) return true;

  const canonical = normalizeModuleKey(moduleId);

  // Core organization utility
  if (canonical === 'organization') {
    return isOrgAdmin(user);
  }

  // Bill & subscription management is restricted to organization admins
  if (canonical === 'bill-subscription') {
    return isOrgAdmin(user);
  }

  // For Org Admins: check if enabled for their organization
  if (isOrgAdmin(user)) {
    if (!orgEnabledModules || orgEnabledModules.length === 0) return true;
    const canonicalOrgModules = orgEnabledModules.map(normalizeModuleKey);
    return canonicalOrgModules.includes(canonical);
  }

  // For Employees: must be in assigned_modules AND enabled by the organization
  const assigned = getUserAssignedModules(user);
  const isAssignedToUser = assigned.includes(canonical);
  if (!isAssignedToUser) return false;

  if (orgEnabledModules && orgEnabledModules.length > 0) {
    const canonicalOrgModules = orgEnabledModules.map(normalizeModuleKey);
    return canonicalOrgModules.includes(canonical);
  }

  return true;
}

/**
 * Checks if a user has permission to manage (enable/disable) workspace modules.
 * Only Super Admins and Organization Admins can toggle modules or manage subscriptions.
 */
export function canUserManageModules(user?: UserAuthProfile | null): boolean {
  return isSuperAdmin(user) || isOrgAdmin(user);
}

/**
 * Checks if the user holds a granular permission string.
 */
export function hasPermission(user?: UserAuthProfile | null, permission?: string): boolean {
  if (!user || !permission) return false;
  if (isSuperAdmin(user) || isOrgAdmin(user)) return true;

  const perms = Array.isArray(user.permissions) ? user.permissions : [];
  if (perms.includes('*') || perms.includes(permission)) return true;

  // Wildcard scope check (e.g., 'pos.*' matches 'pos.checkout')
  const prefix = permission.split('.')[0] + '.*';
  return perms.includes(prefix);
}
