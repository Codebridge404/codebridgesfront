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
  cancelPlatformSubscriptionApi,
  resumePlatformSubscriptionApi,
  getTenantRefundRequestsApi,
  requestPlatformRefundApi,
  getSuperAdminRefundRequestsApi,
  reviewSuperAdminRefundRequestApi,
  getSuperAdminCancellationsApi,
  superAdminCancelSubscriptionApi,
  superAdminResumeSubscriptionApi,
  superAdminRestoreDefaultPlanApi,
  getBillingSummaryApi,
  getBillingHistoryApi,
  getSubscriptionRefundPreviewApi,
  withdrawRefundRequestApi,
  getPlatformBillingPaymentsApi,
  getExpiringSubscriptionsApi,
  getPlatformPromoCodesApi,
  getPlatformPaymentProvidersApi,
  overridePlatformPaymentApi,
  getBillingAddonsApi,
  getActiveBillingAddonsApi,
  previewBillingAddonsApi,
  checkoutBillingAddonsApi,
  cancelBillingAddonApi,
  getBillingUsageApi,
  getSuperAdminAddonsApi,
  createSuperAdminAddonApi,
  updateSuperAdminAddonApi,
  toggleSuperAdminAddonStatusApi,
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
import {
  getCatalogIndustriesApi,
  getCatalogCategoryTemplatesApi,
  getCatalogProductTemplatesApi,
  enableCatalogTemplateApi,
  bulkEnableCatalogTemplatesApi,
  updateProductStatusApi,
  updateCategoryStatusApi,
  createAdminCategoryTemplateApi,
  updateAdminProductTemplateApi,
} from '@/lib/api/catalog';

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

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      data: {
        tenant_subscription_id: 202,
        change_type: 'upgrade',
        proration_credit: 190,
        scheduled_starts_at: null,
        payment: {
          id: 901,
          uuid: 'pay-901',
          merchant_reference: 'CB-SUB-UPG-200',
          expected_amount: '200.00',
          expected_currency: 'USD',
          status: 'pending',
        },
      },
    });

    const checkoutRes = await initiatePlatformCheckoutApi({
      plan_id: 19,
      provider_account_id: 3,
      billing_cycle: 'annual',
      module_id: 'pos-management',
    });

    expect(checkoutRes.data.change_type).toBe('upgrade');
    expect(checkoutRes.data.proration_credit).toBe(190);
    expect(checkoutRes.data.scheduled_starts_at).toBeNull();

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

    await cancelPlatformSubscriptionApi('sub-uuid-99', {
      reason: 'too_expensive',
      feedback: 'Reducing spend',
      confirm: true,
    });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/billing/subscriptions/sub-uuid-99/cancel',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          reason: 'too_expensive',
          feedback: 'Reducing spend',
          confirm: true,
        }),
      })
    );

    await resumePlatformSubscriptionApi('sub-uuid-99');
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/billing/subscriptions/sub-uuid-99/resume',
      expect.objectContaining({ method: 'POST' })
    );

    await getTenantRefundRequestsApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/billing/refund-requests');

    await requestPlatformRefundApi('pay-uuid-99', {
      refund_type: 'partial',
      requested_amount: 50,
      reason: 'technical_issues',
    });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/billing/payments/pay-uuid-99/refund-request',
      expect.objectContaining({ method: 'POST' })
    );

    await getSuperAdminRefundRequestsApi('pending');
    expect(mockApiFetch).toHaveBeenCalledWith('/super-admin/billing/refund-requests?status=pending');

    await reviewSuperAdminRefundRequestApi('ref-uuid-1', {
      approve: true,
      approved_amount: 50,
      provider_reference: 'BAKONG-50',
      revoke_access: false,
    });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/super-admin/billing/refund-requests/ref-uuid-1/review',
      expect.objectContaining({ method: 'POST' })
    );

    await getSuperAdminCancellationsApi('scheduled');
    expect(mockApiFetch).toHaveBeenCalledWith('/super-admin/billing/cancellations?filter=scheduled');

    await superAdminCancelSubscriptionApi('sub-uuid-1', {
      mode: 'immediate',
      reason: 'admin_cancellation',
      confirm: true,
    });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/super-admin/billing/subscriptions/sub-uuid-1/cancel',
      expect.objectContaining({ method: 'POST' })
    );

    await superAdminResumeSubscriptionApi('sub-uuid-1');
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/super-admin/billing/subscriptions/sub-uuid-1/resume',
      expect.objectContaining({ method: 'POST' })
    );

    await superAdminRestoreDefaultPlanApi(14, 'Restore free tier');
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/super-admin/billing/tenants/14/restore-default-plan',
      expect.objectContaining({ method: 'POST' })
    );

    await getBillingSummaryApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/billing/summary');

    await getBillingHistoryApi({ q: 'CB-SUB', payment_status: 'paid' });
    expect(mockApiFetch).toHaveBeenCalledWith('/billing/history?q=CB-SUB&payment_status=paid');

    await getSubscriptionRefundPreviewApi('sub-uuid-1');
    expect(mockApiFetch).toHaveBeenCalledWith('/billing/subscriptions/sub-uuid-1/refund-preview');

    await withdrawRefundRequestApi('ref-uuid-1');
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/billing/refunds/ref-uuid-1/withdraw',
      expect.objectContaining({ method: 'POST' })
    );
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

  it('connects Organization & Super Admin Subscription Add-on and Usage APIs', async () => {
    await getBillingAddonsApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/billing/addons');

    await getActiveBillingAddonsApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/billing/addons/active');

    await getBillingUsageApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/billing/usage');

    await previewBillingAddonsApi([{ addon_id: 1, quantity: 2 }]);
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/billing/addons/preview',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ items: [{ addon_id: 1, quantity: 2 }] }),
      })
    );

    await checkoutBillingAddonsApi({
      provider_account_id: 3,
      items: [{ addon_id: 1, quantity: 2 }],
    });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/billing/addons/checkout',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          provider_account_id: 3,
          items: [{ addon_id: 1, quantity: 2 }],
        }),
      })
    );

    await cancelBillingAddonApi('addon-sub-uuid-1');
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/billing/addons/addon-sub-uuid-1/cancel',
      expect.objectContaining({ method: 'POST' })
    );

    await getSuperAdminAddonsApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/super-admin/billing/addons');

    await createSuperAdminAddonApi({
      name: 'Extra Store Outlet',
      code: 'addon_outlet',
      resource_type: 'outlet',
      units_per_quantity: 1,
      monthly_price: 5,
      annual_price: 50,
      currency: 'USD',
    });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/super-admin/billing/addons',
      expect.objectContaining({ method: 'POST' })
    );

    await updateSuperAdminAddonApi('addon-uuid-1', {
      name: 'Extra Store Outlet',
      code: 'addon_outlet',
      resource_type: 'outlet',
      monthly_price: 6,
      annual_price: 60,
    });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/super-admin/billing/addons/addon-uuid-1',
      expect.objectContaining({ method: 'PUT' })
    );

    await toggleSuperAdminAddonStatusApi('addon-uuid-1', false);
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/super-admin/billing/addons/addon-uuid-1/status',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ is_active: false }),
      })
    );
  });

  it('connects Industry-Based Catalog Templates & Status Toggle APIs', async () => {
    await getCatalogIndustriesApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/catalog/industries');

    await getCatalogCategoryTemplatesApi({ industry_code: 'restaurant_cafe_bar' });
    expect(mockApiFetch).toHaveBeenCalledWith('/catalog/templates/categories?industry_code=restaurant_cafe_bar');

    await getCatalogProductTemplatesApi({ industry_code: 'restaurant_cafe_bar', q: 'Latte' });
    expect(mockApiFetch).toHaveBeenCalledWith('/catalog/templates/products?industry_code=restaurant_cafe_bar&q=Latte');

    await enableCatalogTemplateApi({ product_template_id: 101, selling_price: 2.5, stock: 100 });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/catalog/templates/enable',
      expect.objectContaining({ method: 'POST' })
    );

    await bulkEnableCatalogTemplatesApi([{ product_template_id: 101, selling_price: 2.5 }]);
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/catalog/templates/bulk-enable',
      expect.objectContaining({ method: 'POST' })
    );

    await updateProductStatusApi(101, false);
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/products/101/status',
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ is_active: false }) })
    );

    await updateCategoryStatusApi(10, false);
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/categories/10/status',
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ is_active: false }) })
    );

    await createAdminCategoryTemplateApi({ industry_type_id: 2, name: 'Drinks' });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/catalog/admin/categories',
      expect.objectContaining({ method: 'POST' })
    );

    const sampleUuid = '550e8400-e29b-41d4-a716-446655440000';
    await updateAdminProductTemplateApi(sampleUuid, { is_active: false });
    expect(mockApiFetch).toHaveBeenCalledWith(
      `/catalog/admin/products/${sampleUuid}`,
      expect.objectContaining({ method: 'PUT' })
    );
  });
});
