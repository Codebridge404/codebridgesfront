/**
 * Author: Antigravity Team
 * Date: 2026-11-17
 * Task: BD-0162 - Strict 2FA Login Challenge & Setup Password Confirmation
 */
import { apiFetch, ensureCsrfCookie, getAuthToken, getAuthUser, setAuthToken, setRefreshToken, setAuthUser, removeAuthToken } from './client';
import { clearOfflineNonQueueData } from '../offlineStore';
import { syncBrowserSessionLocation } from '../sessionLocation';

export async function loginApi(email: string, password: string) {
  await ensureCsrfCookie();
  let res: any;
  try {
    res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  } catch (err: any) {
    if (
      err?.code === 'TWO_FACTOR_REQUIRED' ||
      err?.payload?.code === 'TWO_FACTOR_REQUIRED' ||
      err?.payload?.two_factor_required ||
      err?.payload?.requires_two_factor
    ) {
      return err.payload;
    }
    throw err;
  }

  const authToken = res?.token || res?.access_token || res?.data?.token || res?.data?.access_token;
  const refreshToken = res?.refresh_token || res?.data?.refresh_token;
  const user = res?.user || res?.data?.user;

  if (authToken) {
    setAuthToken(authToken);
    if (refreshToken) {
      setRefreshToken(refreshToken);
    }
    if (user) {
      setAuthUser(user);
      syncBrowserSessionLocation(true);
      if (typeof window !== 'undefined' && (user.preferred_language === 'en' || user.preferred_language === 'km')) {
        try {
          const rawPrefs = localStorage.getItem('cb_user_preferences');
          const parsedPrefs = rawPrefs ? JSON.parse(rawPrefs) : {};
          const nextPrefs = { ...parsedPrefs, language: user.preferred_language };
          localStorage.setItem('cb_user_preferences', JSON.stringify(nextPrefs));
          localStorage.setItem('cb_pos_lang', user.preferred_language);
          window.dispatchEvent(new CustomEvent('cb_language_updated', { detail: user.preferred_language }));
          window.dispatchEvent(new CustomEvent('cb_theme_updated', { detail: nextPrefs }));
        } catch {}
      }
    }
    if (typeof window !== 'undefined') {
      const orgName = user?.tenant_name || user?.company_name;
      if (orgName) {
        localStorage.setItem('active_org', orgName);
        window.dispatchEvent(new CustomEvent('cb_org_changed', { detail: { orgName } }));
      } else {
        localStorage.removeItem('active_org');
        localStorage.removeItem('cb_active_org_name');
        localStorage.removeItem('cb_active_org_logo');
        window.dispatchEvent(new CustomEvent('cb_org_changed', { detail: { orgName: '', logoUrl: null } }));
      }
    }
  }

  return res;
}

export async function quickSwitchApi(pin_code: string, outlet_id?: string) {
  await ensureCsrfCookie();
  const res = await apiFetch('/auth/quick-switch', {
    method: 'POST',
    body: JSON.stringify({ pin_code, outlet_id }),
  });

  const authToken = res?.token || res?.access_token || res?.sanctum_token || res?.data?.token;
  const refreshToken = res?.refresh_token || res?.data?.refresh_token;
  const user = res?.user || res?.data?.user;

  if (authToken) {
    setAuthToken(authToken);
    if (refreshToken) {
      setRefreshToken(refreshToken);
    }
    if (user) {
      setAuthUser(user);
      syncBrowserSessionLocation(true);
      if (typeof window !== 'undefined' && (user.preferred_language === 'en' || user.preferred_language === 'km')) {
        try {
          const rawPrefs = localStorage.getItem('cb_user_preferences');
          const parsedPrefs = rawPrefs ? JSON.parse(rawPrefs) : {};
          const nextPrefs = { ...parsedPrefs, language: user.preferred_language };
          localStorage.setItem('cb_user_preferences', JSON.stringify(nextPrefs));
          localStorage.setItem('cb_pos_lang', user.preferred_language);
          window.dispatchEvent(new CustomEvent('cb_language_updated', { detail: user.preferred_language }));
          window.dispatchEvent(new CustomEvent('cb_theme_updated', { detail: nextPrefs }));
        } catch {}
      }
    }
    if (typeof window !== 'undefined') {
      const orgName = user?.tenant_name || user?.company_name;
      if (orgName) {
        localStorage.setItem('active_org', orgName);
        window.dispatchEvent(new CustomEvent('cb_org_changed', { detail: { orgName } }));
      } else {
        localStorage.removeItem('active_org');
        localStorage.removeItem('cb_active_org_name');
        localStorage.removeItem('cb_active_org_logo');
        window.dispatchEvent(new CustomEvent('cb_org_changed', { detail: { orgName: '', logoUrl: null } }));
      }
    }
  }

  return res;
}

export async function registerApi(userData: { name: string; email?: string; password: string; role?: string; phone?: string }) {
  const res = await apiFetch('/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData),
  });

  const authToken = res?.token || res?.access_token || res?.data?.token;
  const refreshToken = res?.refresh_token || res?.data?.refresh_token;
  const user = res?.user || res?.data?.user;

  if (authToken) {
    setAuthToken(authToken);
    if (refreshToken) {
      setRefreshToken(refreshToken);
    }
    if (user) {
      setAuthUser(user);
      syncBrowserSessionLocation(true);
      if (typeof window !== 'undefined' && (user.preferred_language === 'en' || user.preferred_language === 'km')) {
        try {
          const rawPrefs = localStorage.getItem('cb_user_preferences');
          const parsedPrefs = rawPrefs ? JSON.parse(rawPrefs) : {};
          const nextPrefs = { ...parsedPrefs, language: user.preferred_language };
          localStorage.setItem('cb_user_preferences', JSON.stringify(nextPrefs));
          localStorage.setItem('cb_pos_lang', user.preferred_language);
          window.dispatchEvent(new CustomEvent('cb_language_updated', { detail: user.preferred_language }));
          window.dispatchEvent(new CustomEvent('cb_theme_updated', { detail: nextPrefs }));
        } catch {}
      }
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('active_org');
      localStorage.removeItem('cb_active_org_name');
      localStorage.removeItem('cb_active_org_logo');
      window.dispatchEvent(new CustomEvent('cb_org_changed', { detail: { orgName: '', logoUrl: null } }));
    }
  }

  return res;
}

export async function logoutApi() {
  try {
    await apiFetch('/auth/logout', { method: 'POST' });
  } catch {
    // Token may already be revoked or expired on backend
  } finally {
    await clearOfflineNonQueueData();
    removeAuthToken();
  }
}

export async function updateLanguagePreferenceApi(language: 'en' | 'km') {
  const token = getAuthToken();
  if (!token) return null;
  try {
    return await apiFetch('/me/language', {
      method: 'PATCH',
      body: JSON.stringify({ language }),
    });
  } catch {
    return null;
  }
}

export async function getMeApi() {
  const token = getAuthToken();
  if (!token) return null;
  try {
    return await apiFetch('/me');
  } catch (e) {
    return null;
  }
}

export async function verifyPinApi(pin_code: string) {
  return await apiFetch('/auth/verify-pin', {
    method: 'POST',
    body: JSON.stringify({ pin_code }),
  });
}

export async function getSessionsApi() {
  return await apiFetch('/auth/sessions');
}

export async function revokeSessionApi(id: string | number) {
  return await apiFetch(`/auth/sessions/${id}`, {
    method: 'DELETE',
  });
}

export async function logoutAllDevicesApi(include_current = false) {
  return await apiFetch('/auth/logout-all-devices', {
    method: 'POST',
    body: JSON.stringify({ include_current }),
  });
}

export async function toggle2faApi(enable: boolean) {
  return await apiFetch('/auth/2fa/toggle', {
    method: 'POST',
    body: JSON.stringify({ enable }),
  });
}

export async function inviteStaffApi(email: string, role: string, outlet_id?: string) {
  return await apiFetch('/users/invite', {
    method: 'POST',
    body: JSON.stringify({ email, role, outlet_id }),
  });
}

export async function getInvitationsApi(params?: { status?: string; search?: string }) {
  const qs = new URLSearchParams();
  if (params?.status) qs.set('status', params.status);
  if (params?.search) qs.set('search', params.search);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  return await apiFetch(`/invitations${query}`);
}

export async function createInvitationApi(data: { email: string; role: string; outlet_id?: string | number; tenant_id?: string | number }) {
  return await apiFetch('/invitations', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function resendInvitationApi(id: number | string) {
  return await apiFetch(`/invitations/${id}/resend`, {
    method: 'POST',
  });
}

export async function revokeInvitationApi(id: number | string) {
  return await apiFetch(`/invitations/${id}`, {
    method: 'DELETE',
  });
}

export async function verifyInviteApi(token: string) {
  return await apiFetch(`/auth/verify-invite?token=${encodeURIComponent(token)}`);
}

export async function acceptInviteApi(data: { token: string; name: string; password: string; pin_code?: string; phone?: string }) {
  const res = await apiFetch('/auth/accept-invite', {
    method: 'POST',
    body: JSON.stringify(data),
  });

  const authToken = res?.token || res?.access_token || res?.data?.token;
  const user = res?.user || res?.data?.user;

  if (authToken) {
    setAuthToken(authToken);
    if (user) {
      setAuthUser(user);
      syncBrowserSessionLocation(true);
      if (typeof window !== 'undefined' && (user.preferred_language === 'en' || user.preferred_language === 'km')) {
        try {
          const rawPrefs = localStorage.getItem('cb_user_preferences');
          const parsedPrefs = rawPrefs ? JSON.parse(rawPrefs) : {};
          const nextPrefs = { ...parsedPrefs, language: user.preferred_language };
          localStorage.setItem('cb_user_preferences', JSON.stringify(nextPrefs));
          localStorage.setItem('cb_pos_lang', user.preferred_language);
          window.dispatchEvent(new CustomEvent('cb_language_updated', { detail: user.preferred_language }));
          window.dispatchEvent(new CustomEvent('cb_theme_updated', { detail: nextPrefs }));
        } catch {}
      }
    }
  }

  return res;
}

export async function getQuotaUsageApi() {
  return await apiFetch('/tenants/quota-usage');
}

// Developer / Merchant API Keys
export async function getApiKeysApi() {
  return await apiFetch('/api-keys');
}

export async function createApiKeyApi(data: { name: string; permissions?: string[]; expires_in_days?: number }) {
  return await apiFetch('/api-keys', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function deleteApiKeyApi(id: string) {
  return await apiFetch(`/api-keys/${id}`, {
    method: 'DELETE',
  });
}

export async function toggleApiKeyApi(id: string) {
  return await apiFetch(`/api-keys/${id}/toggle`, {
    method: 'PUT',
  });
}

export async function getUsersApi(role?: string, search?: string, scope: string = 'staff') {
  try {
    const params = new URLSearchParams();
    if (role && role !== 'all') params.append('role', role);
    if (search) params.append('search', search);
    if (scope) params.append('scope', scope);
    const query = params.toString() ? `?${params.toString()}` : '';
    return await apiFetch(`/users${query}`);
  } catch (err) {
    console.warn('[Users API] Error fetching users:', err);
    return { status: 'success', data: [] };
  }
}

export async function lookupUsersApi(query: string) {
  try {
    return await apiFetch(`/users/lookup?q=${encodeURIComponent(query)}`);
  } catch (err) {
    console.warn('[Users Lookup API] Error:', err);
    return { status: 'success', data: [] };
  }
}

export async function attachUserApi(data: { user_id?: number | string; email?: string; role: string; outlet_id?: string; pin_code?: string }) {
  return await apiFetch('/users/attach', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function createUserApi(data: any) {
  return await apiFetch('/users', { method: 'POST', body: JSON.stringify(data) });
}

export async function updateUserApi(id: number | string, data: any) {
  return await apiFetch(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function resetUserPasswordApi(id: number | string, password: string) {
  return await apiFetch(`/users/${id}/reset-password`, {
    method: 'POST',
    body: JSON.stringify({ password, new_password: password }),
  });
}

export async function deleteUserApi(id: number | string) {
  return await apiFetch(`/users/${id}`, { method: 'DELETE' });
}

export async function getRolesApi() {
  return await apiFetch('/roles');
}

export async function getPermissionsApi() {
  return await apiFetch('/permissions');
}

export async function createRoleApi(data: { name: string; description?: string; permission_ids?: (string | number)[]; company_id?: string }) {
  return await apiFetch('/roles', { method: 'POST', body: JSON.stringify(data) });
}

export async function getRoleByIdApi(id: string) {
  return await apiFetch(`/roles/${id}`);
}

export async function updateRoleApi(id: string, data: { name?: string; description?: string; permission_ids?: (string | number)[] }) {
  return await apiFetch(`/roles/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function cloneRoleApi(id: string | number, data?: { name?: string; description?: string }) {
  return await apiFetch(`/roles/${id}/clone`, {
    method: 'POST',
    body: JSON.stringify(data ?? {}),
  });
}

export async function deleteRoleApi(id: string) {
  return await apiFetch(`/roles/${id}`, { method: 'DELETE' });
}

export async function getRolePermissionsApi() {
  return await apiFetch('/roles/permissions');
}

export async function getRoleDetailApi(id: string) {
  return await apiFetch(`/roles/${id}`);
}

export async function getAuditLogsApi(module?: string) {
  const url = module && module !== 'all' ? `/audit-logs?module=${encodeURIComponent(module)}` : '/audit-logs';
  return await apiFetch(url);
}

export async function getCurrentUserApi() {
  const res = await apiFetch('/me');
  const freshUser = res?.user ?? res?.data?.user ?? null;
  if (freshUser) {
    setAuthUser(freshUser);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cb_user_updated', { detail: { user: freshUser } }));
    }
  }
  return res;
}

export async function updateUserProfileApi(
  payload: FormData | { name?: string; phone?: string; pin_code?: string; avatar_url?: string | null; remove_avatar?: boolean }
) {
  const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData;
  const res: any = await apiFetch('/auth/profile', {
    method: 'POST',
    body: isFormData ? payload : JSON.stringify(payload),
  });

  if (res?.user) {
    setAuthUser(res.user);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cb_user_updated', { detail: { user: res.user } }));
    }
  }

  return res;
}

export async function updateUserPasswordApi(payload: { current_password: string; new_password: string }) {
  return await apiFetch('/auth/password', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}


/**
 * Dynamically resolves and formats real-time display title for any role or custom RBAC role.
 */
export function getRoleDisplayName(userOrRole?: any, activeOrgName?: string): string {
  if (!userOrRole) return 'Organization';
  const userObj = typeof userOrRole === 'object' ? userOrRole : null;
  const roleSlug = (typeof userOrRole === 'string' ? userOrRole : userOrRole?.role || '').toLowerCase();

  // 1. Super Admin
  if (roleSlug === 'super_admin') return 'Super Admin';

  // 2. Organization (Tenant Owner / Administrator)
  if (['organization', 'admin', 'administrator', 'owner', 'organization_owner', 'tenant_admin'].includes(roleSlug)) {
    return 'Organization';
  }

  // 3. Dynamic Sub-Role assigned by Organization
  if (userObj?.role_name) {
    return userObj.role_name;
  }

  // Known sub-role templates
  if (roleSlug === 'cashier') return 'Cashier';
  if (roleSlug === 'inventory_clerk') return 'Stock Clerk';
  if (roleSlug === 'accountant') return 'Accountant';
  if (roleSlug === 'meeting_organizer') return 'Meeting Coordinator';
  if (roleSlug === 'outlet_manager' || roleSlug === 'manager') return 'Store Manager';
  if (roleSlug === 'supervisor') return 'Shift Supervisor';

  // 4. Default Parent Role: Employees
  if (roleSlug === 'employee') return 'Employee';

  return roleSlug.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()) || 'Employee';
}

// -------------------------------------------------------------
// Two-Factor Authentication (2FA) & Recovery Codes
// -------------------------------------------------------------

export async function verify2faChallengeApi(challenge_id: string, code: string) {
  await ensureCsrfCookie();
  const res = await apiFetch('/auth/2fa/challenge', {
    method: 'POST',
    body: JSON.stringify({ challenge_id, code }),
  });

  const authToken = res?.token || res?.access_token || res?.data?.access_token;
  const refreshToken = res?.refresh_token || res?.data?.refresh_token;
  const user = res?.user || res?.data?.user;

  if (authToken) {
    setAuthToken(authToken);
    if (refreshToken) {
      setRefreshToken(refreshToken);
    }
    if (user) {
      setAuthUser(user);
      syncBrowserSessionLocation(true);
      if (typeof window !== 'undefined' && (user.preferred_language === 'en' || user.preferred_language === 'km')) {
        try {
          const rawPrefs = localStorage.getItem('cb_user_preferences');
          const parsedPrefs = rawPrefs ? JSON.parse(rawPrefs) : {};
          const nextPrefs = { ...parsedPrefs, language: user.preferred_language };
          localStorage.setItem('cb_user_preferences', JSON.stringify(nextPrefs));
          localStorage.setItem('cb_pos_lang', user.preferred_language);
          window.dispatchEvent(new CustomEvent('cb_language_updated', { detail: user.preferred_language }));
          window.dispatchEvent(new CustomEvent('cb_theme_updated', { detail: nextPrefs }));
        } catch {}
      }
    }
    if (typeof window !== 'undefined') {
      const orgName = user?.tenant_name || user?.company_name;
      if (orgName) {
        localStorage.setItem('active_org', orgName);
        window.dispatchEvent(new CustomEvent('cb_org_changed', { detail: { orgName } }));
      }
    }
  }

  return res;
}

export async function setup2faApi(password?: string) {
  return await apiFetch('/auth/2fa/setup', {
    method: 'POST',
    body: JSON.stringify(password ? { password } : {}),
  });
}

function syncCachedTwoFactorEnabled(enabled: boolean) {
  const existing = getAuthUser();
  if (existing && typeof existing === 'object') {
    const updated = { ...existing, two_factor_enabled: enabled };
    setAuthUser(updated);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cb_user_updated', { detail: { user: updated } }));
    }
  }
}

export async function confirm2faApi(code: string) {
  const res = await apiFetch('/auth/2fa/confirm', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });

  if (res?.status === 'success' || res?.two_factor_enabled === true || res?.data?.two_factor_enabled === true) {
    syncCachedTwoFactorEnabled(true);
    try {
      await getCurrentUserApi();
    } catch {
      // Keep optimistic cached state if /me refresh temporarily fails
    }
  }

  return res;
}

export async function disable2faApi(password: string) {
  const res = await apiFetch('/auth/2fa/disable', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });

  if (res?.status === 'success' || res?.two_factor_enabled === false || res?.data?.two_factor_enabled === false) {
    syncCachedTwoFactorEnabled(false);
    try {
      await getCurrentUserApi();
    } catch {
      // Keep optimistic cached state if /me refresh temporarily fails
    }
  }

  return res;
}

export interface TwoFactorReauthCredentials {
  password?: string;
  code?: string;
}

function buildTwoFactorReauthHeaders(reauth?: TwoFactorReauthCredentials): Record<string, string> {
  const headers: Record<string, string> = {};
  if (reauth?.password) {
    headers['X-Reauth-Password'] = reauth.password;
  }
  if (reauth?.code) {
    headers['X-2FA-Code'] = reauth.code.trim();
  }
  return headers;
}

export async function getTwoFactorRecoveryCodesApi(reauth?: TwoFactorReauthCredentials) {
  return await apiFetch('/auth/2fa/recovery-codes', {
    method: 'GET',
    headers: buildTwoFactorReauthHeaders(reauth),
  });
}

export async function regenerateTwoFactorRecoveryCodesApi(reauth?: TwoFactorReauthCredentials) {
  const body: Record<string, string> = {};
  if (reauth?.password) body.password = reauth.password;
  if (reauth?.code) body.code = reauth.code.trim();

  return await apiFetch('/auth/2fa/recovery-codes', {
    method: 'POST',
    headers: buildTwoFactorReauthHeaders(reauth),
    body: JSON.stringify(body),
  });
}

export async function revokeAllPasskeysApi(grantToken: string) {
  return await apiFetch('/auth/passkeys', {
    method: 'DELETE',
    body: JSON.stringify({ grant_token: grantToken }),
  });
}

// -------------------------------------------------------------
// Email Verification & OTP
// -------------------------------------------------------------

export async function sendEmailVerificationNotificationApi(email?: string) {
  return await apiFetch('/auth/email/verification-notification', {
    method: 'POST',
    body: JSON.stringify(email ? { email } : {}),
  });
}

export async function verifyEmailCodeApi(email: string, code: string) {
  return await apiFetch('/auth/email/verify-code', {
    method: 'POST',
    body: JSON.stringify({ email, code }),
  });
}

export async function checkEmailVerificationApi(email?: string) {
  return await apiFetch('/auth/email/check', {
    method: 'POST',
    body: JSON.stringify(email ? { email } : {}),
  });
}

// -------------------------------------------------------------
// Multi-Organization Switcher
// -------------------------------------------------------------

export interface UserOrganizationItem {
  id: number;
  uuid?: string | null;
  name: string;
  slug?: string | null;
  logo_url?: string | null;
  role_slug: string;
  role_name: string;
  is_active: boolean;
}

export async function getUserOrganizationsApi(): Promise<{
  organizations: UserOrganizationItem[];
  activeTenantId: number | null;
}> {
  const res = await apiFetch('/auth/organizations', { method: 'GET' });
  const list: UserOrganizationItem[] = Array.isArray(res?.data) ? res.data : [];
  return {
    organizations: list,
    activeTenantId: typeof res?.active_tenant_id === 'number' ? res.active_tenant_id : null,
  };
}

export async function switchOrganizationApi(tenantId: number) {
  await ensureCsrfCookie();
  const res = await apiFetch('/auth/switch-organization', {
    method: 'POST',
    body: JSON.stringify({ tenant_id: tenantId }),
  });

  const authToken = res?.access_token || res?.token || res?.data?.access_token || res?.data?.token;
  const refreshToken = res?.refresh_token || res?.data?.refresh_token;
  const user = res?.user || res?.data?.user;

  if (authToken) {
    setAuthToken(authToken);
  }
  if (refreshToken) {
    setRefreshToken(refreshToken);
  }
  if (user) {
    setAuthUser(user);
  }

  if (typeof window !== 'undefined' && user) {
    const orgName = user?.tenant_name || user?.company_name || '';
    const logoUrl = user?.tenant_logo_url || user?.logo_url || null;
    if (orgName) {
      localStorage.setItem('active_org', orgName);
      localStorage.setItem('cb_active_org_name', orgName);
    }
    if (logoUrl) {
      localStorage.setItem('cb_active_org_logo', logoUrl);
    } else {
      localStorage.removeItem('cb_active_org_logo');
    }
    window.dispatchEvent(new CustomEvent('cb_org_changed', { detail: { orgName, logoUrl, tenantId } }));
    window.dispatchEvent(new CustomEvent('cb_modules_changed'));
    window.dispatchEvent(new CustomEvent('cb_user_updated', { detail: user }));
  }

  return res;
}
