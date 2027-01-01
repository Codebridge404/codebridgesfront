/**
 * Author: Antigravity Team
 * Date: 2026-12-27
 * Task: End-to-End Platform Subscription Checkout & Billing Flow
 *
 * Platform Billing, Super Admin Omni-Search, Renewal Radar, Promo Codes,
 * and Delivery Log & Replay API client.
 */

import { apiFetch } from './client';

export interface PlatformSubscriptionRecord {
  id: number;
  uuid: string;
  tenant_id: number;
  plan_id: number | null;
  promo_code_id?: number | null;
  plan_name: string | null;
  plan_type?: 'module' | 'family' | null;
  status: string;
  agreed_price: string | number;
  discount_amount?: string | number;
  currency: string;
  billing_cycle: string;
  starts_at: string | null;
  expires_at: string | null;
  grace_period_ends_at?: string | null;
  suspended_at?: string | null;
  cancel_at_period_end?: boolean;
  cancel_requested_at?: string | null;
  cancellation_reason?: string | null;
  cancelled_at?: string | null;
  available_actions?: {
    can_cancel: boolean;
    can_resume: boolean;
    can_resubscribe: boolean;
  };
  module_ids?: string[];
}

export interface ModuleAccessItem {
  module_id: string;
  name: string;
  category: string;
  unlocked: boolean;
  access_source: 'module' | 'family' | 'legacy' | 'locked';
  covered_by_family: boolean;
  status: string;
  expires_at: string | null;
  grace_period_ends_at: string | null;
}

export interface PlatformPaymentLineItem {
  id: number;
  subscription_payment_id: number;
  tenant_subscription_addon_id?: number | null;
  item_type: 'addon' | 'plan' | string;
  description: string;
  quantity: number;
  unit_price: string | number;
  total_amount: string | number;
  currency: string;
}

export interface PlatformPaymentRecord {
  id: number;
  uuid: string;
  tenant_subscription_id: number;
  provider_account_id: number;
  merchant_reference: string;
  tran_id?: string | null;
  expected_amount: string | number;
  expected_currency: string;
  paid_amount?: string | number | null;
  paid_currency?: string | null;
  status: string;
  paid_at?: string | null;
  verified_at?: string | null;
  applied_at?: string | null;
  expires_at?: string | null;
  created_at?: string | null;
  items?: PlatformPaymentLineItem[];
  tenant_subscription?: {
    id: number;
    plan_name: string | null;
    billing_cycle?: string | null;
  } | null;
  provider_account?: {
    id: number;
    name: string;
    provider: string;
  } | null;
}

export interface PlatformPaymentProvider {
  id: number;
  uuid: string;
  name: string;
  provider: string;
  merchant_id: string;
  environment: 'sandbox' | 'production';
  api_base_url: string;
  is_active: boolean;
}

export interface OmniSearchResponse {
  success: boolean;
  data: {
    tenants: Array<{ id: string; numeric_id: number; name: string; slug: string; status: string; client_tier: string }>;
    users: Array<{ id: string; numeric_id: number; name: string; email: string; tenant_id: number | null; is_active: boolean }>;
    outlets: Array<{ id: string; numeric_id: number; name: string; code: string; tenant_name: string | null; is_active: boolean }>;
    invoices: Array<{ id: string; numeric_id: number; invoice_number: string; amount: number; status: string; tenant_id: number | null; source?: string }>;
    api_clients: Array<{ id: string; numeric_id: number; name: string; client_type: string; is_active: boolean }>;
  };
  meta: {
    query: string;
    limit_per_type: number;
  };
}

export interface ExpiringSubscriptionItem {
  subscription_id: string;
  numeric_subscription_id: number;
  tenant_id: string;
  numeric_tenant_id: number;
  tenant_name: string;
  plan: string;
  status: string;
  expires_at: string;
  days_remaining: number;
  payment_status: string;
  grace_period_ends_at: string | null;
  last_reminder_sent_at: string | null;
  last_reminder_type: string | null;
}

export interface PlatformPromoCodeItem {
  id: number;
  uuid: string;
  code: string;
  name: string;
  description: string | null;
  discount_type: 'percentage' | 'fixed';
  discount_value: string | number;
  currency: string;
  eligible_plan_ids: number[] | null;
  starts_at: string | null;
  expires_at: string | null;
  max_total_uses: number | null;
  max_uses_per_tenant: number;
  times_used: number;
  applies_to_renewals: boolean;
  is_active: boolean;
}

export interface PlatformDeliveryLogItem {
  id: number | string;
  uuid?: string;
  source_service?: string;
  tenant_id: number | null;
  direction: 'inbound' | 'outbound';
  provider: string;
  event_type: string;
  status: string;
  attempts: number;
  latency_ms?: number | null;
  http_status?: number | null;
  destination_masked?: string | null;
  sanitized_payload?: Record<string, any> | null;
  last_error?: string | null;
  idempotency_key?: string | null;
  request_id?: string | null;
  trace_id?: string | null;
  replayed_at?: string | null;
  created_at?: string | null;
}

// ---------------------------------------------------------------------------
// 1. Tenant Platform Billing & Checkout
// ---------------------------------------------------------------------------

export interface TenantBillingUsage {
  outlets_used: number;
  max_outlets: number;
  staff_used: number;
  max_staff: number;
  max_registers: number;
  enabled_modules_count: number;
}

export interface TenantPaymentProviderOption {
  id: number;
  uuid: string;
  name: string;
  provider: string;
  environment: 'sandbox' | 'production' | string;
}

export async function getTenantBillingProvidersApi(): Promise<{
  success: boolean;
  data: TenantPaymentProviderOption[];
}> {
  return await apiFetch('/billing/providers');
}

export async function getTenantModuleEntitlementsApi(): Promise<{
  success: boolean;
  data: {
    module_access: ModuleAccessItem[];
  };
}> {
  return await apiFetch('/billing/entitlements');
}

export async function getPlatformBillingSubscriptionApi(): Promise<{
  success: boolean;
  data: {
    subscription: PlatformSubscriptionRecord | null;
    subscriptions?: PlatformSubscriptionRecord[];
    module_access?: ModuleAccessItem[];
    payments: PlatformPaymentRecord[];
    billing_events: Array<Record<string, any>>;
    usage?: TenantBillingUsage;
  };
}> {
  return await apiFetch('/billing/subscription');
}

export async function initiatePlatformCheckoutApi(payload: {
  plan_id: number;
  provider_account_id: number;
  promo_code?: string;
  billing_cycle?: 'monthly' | 'annual';
  module_id?: string;
  schedule_after_existing?: boolean;
}): Promise<{
  success: boolean;
  message?: string;
  data: {
    tenant_subscription_id: number;
    payment: PlatformPaymentRecord;
    change_type?: 'new' | 'renewal' | 'upgrade' | 'downgrade' | 'switch' | null;
    proration_credit?: number;
    scheduled_starts_at?: string | null;
  };
}> {
  return await apiFetch('/billing/checkout', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getPlatformBillingPaymentsApi(): Promise<{
  success: boolean;
  data: PlatformPaymentRecord[];
}> {
  return await apiFetch('/billing/payments');
}

export type CancellationReasonCode =
  | 'too_expensive'
  | 'purchased_wrong_plan'
  | 'duplicate_payment'
  | 'missing_features'
  | 'technical_issues'
  | 'switching_platform'
  | 'no_longer_needed'
  | 'business_closed'
  | 'other';

export async function cancelPlatformSubscriptionApi(
  subscriptionUuid: string,
  payload: {
    reason: CancellationReasonCode;
    feedback?: string;
    confirm: boolean;
    request_refund?: boolean;
  }
): Promise<{
  success: boolean;
  message?: string;
  data: PlatformSubscriptionRecord & {
    refund_request?: {
      uuid: string;
      refund_reference?: string | null;
      status: string;
      refund_type: string;
      original_amount: number;
      requested_amount: number;
      currency: string;
    } | null;
  };
}> {
  return await apiFetch(`/billing/subscriptions/${encodeURIComponent(subscriptionUuid)}/cancel`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function resumePlatformSubscriptionApi(
  subscriptionUuid: string
): Promise<{
  success: boolean;
  message?: string;
  data: PlatformSubscriptionRecord;
}> {
  return await apiFetch(`/billing/subscriptions/${encodeURIComponent(subscriptionUuid)}/resume`, {
    method: 'POST',
  });
}

export type RefundReasonCode =
  | 'accidental_purchase'
  | 'duplicate_charge'
  | 'missing_features'
  | 'technical_issues'
  | 'not_as_expected'
  | 'other';

export interface SubscriptionRefundRequestRecord {
  id: number;
  uuid: string;
  refund_reference?: string | null;
  tenant_id: number;
  tenant_name?: string | null;
  tenant_code?: string | null;
  tenant_subscription_id: number;
  subscription_payment_id: number;
  payment_uuid?: string | null;
  merchant_reference?: string | null;
  payment_paid_amount?: string | number | null;
  plan_name?: string | null;
  subscription_status?: string | null;
  requester_name?: string | null;
  requester_email?: string | null;
  refund_type: 'full' | 'partial' | 'prorated';
  original_amount?: string | number;
  requested_amount: string | number;
  approved_amount?: string | number | null;
  refunded_amount?: string | number;
  currency: string;
  reason: string;
  details?: string | null;
  status: 'pending' | 'approved' | 'processing' | 'reconciling' | 'completed' | 'rejected' | 'failed' | 'cancelled';
  provider_reference?: string | null;
  admin_notes?: string | null;
  rejection_reason?: string | null;
  reviewed_at?: string | null;
  processed_at?: string | null;
  completed_at?: string | null;
  created_at?: string | null;
}

export interface BillingCurrencySummary {
  currency: string;
  total_paid: number;
  total_refunded: number;
  refund_pending: number;
  net_paid: number;
}

export interface BillingHistoryItem {
  id: number;
  uuid: string;
  merchant_reference: string;
  tran_id?: string | null;
  expected_amount: string | number;
  paid_amount?: string | number | null;
  expected_currency: string;
  paid_currency?: string | null;
  payment_status: string;
  paid_at?: string | null;
  verified_at?: string | null;
  created_at?: string | null;
  subscription_id: number;
  subscription_uuid?: string | null;
  plan_name?: string | null;
  plan_type?: string | null;
  billing_cycle?: string | null;
  subscription_status?: string | null;
  discount_amount?: string | number | null;
  service_starts_at?: string | null;
  service_ends_at?: string | null;
  provider_name?: string | null;
  provider_code?: string | null;
  refund_status?: string | null;
  refund_reference?: string | null;
  refunded_amount: number;
  remaining_refundable_amount: number;
}

export interface SubscriptionRefundPreview {
  eligible: boolean;
  policy: 'full' | 'prorated' | 'none';
  payment_uuid?: string | null;
  merchant_reference?: string | null;
  original_amount: number;
  remaining_refundable_amount: number;
  estimated_refund_amount: number;
  currency: string;
  service_starts_at?: string | null;
  service_ends_at?: string | null;
  reason_if_ineligible?: string | null;
}

export async function getBillingSummaryApi(): Promise<{
  success: boolean;
  data: {
    currencies: BillingCurrencySummary[];
    primary: BillingCurrencySummary;
  };
}> {
  return await apiFetch('/billing/summary');
}

export async function getBillingHistoryApi(params?: {
  q?: string;
  payment_status?: string;
  refund_status?: string;
  from?: string;
  to?: string;
  page?: number;
  per_page?: number;
}): Promise<{
  success: boolean;
  data: BillingHistoryItem[];
  pagination?: { current_page: number; last_page: number; per_page: number; total: number };
}> {
  const sp = new URLSearchParams();
  if (params?.q) sp.set('q', params.q);
  if (params?.payment_status && params.payment_status !== 'all') sp.set('payment_status', params.payment_status);
  if (params?.refund_status && params.refund_status !== 'all') sp.set('refund_status', params.refund_status);
  if (params?.from) sp.set('from', params.from);
  if (params?.to) sp.set('to', params.to);
  if (params?.page) sp.set('page', String(params.page));
  if (params?.per_page) sp.set('per_page', String(params.per_page));
  const qs = sp.toString() ? `?${sp.toString()}` : '';
  return await apiFetch(`/billing/history${qs}`);
}

export async function getSubscriptionRefundPreviewApi(subscriptionUuid: string): Promise<{
  success: boolean;
  data: SubscriptionRefundPreview;
}> {
  return await apiFetch(`/billing/subscriptions/${encodeURIComponent(subscriptionUuid)}/refund-preview`);
}

export async function withdrawRefundRequestApi(refundUuid: string): Promise<{
  success: boolean;
  message?: string;
  data: SubscriptionRefundRequestRecord;
}> {
  return await apiFetch(`/billing/refunds/${encodeURIComponent(refundUuid)}/withdraw`, {
    method: 'POST',
  });
}

export async function getTenantRefundRequestsApi(): Promise<{
  success: boolean;
  data: SubscriptionRefundRequestRecord[];
}> {
  return await apiFetch('/billing/refund-requests');
}

export async function requestPlatformRefundApi(
  paymentUuid: string,
  payload: {
    refund_type?: 'full' | 'partial';
    requested_amount?: number;
    reason: RefundReasonCode;
    details?: string;
  }
): Promise<{
  success: boolean;
  message?: string;
  data: SubscriptionRefundRequestRecord;
}> {
  return await apiFetch(`/billing/payments/${encodeURIComponent(paymentUuid)}/refund-request`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getSuperAdminRefundRequestsApi(
  status?: 'pending' | 'approved' | 'rejected'
): Promise<{
  success: boolean;
  data: SubscriptionRefundRequestRecord[];
}> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return await apiFetch(`/super-admin/billing/refund-requests${qs}`);
}

export async function reviewSuperAdminRefundRequestApi(
  requestUuid: string,
  payload: {
    approve: boolean;
    approved_amount?: number;
    provider_reference?: string;
    admin_notes?: string;
    revoke_access?: boolean;
  }
): Promise<{
  success: boolean;
  message?: string;
  data: SubscriptionRefundRequestRecord;
}> {
  return await apiFetch(`/super-admin/billing/refund-requests/${encodeURIComponent(requestUuid)}/review`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export interface SuperAdminCancellationItem {
  id: number;
  uuid: string;
  tenant_id: number;
  tenant_name: string;
  tenant_code?: string | null;
  client_tier: string;
  workspace_status: string;
  plan_id: number | null;
  plan_name: string | null;
  plan_type?: 'module' | 'family' | null;
  status: string;
  billing_cycle: string;
  agreed_price: string | number;
  currency: string;
  starts_at?: string | null;
  expires_at?: string | null;
  cancelled_at?: string | null;
  cancel_at_period_end: boolean;
  cancel_requested_at?: string | null;
  cancellation_reason?: string | null;
  cancellation_feedback?: string | null;
  outlets_used: number;
  max_outlets: number;
  users_used: number;
  max_users: number;
  max_registers: number;
  licensed_modules: string[];
  licensed_modules_count: number;
}

export async function getSuperAdminCancellationsApi(
  filter?: 'all' | 'scheduled' | 'active' | 'cancelled'
): Promise<{
  success: boolean;
  data: SuperAdminCancellationItem[];
}> {
  const qs = filter && filter !== 'all' ? `?filter=${encodeURIComponent(filter)}` : '';
  return await apiFetch(`/super-admin/billing/cancellations${qs}`);
}

export async function superAdminCancelSubscriptionApi(
  subscriptionUuid: string,
  payload: {
    mode: 'period_end' | 'immediate';
    reason: string;
    feedback?: string;
    confirm: boolean;
  }
): Promise<{
  success: boolean;
  message?: string;
  data: {
    subscription: PlatformSubscriptionRecord;
    quotas?: { max_outlets: number; max_users: number; max_registers: number };
    enabled_modules?: string[];
  };
}> {
  return await apiFetch(`/super-admin/billing/subscriptions/${encodeURIComponent(subscriptionUuid)}/cancel`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function superAdminResumeSubscriptionApi(
  subscriptionUuid: string
): Promise<{
  success: boolean;
  message?: string;
  data: PlatformSubscriptionRecord;
}> {
  return await apiFetch(`/super-admin/billing/subscriptions/${encodeURIComponent(subscriptionUuid)}/resume`, {
    method: 'POST',
  });
}

export async function superAdminRestoreDefaultPlanApi(
  tenantId: number,
  reason?: string
): Promise<{
  success: boolean;
  message?: string;
  data: {
    quotas: { max_outlets: number; max_users: number; max_registers: number };
    enabled_modules: string[];
  };
}> {
  return await apiFetch(`/super-admin/billing/tenants/${tenantId}/restore-default-plan`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

// ---------------------------------------------------------------------------
// 5. Subscription Add-ons (Outlets, Staff, POS Registers)
// ---------------------------------------------------------------------------

export interface SubscriptionAddonRecord {
  id: number;
  uuid: string;
  name: string;
  code: string;
  resource_type: 'outlet' | 'staff' | 'register';
  units_per_quantity: number;
  monthly_price: string | number;
  annual_price: string | number;
  currency: string;
  is_active: boolean;
}

export interface TenantSubscriptionAddonRecord {
  id: number;
  uuid: string;
  tenant_id: number;
  tenant_subscription_id: number;
  subscription_addon_id: number;
  quantity: number;
  unit_price: string | number;
  total_amount: string | number;
  currency: string;
  billing_cycle: string;
  status: 'pending' | 'active' | 'cancelled' | 'expired';
  auto_renew: boolean;
  cancel_at_period_end: boolean;
  starts_at?: string | null;
  expires_at?: string | null;
  addon?: SubscriptionAddonRecord;
}

export interface AddonPreviewResponse {
  subscription_id: number;
  subscription_uuid: string;
  plan_name: string | null;
  billing_cycle: 'monthly' | 'annual';
  currency: string;
  proration_ratio: number;
  expires_at: string;
  items: Array<{
    addon_id: number;
    addon_uuid: string;
    code: string;
    name: string;
    resource_type: 'outlet' | 'staff' | 'register';
    quantity: number;
    total_units: number;
    unit_price: number;
    full_cycle_subtotal: number;
    prorated_subtotal: number;
    currency: string;
  }>;
  full_cycle_addons_total: number;
  amount_due_now: number;
  current_plan_price: number;
  next_renewal_total: number;
}

export interface BillingUsageBreakdown {
  outlets_used: number;
  base_outlets: number;
  addon_outlets: number;
  max_outlets: number;
  staff_used: number;
  base_staff: number;
  addon_staff: number;
  max_staff: number;
  registers_used: number;
  base_registers: number;
  addon_registers: number;
  max_registers: number;
  enabled_modules_count: number;
}

export async function getBillingAddonsApi(): Promise<{
  success: boolean;
  data: SubscriptionAddonRecord[];
}> {
  return await apiFetch('/billing/addons');
}

export async function getActiveBillingAddonsApi(): Promise<{
  success: boolean;
  data: TenantSubscriptionAddonRecord[];
}> {
  return await apiFetch('/billing/addons/active');
}

export async function previewBillingAddonsApi(
  items: Array<{ addon_id: number; quantity: number }>
): Promise<{
  success: boolean;
  data: AddonPreviewResponse;
}> {
  return await apiFetch('/billing/addons/preview', {
    method: 'POST',
    body: JSON.stringify({ items }),
  });
}

export async function checkoutBillingAddonsApi(payload: {
  provider_account_id: number;
  items: Array<{ addon_id: number; quantity: number }>;
}): Promise<{
  success: boolean;
  message?: string;
  data: {
    payment: PlatformPaymentRecord;
    addons: TenantSubscriptionAddonRecord[];
    preview: AddonPreviewResponse;
  };
}> {
  return await apiFetch('/billing/addons/checkout', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function cancelBillingAddonApi(addonUuid: string): Promise<{
  success: boolean;
  message?: string;
  data: TenantSubscriptionAddonRecord;
}> {
  return await apiFetch(`/billing/addons/${encodeURIComponent(addonUuid)}/cancel`, {
    method: 'POST',
  });
}

export async function getBillingUsageApi(): Promise<{
  success: boolean;
  data: BillingUsageBreakdown;
}> {
  return await apiFetch('/billing/usage');
}

export async function getSuperAdminAddonsApi(): Promise<{
  success: boolean;
  data: SubscriptionAddonRecord[];
}> {
  return await apiFetch('/super-admin/billing/addons');
}

export async function createSuperAdminAddonApi(payload: {
  name: string;
  code: string;
  resource_type: 'outlet' | 'staff' | 'register';
  units_per_quantity?: number;
  monthly_price: number;
  annual_price: number;
  currency?: string;
  is_active?: boolean;
}): Promise<{ success: boolean; message?: string; data: SubscriptionAddonRecord }> {
  return await apiFetch('/super-admin/billing/addons', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateSuperAdminAddonApi(
  addonUuid: string,
  payload: {
    name: string;
    code: string;
    resource_type: 'outlet' | 'staff' | 'register';
    units_per_quantity?: number;
    monthly_price: number;
    annual_price: number;
    currency?: string;
    is_active?: boolean;
  }
): Promise<{ success: boolean; message?: string; data: SubscriptionAddonRecord }> {
  return await apiFetch(`/super-admin/billing/addons/${encodeURIComponent(addonUuid)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function toggleSuperAdminAddonStatusApi(
  addonUuid: string,
  is_active: boolean
): Promise<{ success: boolean; message?: string; data: SubscriptionAddonRecord }> {
  return await apiFetch(`/super-admin/billing/addons/${encodeURIComponent(addonUuid)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active }),
  });
}

// ---------------------------------------------------------------------------
// 2. Super Admin Billing Providers & Manual Payment Overrides
// ---------------------------------------------------------------------------

export async function getPlatformPaymentProvidersApi(): Promise<{
  success: boolean;
  data: PlatformPaymentProvider[];
}> {
  return await apiFetch('/super-admin/billing/providers');
}

export async function createPlatformPaymentProviderApi(payload: {
  name: string;
  provider: string;
  merchant_id: string;
  environment: 'sandbox' | 'production';
  api_base_url: string;
  api_key: string;
  webhook_secret?: string;
  grant_token?: string;
}) {
  const headers: Record<string, string> = {};
  if (payload.grant_token) {
    headers['X-Grant-Token'] = payload.grant_token;
  }
  return await apiFetch('/super-admin/billing/providers', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
}

export async function updatePlatformPaymentProviderApi(
  providerUuid: string,
  payload: {
    name?: string;
    merchant_id?: string;
    environment?: 'sandbox' | 'production';
    api_base_url?: string;
    api_key?: string;
    webhook_secret?: string;
    is_active?: boolean;
    grant_token?: string;
  }
) {
  const headers: Record<string, string> = {};
  if (payload.grant_token) {
    headers['X-Grant-Token'] = payload.grant_token;
  }
  return await apiFetch(`/super-admin/billing/providers/${encodeURIComponent(providerUuid)}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(payload),
  });
}

export async function overridePlatformPaymentApi(
  paymentUuid: string,
  payload: {
    status: 'paid' | 'failed' | 'expired' | 'refunded' | 'reversed';
    reason: string;
    grant_token?: string;
  }
) {
  const headers: Record<string, string> = {};
  if (payload.grant_token) {
    headers['X-Grant-Token'] = payload.grant_token;
  }
  return await apiFetch(`/super-admin/billing/payments/${encodeURIComponent(paymentUuid)}/override`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
}

// ---------------------------------------------------------------------------
// 3. Super Admin Global Omni-Search
// ---------------------------------------------------------------------------

export async function superAdminOmniSearchApi(q: string, limit = 5): Promise<OmniSearchResponse> {
  const qs = new URLSearchParams({ q, limit: String(limit) });
  return await apiFetch(`/super-admin/search?${qs.toString()}`);
}

// ---------------------------------------------------------------------------
// 4. Super Admin Renewal Radar & Grace Period
// ---------------------------------------------------------------------------

export async function getExpiringSubscriptionsApi(
  withinDays: 7 | 14 | 30 = 30,
  includeOverdue = true
): Promise<{
  success: boolean;
  data: ExpiringSubscriptionItem[];
  overdue: ExpiringSubscriptionItem[];
  meta: { within_days: number; expiring_count: number; overdue_count: number };
}> {
  const qs = new URLSearchParams({
    within_days: String(withinDays),
    include_overdue: includeOverdue ? '1' : '0',
  });
  return await apiFetch(`/super-admin/subscriptions/expiring?${qs.toString()}`);
}

export async function extendSubscriptionGracePeriodApi(
  subscriptionIdOrUuid: string | number,
  payload: {
    days?: number;
    grace_period_ends_at?: string;
    reason: string;
  }
) {
  return await apiFetch(`/super-admin/subscriptions/${encodeURIComponent(String(subscriptionIdOrUuid))}/extend-grace-period`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// ---------------------------------------------------------------------------
// 5. Super Admin Platform Promo Codes
// ---------------------------------------------------------------------------

export async function getPlatformPromoCodesApi(params: {
  q?: string;
  is_active?: boolean;
  per_page?: number;
} = {}): Promise<{
  success: boolean;
  data: PlatformPromoCodeItem[];
  meta: { current_page: number; total: number };
}> {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.is_active !== undefined) qs.set('is_active', params.is_active ? '1' : '0');
  if (params.per_page !== undefined) qs.set('per_page', String(params.per_page));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return await apiFetch(`/super-admin/promo-codes${suffix}`);
}

export async function createPlatformPromoCodeApi(payload: {
  code: string;
  name: string;
  description?: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  currency?: string;
  eligible_plan_ids?: number[];
  starts_at?: string;
  expires_at?: string;
  max_total_uses?: number;
  max_uses_per_tenant?: number;
  applies_to_renewals?: boolean;
  is_active?: boolean;
}) {
  return await apiFetch('/super-admin/promo-codes', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getPlatformPromoCodeApi(idOrUuid: string | number): Promise<{
  success: boolean;
  data: PlatformPromoCodeItem;
}> {
  return await apiFetch(`/super-admin/promo-codes/${encodeURIComponent(String(idOrUuid))}`);
}

export async function updatePlatformPromoCodeApi(
  idOrUuid: string | number,
  payload: Partial<Omit<PlatformPromoCodeItem, 'id' | 'uuid' | 'times_used'>>
) {
  return await apiFetch(`/super-admin/promo-codes/${encodeURIComponent(String(idOrUuid))}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deletePlatformPromoCodeApi(idOrUuid: string | number) {
  return await apiFetch(`/super-admin/promo-codes/${encodeURIComponent(String(idOrUuid))}`, {
    method: 'DELETE',
  });
}

// ---------------------------------------------------------------------------
// 6. Super Admin Webhook & Notification Delivery Log & Replay
// ---------------------------------------------------------------------------

export async function getPlatformDeliveriesApi(params: {
  provider?: string;
  direction?: 'inbound' | 'outbound';
  status?: string;
  event_type?: string;
  tenant_id?: number;
  from?: string;
  to?: string;
  per_page?: number;
} = {}): Promise<{
  success: boolean;
  data: PlatformDeliveryLogItem[];
  operations_deliveries?: PlatformDeliveryLogItem[];
  meta: { current_page: number; per_page: number; total: number; operations_total?: number };
}> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      qs.set(key, String(val));
    }
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return await apiFetch(`/super-admin/deliveries${suffix}`);
}

export async function getPlatformDeliveryDetailApi(idOrUuid: string | number): Promise<{
  success: boolean;
  data: PlatformDeliveryLogItem;
}> {
  return await apiFetch(`/super-admin/deliveries/${encodeURIComponent(String(idOrUuid))}`);
}

export async function replayPlatformDeliveryApi(idOrUuid: string | number) {
  return await apiFetch(`/super-admin/deliveries/${encodeURIComponent(String(idOrUuid))}/replay`, {
    method: 'POST',
  });
}
