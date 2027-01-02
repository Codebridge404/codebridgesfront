/**
 * Author: Antigravity Team
 * Date: 2026-11-17
 * Task: BD-0161 - Preserve HTTP status, error code, and structured payload on API errors
 */

import { clearOfflineNonQueueData } from '../offlineStore';

export function getApiUrl(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    const configured = process.env.NEXT_PUBLIC_API_URL;
    // Keep loopback hostnames same-site (localhost <-> 127.0.0.1) so Sanctum SameSite=Lax cookies are sent on POST
    if (typeof window !== 'undefined') {
      const pageHost = window.location.hostname;
      const isPageLoopback = pageHost === 'localhost' || pageHost === '127.0.0.1';
      if (isPageLoopback) {
        try {
          const parsed = new URL(configured);
          const isApiLoopback = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
          if (isApiLoopback && parsed.hostname !== pageHost) {
            parsed.hostname = pageHost;
            return parsed.toString().replace(/\/$/, '');
          }
        } catch {
          // Keep configured URL if not a full URL
        }
      }
    }
    return configured;
  }
  if (typeof window !== 'undefined') {
    return `http://${window.location.hostname}:8080/api/v1`;
  }
  return 'http://127.0.0.1:8080/api/v1';
}

// In-memory auth token storage (XSS-hardened: tokens are NEVER persisted in localStorage)
let inMemoryAccessToken: string | null = null;
let inMemoryRefreshToken: string | null = null;
let bootstrapPromise: Promise<boolean> | null = null;
const inFlightGetRequests = new Map<string, Promise<any>>();

function purgeLegacyLocalStorageTokens() {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem('pos_token');
      localStorage.removeItem('pos_refresh_token');
    } catch {}
  }
}

export function resetInMemoryAuthTokens() {
  inMemoryAccessToken = null;
  inMemoryRefreshToken = null;
  bootstrapPromise = null;
  inFlightGetRequests.clear();
}

/**
 * Restore an in-memory access token after a full browser reload (F5) using the HttpOnly refresh cookie.
 * Never reads or writes tokens in localStorage.
 */
export async function bootstrapAuthSession(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  purgeLegacyLocalStorageTokens();
  if (inMemoryAccessToken) return true;
  if (!getAuthUser()) return false;

  if (bootstrapPromise) return bootstrapPromise;

  bootstrapPromise = (async () => {
    try {
      const baseUrl = getApiUrl();
      const appKey = process.env.NEXT_PUBLIC_APP_KEY || 'client_web_admin_cb2026';

      const sendRefresh = async () => {
        const xsrf = getCookieValue('XSRF-TOKEN');
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-App-Key': appKey,
        };
        if (xsrf) {
          headers['X-XSRF-TOKEN'] = xsrf;
        }

        return fetch(`${baseUrl}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers,
          body: JSON.stringify(inMemoryRefreshToken ? { refresh_token: inMemoryRefreshToken } : {}),
        });
      };

      if (!getCookieValue('XSRF-TOKEN')) {
        await ensureCsrfCookie();
      }

      let res = await sendRefresh();
      if (res.status === 419) {
        await ensureCsrfCookie();
        res = await sendRefresh();
      }

      const data = await parseResponseData(res);
      const newAccessToken =
        data?.token ||
        data?.access_token ||
        data?.data?.token ||
        data?.data?.access_token;
      const newRefreshToken =
        data?.refresh_token ||
        data?.data?.refresh_token;
      const refreshedUser = data?.user || data?.data?.user;

      if (res.ok && newAccessToken) {
        setAuthToken(newAccessToken);
        if (newRefreshToken) {
          setRefreshToken(newRefreshToken);
        }
        if (refreshedUser) {
          setAuthUser(refreshedUser);
          if (typeof window !== 'undefined') {
            const orgName = refreshedUser?.tenant_name || refreshedUser?.company_name || '';
            const logoUrl = refreshedUser?.tenant_logo_url || refreshedUser?.logo_url || null;
            if (orgName) {
              localStorage.setItem('active_org', orgName);
              localStorage.setItem('cb_active_org_name', orgName);
            }
            if (logoUrl) {
              localStorage.setItem('cb_active_org_logo', logoUrl);
            } else {
              localStorage.removeItem('cb_active_org_logo');
            }
          }
        }
        return true;
      }

      if (res.status === 403 && SUSPENDED_ERROR_CODES.has(String(data?.code || ''))) {
        handleAccountOrWorkspaceSuspended(data?.message);
        return false;
      }

      if (res.status === 401 || res.status === 422) {
        removeAuthToken();
      }
      return false;
    } catch {
      return false;
    } finally {
      bootstrapPromise = null;
    }
  })();

  return bootstrapPromise;
}

export function getAuthToken(): string | null {
  return inMemoryAccessToken;
}

export function setAuthToken(token: string) {
  inMemoryAccessToken = token || null;
  purgeLegacyLocalStorageTokens();
}

export function getRefreshToken(): string | null {
  return inMemoryRefreshToken;
}

export function setRefreshToken(token: string) {
  inMemoryRefreshToken = token || null;
  purgeLegacyLocalStorageTokens();
}

export function removeAuthToken() {
  inMemoryAccessToken = null;
  inMemoryRefreshToken = null;
  if (typeof window !== 'undefined') {
    purgeLegacyLocalStorageTokens();
    localStorage.removeItem('pos_user');
    localStorage.removeItem('active_org');
    localStorage.removeItem('cb_active_org_name');
    localStorage.removeItem('cb_active_org_logo');
    localStorage.removeItem('cb_impersonation');
    localStorage.removeItem('active_tenant_id');
    localStorage.removeItem('cb_target_tenant_id');

    // Purge cached tenant module keys and offline scan queues so they never bleed into other accounts
    try {
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith('cb_enabled_modules_') || key.startsWith('inventory_offline_scan_queue')) {
          localStorage.removeItem(key);
        }
      });
    } catch {}

    window.dispatchEvent(new CustomEvent('cb_user_updated', { detail: { user: null } }));
    window.dispatchEvent(new CustomEvent('cb_org_changed', { detail: { orgName: '', logoUrl: null } }));
    window.dispatchEvent(new CustomEvent('cb_modules_changed', { detail: { orgName: '', updated: [] } }));
  }
}

export function clearAuthToken() {
  removeAuthToken();
}

export function setAuthUser(user: any) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('pos_user', JSON.stringify(user));
  }
}

export function getAuthUser(): any | null {
  if (typeof window !== 'undefined') {
    const userStr = localStorage.getItem('pos_user');
    return userStr ? JSON.parse(userStr) : null;
  }
  return null;
}

async function parseResponseData(response: Response): Promise<any> {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  } else {
    try {
      const text = await response.text();
      return text ? { message: text } : null;
    } catch {
      return null;
    }
  }
}

let isRefreshing = false;
let refreshSubscribers: Array<(token: string | null) => void> = [];

function subscribeTokenRefresh(cb: (token: string | null) => void) {
  refreshSubscribers.push(cb);
}

function onRefreshed(token: string | null) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

let isRedirectingToLogin = false;

const PUBLIC_ROUTES = ['/', '/launchpad', '/login', '/register', '/register-tenant', '/shop', '/access-blocked'];

const IP_WAF_BLOCK_CODES = new Set(['IP_RULE_BLOCKED', 'IP_AUTO_BANNED']);
let isRedirectingToBlocked = false;

function handleIpOrWafBlocked(data: any) {
  if (typeof window === 'undefined' || isRedirectingToBlocked) return;
  removeAuthToken();
  clearOfflineNonQueueData().catch(() => {});
  try {
    sessionStorage.setItem(
      'cb_access_blocked_info',
      JSON.stringify({
        code: data?.code || 'IP_RULE_BLOCKED',
        message: data?.message || 'Access Denied: Your IP address or network is blocked by platform security rules.',
        expires_at: data?.data?.expires_at || null,
      })
    );
  } catch {}
  if (window.location.pathname !== '/access-blocked') {
    isRedirectingToBlocked = true;
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- non-React API client hard redirect
    window.location.href = '/access-blocked';
  }
}

const SUSPENDED_ERROR_CODES = new Set([
  'TENANT_SUSPENDED',
  'WORKSPACE_SUSPENDED',
  'ACCOUNT_SUSPENDED',
  'ACCOUNT_DEACTIVATED',
  'ACCOUNT_INACTIVE',
]);

function handleAccountOrWorkspaceSuspended(message?: string) {
  if (isRedirectingToLogin) return;
  if (typeof window !== 'undefined') {
    removeAuthToken();
    try {
      sessionStorage.setItem(
        'cb_suspend_reason',
        message || 'Your organization or account has been suspended. Please contact your administrator.'
      );
    } catch {
      // ignore storage errors
    }

    const currentPath = window.location.pathname;
    if (currentPath !== '/login') {
      isRedirectingToLogin = true;
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- non-React API client hard redirect on suspension
      window.location.href = '/login?reason=suspended';
    }
  }
}

function handleSessionExpired() {
  if (isRedirectingToLogin) return;
  if (typeof window !== 'undefined') {
    const hadToken = !!getAuthToken() || !!getRefreshToken() || !!getAuthUser();
    removeAuthToken();
    if (!hadToken) return;

    const currentPath = window.location.pathname;
    const isPublic = PUBLIC_ROUTES.some((p) => p === currentPath || (p !== '/' && currentPath.startsWith(p)));
    if (!isPublic) {
      isRedirectingToLogin = true;
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- non-React API client hard redirect on session expiry
      window.location.href = `/login?redirect=${encodeURIComponent(currentPath)}`;
    }
  }
}

function getCookieValue(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

function getSanctumRootUrl(baseUrl: string): string {
  return baseUrl.replace(/\/api(?:\/v\d+)?\/?$/, '');
}

let csrfPromise: Promise<void> | null = null;
let inMemoryCsrfToken: string | null = null;

/**
 * Author: Antigravity Team
 * Date: 2026-12-07
 * Task: Fix 419 CSRF retry overwriting stale X-CSRF-TOKEN header and resetting inMemoryCsrfToken on force refresh
 */

function applyCsrfHeaders(headers: Record<string, string>, overwrite = false) {
  const xsrf = getCookieValue('XSRF-TOKEN');
  if (xsrf) {
    headers['X-XSRF-TOKEN'] = xsrf;
  } else if (overwrite) {
    delete headers['X-XSRF-TOKEN'];
  }

  if (inMemoryCsrfToken && (overwrite || !headers['X-CSRF-TOKEN'])) {
    headers['X-CSRF-TOKEN'] = inMemoryCsrfToken;
  } else if (overwrite && !inMemoryCsrfToken) {
    delete headers['X-CSRF-TOKEN'];
  }
}

export async function ensureCsrfCookie(force = false): Promise<void> {
  if (typeof window === 'undefined') return;
  if (!force && (getCookieValue('XSRF-TOKEN') || inMemoryCsrfToken)) return;
  if (csrfPromise) return csrfPromise;

  if (force) {
    inMemoryCsrfToken = null;
  }

  const baseUrl = getApiUrl();
  const rootUrl = getSanctumRootUrl(baseUrl);
  const appKey = process.env.NEXT_PUBLIC_APP_KEY || 'client_web_admin_cb2026';

  csrfPromise = (async () => {
    try {
      await fetch(`${rootUrl}/sanctum/csrf-cookie`, {
        method: 'GET',
        credentials: 'include',
        headers: { 'Accept': 'application/json' },
      });
    } catch {
      // Ignore network errors and fall back to /auth/csrf-token
    }

    // Cross-origin deployments (e.g. workers.dev -> servicefixit.me or localhost -> 127.0.0.1)
    // cannot read XSRF-TOKEN from document.cookie, so fetch the session-bound token via JSON.
    if (force || !getCookieValue('XSRF-TOKEN')) {
      try {
        const res = await fetch(`${baseUrl}/auth/csrf-token`, {
          method: 'GET',
          credentials: 'include',
          headers: {
            'Accept': 'application/json',
            'X-App-Key': appKey,
          },
        });
        if (res.ok) {
          const json = await res.json().catch(() => null);
          if (json?.csrf_token) {
            inMemoryCsrfToken = String(json.csrf_token);
          }
        }
      } catch {
        // Ignore if unreachable
      }
    }
  })().finally(() => {
    csrfPromise = null;
  });

  return csrfPromise;
}

function buildApiHeaders(options: RequestInit = {}): Record<string, string> {
  const token = getAuthToken();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const appKey = process.env.NEXT_PUBLIC_APP_KEY || 'client_web_admin_cb2026';
  const headers: Record<string, string> = {
    'Accept': 'application/json',
    'X-App-Key': appKey,
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const method = (options.method || 'GET').toUpperCase();
  if (typeof window !== 'undefined' && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    applyCsrfHeaders(headers);
  }

  if (typeof window !== 'undefined') {
    try {
      let deviceInstallId = localStorage.getItem('cb_device_install_id');
      if (!deviceInstallId || deviceInstallId.length < 16) {
        const bytes = new Uint8Array(16);
        crypto.getRandomValues(bytes);
        deviceInstallId = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
        localStorage.setItem('cb_device_install_id', deviceInstallId);
      }
      headers['X-Device-Id'] = deviceInstallId;
    } catch {
      // Fallback if localStorage or crypto is unavailable
    }

    const user = getAuthUser();
    const tenantId = user?.tenant_id || user?.tenant?.id || localStorage.getItem('active_tenant_id');
    if (tenantId) {
      headers['X-Tenant-Id'] = tenantId;
    }

    const targetTenantId = localStorage.getItem('cb_target_tenant_id');
    if (targetTenantId && String(user?.role || '').toLowerCase() === 'super_admin') {
      headers['X-Target-Tenant-ID'] = targetTenantId;
    }

    const activeOrg = localStorage.getItem('active_org');
    if (activeOrg && activeOrg !== 'No Organization Yet! Please Create') {
      headers['X-Tenant-Workspace'] = activeOrg;
    }

    try {
      const rawPrefs = localStorage.getItem('cb_user_preferences');
      const parsedPrefs = rawPrefs ? JSON.parse(rawPrefs) : null;
      const activeLang =
        parsedPrefs?.language === 'km' || parsedPrefs?.language === 'en'
          ? parsedPrefs.language
          : localStorage.getItem('cb_pos_lang') === 'km'
            ? 'km'
            : 'en';
      headers['Accept-Language'] = activeLang;
    } catch {
      headers['Accept-Language'] = 'en';
    }
  }

  return headers;
}

export async function apiFetchRaw(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const baseUrl = getApiUrl();
  const method = (options.method || 'GET').toUpperCase();
  if (typeof window !== 'undefined' && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    await ensureCsrfCookie();
  }
  const headers = buildApiHeaders(options);

  let response = await fetch(`${baseUrl}${endpoint}`, {
    credentials: 'include',
    ...options,
    headers,
  });

  if (response.status === 419 && typeof window !== 'undefined') {
    await ensureCsrfCookie(true);
    applyCsrfHeaders(headers, true);
    response = await fetch(`${baseUrl}${endpoint}`, {
      credentials: 'include',
      ...options,
      headers,
    });
  }

  return response;
}

function buildApiError(res: Response, data: any): Error {
  const errMsg =
    data?.message ||
    data?.error ||
    (data?.errors
      ? Object.values(data.errors).flat().join(', ')
      : `Request failed with status ${res.status}`);
  const apiError: any = new Error(errMsg);
  apiError.status = res.status;
  apiError.code = data?.code;
  apiError.payload = data;
  return apiError;
}

export async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<any> {
  const token = getAuthToken();
  const baseUrl = getApiUrl();
  const method = (options.method || 'GET').toUpperCase();

  // Deduplicate simultaneous identical GET requests (e.g., sidebar + header + page polling)
  // to prevent accidental burst traffic from tripping backend rate limits.
  if (method === 'GET' && !options.signal && typeof window !== 'undefined') {
    const dedupKey = `${baseUrl}${endpoint}|${token || ''}`;
    const existing = inFlightGetRequests.get(dedupKey);
    if (existing) {
      return existing;
    }

    const requestPromise = executeApiFetch(endpoint, options, token, baseUrl, method).finally(() => {
      inFlightGetRequests.delete(dedupKey);
    });
    inFlightGetRequests.set(dedupKey, requestPromise);
    return requestPromise;
  }

  return executeApiFetch(endpoint, options, token, baseUrl, method);
}

async function executeApiFetch(
  endpoint: string,
  options: RequestInit,
  token: string | null,
  baseUrl: string,
  method: string
): Promise<any> {
  const appKey = process.env.NEXT_PUBLIC_APP_KEY || 'client_web_admin_cb2026';
  if (typeof window !== 'undefined' && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    await ensureCsrfCookie();
  }
  const headers = buildApiHeaders(options);

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${endpoint}`, {
      credentials: 'include',
      ...options,
      headers,
    });
  } catch (netErr: any) {
    throw new Error(netErr?.message || 'Network request failed. Please ensure the backend server is reachable.');
  }

  const data = await parseResponseData(response);
  if (data?.csrf_token) {
    inMemoryCsrfToken = String(data.csrf_token);
  }

  // Handle 419 CSRF token mismatch by refreshing Sanctum CSRF cookie/token once and retrying
  if (response.status === 419 && typeof window !== 'undefined' && !(options as any)._csrfRetried) {
    await ensureCsrfCookie(true);
    applyCsrfHeaders(headers, true);
    const retryResponse = await fetch(`${baseUrl}${endpoint}`, {
      credentials: 'include',
      ...options,
      headers,
    });
    const retryData = await parseResponseData(retryResponse);
    if (retryData?.csrf_token) {
      inMemoryCsrfToken = String(retryData.csrf_token);
    }
    if (retryResponse.ok) {
      return retryData;
    }
    const retryErr: any = new Error(retryData?.message || retryData?.error || 'CSRF verification failed. Please refresh and try again.');
    retryErr.status = retryResponse.status;
    retryErr.code = retryData?.code;
    retryErr.payload = retryData;
    throw retryErr;
  }

  if (!response.ok) {
    if (
      response.status === 403 &&
      IP_WAF_BLOCK_CODES.has(String(data?.code || ''))
    ) {
      handleIpOrWafBlocked(data);
    }

    if (
      response.status === 503 &&
      data?.code === 'MAINTENANCE_MODE' &&
      typeof window !== 'undefined'
    ) {
      window.dispatchEvent(
        new CustomEvent('cb_maintenance_503', {
          detail: data.maintenance || { message: data.message },
        })
      );
    }

    // Immediately sign out across all pages if the organization or account is suspended/deactivated
    if (
      (response.status === 403 || response.status === 401) &&
      SUSPENDED_ERROR_CODES.has(String(data?.code || '')) &&
      typeof window !== 'undefined' &&
      !endpoint.startsWith('/auth/login') &&
      !endpoint.startsWith('/auth/register') &&
      !endpoint.startsWith('/auth/passkeys/login') &&
      !endpoint.startsWith('/auth/2fa/verify-login')
    ) {
      handleAccountOrWorkspaceSuspended(data?.message);
    }

    // Check if 401 Unauthorized can be silently resolved via Refresh Token
    if (
      response.status === 401 &&
      token &&
      typeof window !== 'undefined' &&
      !endpoint.startsWith('/auth/login') &&
      !endpoint.startsWith('/auth/register') &&
      !endpoint.startsWith('/auth/refresh')
    ) {
      const refreshToken = getRefreshToken();

      if (refreshToken || getAuthUser()) {
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            subscribeTokenRefresh(async (newToken) => {
              if (newToken) {
                try {
                  headers['Authorization'] = `Bearer ${newToken}`;
                  const retryRes = await fetch(`${baseUrl}${endpoint}`, { credentials: 'include', ...options, headers });
                  const retryData = await parseResponseData(retryRes);
                  if (!retryRes.ok) {
                    reject(buildApiError(retryRes, retryData));
                  } else {
                    resolve(retryData);
                  }
                } catch (retryErr) {
                  reject(retryErr);
                }
              } else {
                reject(new Error('Session expired. Please log in again.'));
              }
            });
          });
        }

        isRefreshing = true;
        try {
          const xsrf = getCookieValue('XSRF-TOKEN');
          const refreshHeaders: Record<string, string> = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'X-App-Key': appKey,
          };
          if (xsrf) {
            refreshHeaders['X-XSRF-TOKEN'] = xsrf;
          }
          const refreshRes = await fetch(`${baseUrl}/auth/refresh`, {
            method: 'POST',
            credentials: 'include',
            headers: refreshHeaders,
            body: JSON.stringify(refreshToken ? { refresh_token: refreshToken } : {}),
          });

          const refreshData = await parseResponseData(refreshRes);
          const newAuthToken =
            refreshData?.token ||
            refreshData?.access_token ||
            refreshData?.data?.token ||
            refreshData?.data?.access_token;
          const newRefreshToken =
            refreshData?.refresh_token ||
            refreshData?.data?.refresh_token;

          if (refreshRes.ok && newAuthToken) {
            setAuthToken(newAuthToken);
            if (newRefreshToken) {
              setRefreshToken(newRefreshToken);
            }
            onRefreshed(newAuthToken);
            isRefreshing = false;

            // Transparently retry original request with the fresh token (outside refresh catch so 4xx/5xx does NOT log out)
            headers['Authorization'] = `Bearer ${newAuthToken}`;
            const retryRes = await fetch(`${baseUrl}${endpoint}`, { credentials: 'include', ...options, headers });
            const retryData = await parseResponseData(retryRes);
            if (!retryRes.ok) {
              throw buildApiError(retryRes, retryData);
            }
            return retryData;
          } else {
            onRefreshed(null);
            handleSessionExpired();
          }
        } catch (refreshOrRetryErr: any) {
          if (refreshOrRetryErr?.status && refreshOrRetryErr.status !== 401) {
            throw refreshOrRetryErr;
          }
          if (isRefreshing) {
            onRefreshed(null);
            handleSessionExpired();
          } else {
            throw refreshOrRetryErr;
          }
        } finally {
          isRefreshing = false;
        }
      } else {
        handleSessionExpired();
      }
    }

    const errMsg = data?.message || data?.error || (data?.errors ? Object.values(data.errors).flat().join(', ') : `Request failed with status ${response.status}`);
    const apiError: any = new Error(errMsg);
    apiError.status = response.status;
    apiError.code = data?.code;
    apiError.payload = data;
    throw apiError;
  }

  return data;
}
