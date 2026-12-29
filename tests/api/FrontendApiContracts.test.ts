import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockApiFetch = vi.fn();

vi.mock('@/lib/api/client', () => ({
  apiFetch: (...args: any[]) => mockApiFetch(...args),
  getAuthUser: () => ({ id: 1, role: 'organization', tenant_id: 13 }),
  getAuthToken: () => 'test-token',
}));

import {
  getTenantBillingProvidersApi,
  getPlatformBillingSubscriptionApi,
  initiatePlatformCheckoutApi,
  getPlatformBillingPaymentsApi,
  getExpiringSubscriptionsApi,
  getPlatformPromoCodesApi,
  getPlatformPaymentProvidersApi,
  overridePlatformPaymentApi,
} from '@/lib/api/billing';
import {
  getSuperAdminTenantsApi,
  getSubscriptionPlansApi,
  getTenantSubscriptionPlansApi,
  createSubscriptionPlanApi,
  updateSubscriptionPlanApi,
  deleteSubscriptionPlanApi,
  assignTenantSubscriptionApi,
  getClientTiersApi,
  updateTenantModulesApi,
} from '@/lib/api/tenants';
import {
  getPlatformModulesApi,
  getSuperAdminModulesApi,
} from '@/lib/api/modules';

describe('Frontend -> Backend API Connection & Contract Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApiFetch.mockResolvedValue({ success: true, data: [] });
  });

  it('connects Tenant Billing & Checkout APIs with exact paths and ID-only checkout payload', async () => {
    await getTenantBillingProvidersApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/billing/providers');

    await getPlatformBillingSubscriptionApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/billing/subscription');

    await getPlatformBillingPaymentsApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/billing/payments');

    await initiatePlatformCheckoutApi({
      plan_id: 19,
      provider_account_id: 3,
      billing_cycle: 'annual',
      module_id: 'pos-management',
    });

    const checkoutCall = mockApiFetch.mock.calls.find((c) => c[0] === '/billing/checkout');
    expect(checkoutCall).toBeTruthy();
    expect(checkoutCall?.[1]?.method).toBe('POST');
    const parsedBody = JSON.parse(checkoutCall?.[1]?.body || '{}');
    expect(parsedBody).toEqual({
      plan_id: 19,
      provider_account_id: 3,
      billing_cycle: 'annual',
      module_id: 'pos-management',
    });
    expect(parsedBody).not.toHaveProperty('price');
    expect(parsedBody).not.toHaveProperty('total');
    expect(parsedBody).not.toHaveProperty('amount');
  });

  it('connects Subscription Plan catalog & Super Admin CRUD APIs', async () => {
    await getTenantSubscriptionPlansApi('family');
    expect(mockApiFetch).toHaveBeenCalledWith('/tenants/subscription-plans?plan_type=family');

    await getTenantSubscriptionPlansApi('module');
    expect(mockApiFetch).toHaveBeenCalledWith('/tenants/subscription-plans?plan_type=module');

    await getSubscriptionPlansApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/super-admin/subscription-plans');

    await createSubscriptionPlanApi({ name: 'Starter Family', plan_type: 'family', priceMonthly: 19 });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/super-admin/subscription-plans',
      expect.objectContaining({ method: 'POST' })
    );

    await updateSubscriptionPlanApi(19, { priceMonthly: 39 });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/super-admin/subscription-plans/19',
      expect.objectContaining({ method: 'PUT' })
    );

    await deleteSubscriptionPlanApi(19);
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/super-admin/subscription-plans/19',
      expect.objectContaining({ method: 'DELETE' })
    );
  });

  it('connects Super Admin Tenants, Tiers, Billing Operations, and Module APIs', async () => {
    await getSuperAdminTenantsApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/super-admin/tenants');

    await getClientTiersApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/super-admin/client-tiers');

    await assignTenantSubscriptionApi(13, {
      plan_name: 'family_business',
      billing_cycle: 'annual',
      price: 390,
      client_tier: 'business_runner',
      max_outlets: 5,
      max_registers: 15,
      max_users: 50,
      expires_at: '2027-12-29',
    });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/super-admin/tenants/13/subscription',
      expect.objectContaining({ method: 'PUT' })
    );

    await getPlatformModulesApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/platform-modules');

    await getSuperAdminModulesApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/super-admin/platform-modules?all=1');

    await updateTenantModulesApi(['pos-management'], 'Coffee');
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/tenants/modules',
      expect.objectContaining({ method: 'PUT' })
    );

    await getPlatformPaymentProvidersApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/super-admin/billing/providers');

    await overridePlatformPaymentApi('pay-uuid-1', { status: 'paid', reason: 'Verified slip' });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/super-admin/billing/payments/pay-uuid-1/override',
      expect.objectContaining({ method: 'POST' })
    );

    await getExpiringSubscriptionsApi(14);
    expect(mockApiFetch).toHaveBeenCalledWith(
      expect.stringContaining('/super-admin/subscriptions/expiring')
    );

    await getPlatformPromoCodesApi({});
    expect(mockApiFetch).toHaveBeenCalledWith('/super-admin/promo-codes');
  });
});
