import { describe, expect, it } from 'vitest';
import {
  getPlatformBillingSubscriptionApi,
  initiatePlatformCheckoutApi,
} from '@/lib/api/billing';
import {
  apiFetch, bootstrapAuthSession, getAuthToken, getRefreshToken, setAuthToken, setAuthUser, setRefreshToken,
} from '@/lib/api/client';
import { closeShiftApi, getActiveShiftApi, openShiftApi, recordCashMovementApi } from '@/lib/api/shifts';
import { baseUrl, mockGateway } from './http';

describe('Tenant API requests', () => {
  it.each(['organization', 'super_admin'])('scopes subscription requests for %s', async (role) => {
    const requests = mockGateway();
    setAuthToken('test-session');
    setAuthUser({ role, tenant_id: 13 });
    localStorage.setItem('cb_target_tenant_id', '22');
    localStorage.setItem('active_org', 'Cafe');
    localStorage.setItem('cb_pos_lang', 'km');
    const response = { success: true, data: { subscription: null, module_access: [] } };
    requests.mockResolvedValueOnce(Response.json(response));

    await expect(getPlatformBillingSubscriptionApi()).resolves.toEqual(response);
    const [url, init] = requests.mock.calls[0];
    expect(url).toBe(baseUrl + '/billing/subscription');
    expect(init?.method ?? 'GET').toBe('GET');
    expect(init?.credentials).toBe('include');
    const headers = new Headers(init?.headers);
    expect(headers.get('Authorization')).toBe('Bearer test-session');
    expect(headers.get('X-App-Key')).toBe('test-client');
    expect(headers.get('X-Tenant-Id')).toBe('13');
    expect(headers.get('X-Tenant-Workspace')).toBe('Cafe');
    expect(headers.get('Accept-Language')).toBe('km');
    expect(headers.get('X-Target-Tenant-ID')).toBe(role === 'super_admin' ? '22' : null);
  });

  it('posts the checkout contract and preserves the payment returned by Laravel', async () => {
    const requests = mockGateway();
    const payload = {
      plan_id: 10, provider_account_id: 3, billing_cycle: 'annual' as const,
      module_id: 'pos-management', promo_code: 'WELCOME',
    };
    const result = {
      success: true,
      data: { tenant_subscription_id: 12, payment: { merchant_reference: 'order-12', expected_amount: '45.00' } },
    };
    requests.mockResolvedValueOnce(Response.json(result, { status: 201 }));

    await expect(initiatePlatformCheckoutApi(payload)).resolves.toEqual(result);
    expect(requests).toHaveBeenCalledExactlyOnceWith(baseUrl + '/billing/checkout', expect.objectContaining({
      method: 'POST',
      headers: expect.objectContaining({ 'X-XSRF-TOKEN': 'test-xsrf', 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    }));
  });

  it.each([403, 422, 429])('preserves HTTP %i and the server error without retrying checkout', async (status) => {
    const requests = mockGateway();
    const payload = { success: false, message: 'Checkout unavailable', request_id: 'test-request' };
    requests.mockResolvedValueOnce(Response.json(payload, { status }));
    await expect(initiatePlatformCheckoutApi({ plan_id: 10, provider_account_id: 3 }))
      .rejects.toMatchObject({ status, message: payload.message, payload });
    expect(requests).toHaveBeenCalledTimes(1);
  });

  it('renews CSRF once on 419 and stops if checkout is still rejected', async () => {
    const requests = mockGateway();
    const attemptedTokens: (string | null)[] = [];
    requests.mockImplementation(async (url, options) => {
      if (url === 'https://gateway.test/sanctum/csrf-cookie') {
        document.cookie = 'XSRF-TOKEN=renewed-xsrf; path=/';
        return new Response(null, { status: 204 });
      }
      if (url === baseUrl + '/auth/csrf-token') return Response.json({});
      attemptedTokens.push(new Headers(options?.headers).get('X-XSRF-TOKEN'));
      return Response.json({ message: 'Session mismatch' }, { status: 419 });
    });

    await expect(initiatePlatformCheckoutApi({ plan_id: 10, provider_account_id: 3 }))
      .rejects.toMatchObject({ status: 419, message: 'Session mismatch' });
    expect(attemptedTokens).toEqual(['test-xsrf', 'renewed-xsrf']);
    expect(requests).toHaveBeenCalledTimes(4);
  });

  it('renews an expired session and retries the original request with the new token', async () => {
    const requests = mockGateway();
    setAuthToken('old-session');
    setRefreshToken('old-refresh');
    requests.mockResolvedValueOnce(Response.json({}, { status: 401 }))
      .mockResolvedValueOnce(Response.json({ access_token: 'new-session', refresh_token: 'new-refresh' }))
      .mockResolvedValueOnce(Response.json({ success: true, data: { subscriptions: [] } }));

    await expect(getPlatformBillingSubscriptionApi()).resolves.toMatchObject({ success: true });
    expect(requests.mock.calls.map(([url]) => url)).toEqual([
      baseUrl + '/billing/subscription', baseUrl + '/auth/refresh', baseUrl + '/billing/subscription',
    ]);
    expect(new Headers(requests.mock.calls[2][1]?.headers).get('Authorization')).toBe('Bearer new-session');
    expect(getAuthToken()).toBe('new-session');
    expect(getRefreshToken()).toBe('new-refresh');
    // XSS protection: tokens must NEVER be stored in localStorage
    expect(localStorage.getItem('pos_token')).toBeNull();
    expect(localStorage.getItem('pos_refresh_token')).toBeNull();
    // CSRF protection: refresh request must send X-XSRF-TOKEN with credentials: 'include'
    expect(requests.mock.calls[1][1]?.credentials).toBe('include');
    expect(new Headers(requests.mock.calls[1][1]?.headers).get('X-XSRF-TOKEN')).toBe('test-xsrf');
  });

  it('bootstraps an in-memory access token on page reload using the HttpOnly refresh cookie without localStorage', async () => {
    const requests = mockGateway();
    setAuthUser({ id: 31, role: 'organization', tenant_id: 13 });
    expect(getAuthToken()).toBeNull();
    requests.mockResolvedValueOnce(
      Response.json({ access_token: 'cookie-restored-jwt', user: { id: 31, role: 'organization', tenant_id: 13 } })
    );

    await expect(bootstrapAuthSession()).resolves.toBe(true);
    expect(getAuthToken()).toBe('cookie-restored-jwt');
    expect(localStorage.getItem('pos_token')).toBeNull();
    expect(localStorage.getItem('pos_refresh_token')).toBeNull();
    expect(requests).toHaveBeenCalledExactlyOnceWith(
      baseUrl + '/auth/refresh',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: expect.objectContaining({ 'X-XSRF-TOKEN': 'test-xsrf' }),
      })
    );
  });
});

describe('Operations shift requests', () => {
  it('merges live cash totals into the active shift without losing the shift ID', async () => {
    const requests = mockGateway();
    const summary = { opening_float: 100, cash_in: 50, cash_out: 20, expected_cash: 130 };
    requests.mockResolvedValueOnce(Response.json({
      status: 'success', data: { shift: { id: 4, status: 'open' }, summary },
    }));
    const result = await getActiveShiftApi();
    expect(requests.mock.calls[0][0]).toBe(baseUrl + '/shifts/active');
    expect(result.data.shift).toEqual({ id: 4, status: 'open', ...summary });
  });

  it('sends opening cash, a withdrawal and a close to the correct register routes', async () => {
    const requests = mockGateway();
    requests.mockImplementation(async () => Response.json({ status: 'success' }));
    const opening = { opening_float: 100, outlet_id: 7 };
    const movement = { amount: 10.25, type: 'out' as const, reason: 'Supplies' };
    const closing = { counted_cash: 89.75, closing_note: 'Balanced' };
    await openShiftApi(opening);
    await recordCashMovementApi(4, movement);
    await closeShiftApi(4, closing);
    expect(requests.mock.calls.map(([url, init]) => [
      url, init?.method, JSON.parse(String(init?.body)),
    ])).toEqual([
      [baseUrl + '/shifts/open', 'POST', opening],
      [baseUrl + '/shifts/4/cash-movement', 'POST', movement],
      [baseUrl + '/shifts/4/close', 'POST', closing],
    ]);
  });

  it('deduplicates simultaneous identical GET requests to prevent rate-limit bursts', async () => {
    const requests = mockGateway();
    requests.mockImplementation(async () => Response.json({ status: 'success', unread_count: 3 }));

    const [a, b, c] = await Promise.all([
      apiFetch('/notifications/unread-count'),
      apiFetch('/notifications/unread-count'),
      apiFetch('/notifications/unread-count'),
    ]);

    expect(requests).toHaveBeenCalledTimes(1);
    expect(a.unread_count).toBe(3);
    expect(b.unread_count).toBe(3);
    expect(c.unread_count).toBe(3);
  });
});
