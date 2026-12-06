/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 1 - Frontend API Client
 */

import { apiFetch, getApiUrl } from './client';

export type BillingInterval = 'weekly' | 'monthly' | 'quarterly' | 'annual';
export type SubscriptionStatus = 'active' | 'trial' | 'paused' | 'cancelled' | 'expired';

export interface SaasCatalogItem {
  id: number;
  name: string;
  domain: string;
  logo_url: string | null;
  category: string;
  cancellation_url: string | null;
  default_interval: BillingInterval;
  is_verified: boolean;
}

export interface SaasSubscriptionItem {
  id: number;
  uuid: string;
  tenant_id: number;
  outlet_id: number | null;
  catalog_id: number | null;
  name: string;
  vendor_domain: string | null;
  logo_url: string | null;
  category: string;
  amount: number;
  monthly_equivalent: number;
  currency: string;
  billing_interval: BillingInterval;
  billing_anchor_day: number | null;
  start_date: string;
  next_renewal_date: string;
  days_until_renewal: number | null;
  trial_ends_at: string | null;
  payment_method: string | null;
  seats_purchased: number;
  seats_assigned: number;
  rating: number | null;
  status: SubscriptionStatus;
  notes: string | null;
  cancellation_url?: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface SubscriptionForecastBucket {
  month: string;
  label: string;
  projected_cashflow: number;
  normalized_burn: number;
  renewal_count: number;
}

export interface SubscriptionDashboardSummary {
  kpis: {
    monthly_burn: number;
    annualized_spend: number;
    active_count: number;
    trial_count: number;
    total_seats_purchased: number;
    total_seats_assigned: number;
    average_seat_cost: number;
  };
  category_breakdown: Array<{
    category: string;
    monthly_amount: number;
    percentage: number;
  }>;
  payment_method_breakdown: Array<{
    payment_method: string;
    monthly_amount: number;
  }>;
  forecast_12_months: SubscriptionForecastBucket[];
  upcoming_90_days?: SaasSubscriptionItem[];
}

export interface SubscriptionQueryParams {
  q?: string;
  status?: string;
  category?: string;
  billing_interval?: string;
  sort_by?: string;
  sort_dir?: 'asc' | 'desc';
  per_page?: number;
}

export async function getSubscriptionsApi(params: SubscriptionQueryParams = {}): Promise<{
  success: boolean;
  data: SaasSubscriptionItem[];
  summary?: SubscriptionDashboardSummary;
  message?: string;
}> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      qs.set(k, String(v));
    }
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return await apiFetch(`/subscriptions${suffix}`);
}

export async function createSubscriptionApi(payload: Record<string, any>) {
  return await apiFetch('/subscriptions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateSubscriptionApi(idOrUuid: string | number, payload: Record<string, any>) {
  return await apiFetch(`/subscriptions/${idOrUuid}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteSubscriptionApi(idOrUuid: string | number) {
  return await apiFetch(`/subscriptions/${idOrUuid}`, {
    method: 'DELETE',
  });
}

export async function getSubscriptionForecastApi(): Promise<{
  success: boolean;
  data?: SubscriptionDashboardSummary;
}> {
  return await apiFetch('/subscriptions/forecast');
}

export async function getSubscriptionCatalogApi(q?: string): Promise<{
  success: boolean;
  data: SaasCatalogItem[];
}> {
  const qs = q ? `?q=${encodeURIComponent(q)}` : '';
  return await apiFetch(`/subscriptions/catalog${qs}`);
}

export interface SubscriptionInsightsData {
  total_potential_annual_savings: number;
  duplicates: Array<{
    category: string;
    tool_count: number;
    tools: Array<{ id: number; uuid: string; name: string; monthly_equivalent: number }>;
    potential_annual_savings: number;
  }>;
  ghost_software: Array<{
    id: number;
    uuid: string;
    name: string;
    category: string;
    rating: number;
    monthly_equivalent: number;
    potential_annual_savings: number;
  }>;
  seat_utilization: Array<{
    id: number;
    uuid: string;
    name: string;
    seats_purchased: number;
    seats_assigned: number;
    unassigned_seats: number;
    utilization_pct: number;
    cost_per_active_seat: number;
    wasted_monthly_cost: number;
    over_provisioned: boolean;
  }>;
  over_provisioned_count: number;
  price_hikes: Array<{
    id: number;
    subscription_id: number;
    subscription_uuid: string;
    subscription_name: string;
    old_amount: number;
    new_amount: number;
    currency: string;
    variance_pct: number;
    source: string;
    recorded_at: string;
  }>;
}

export interface SubscriptionBudgetItem {
  id: number;
  tenant_id: number;
  budget_amount: number;
  currency: string;
  period: 'monthly' | 'annual';
  warning_threshold_pct: number;
  is_enforced: boolean;
  current_spend: number;
  utilization_pct: number;
  threshold_status: 'ok' | 'warning_80' | 'exceeded_100';
}

export interface SubscriptionSplitItem {
  id?: number;
  target_type: 'department' | 'outlet';
  target_id?: number | null;
  target_name: string;
  split_percentage: number;
  allocated_amount?: number;
}

export interface SubscriptionAttachmentItem {
  id: number;
  uuid: string;
  file_name: string;
  mime_type: string;
  file_size: number;
  document_type: string;
  created_at: string;
}

export async function getSubscriptionInsightsApi(): Promise<{ success: boolean; data?: SubscriptionInsightsData }> {
  return await apiFetch('/subscriptions/insights');
}

export async function getSubscriptionPriceHistoryApi(idOrUuid: string | number) {
  return await apiFetch(`/subscriptions/${idOrUuid}/price-history`);
}

export async function getSubscriptionSplitsApi(idOrUuid: string | number) {
  return await apiFetch(`/subscriptions/${idOrUuid}/splits`);
}

export async function saveSubscriptionSplitsApi(idOrUuid: string | number, splits: SubscriptionSplitItem[]) {
  return await apiFetch(`/subscriptions/${idOrUuid}/splits`, {
    method: 'POST',
    body: JSON.stringify({ splits }),
  });
}

export async function getSubscriptionBudgetsApi(): Promise<{ success: boolean; data: SubscriptionBudgetItem[] }> {
  return await apiFetch('/subscriptions/budgets');
}

export async function saveSubscriptionBudgetApi(payload: {
  budget_amount: number;
  currency?: string;
  period?: 'monthly' | 'annual';
  warning_threshold_pct?: number;
}) {
  return await apiFetch('/subscriptions/budgets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteSubscriptionBudgetApi(budgetId: number) {
  return await apiFetch(`/subscriptions/budgets/${budgetId}`, {
    method: 'DELETE',
  });
}

export async function getSubscriptionAttachmentsApi(idOrUuid: string | number): Promise<{
  success: boolean;
  data: SubscriptionAttachmentItem[];
}> {
  return await apiFetch(`/subscriptions/${idOrUuid}/attachments`);
}

export async function uploadSubscriptionAttachmentApi(
  idOrUuid: string | number,
  file: File,
  documentType: 'contract' | 'receipt' | 'other' = 'contract'
) {
  const form = new FormData();
  form.append('file', file);
  form.append('document_type', documentType);
  return await apiFetch(`/subscriptions/${idOrUuid}/attachments`, {
    method: 'POST',
    body: form,
  });
}

export async function deleteSubscriptionAttachmentApi(idOrUuid: string | number, attachmentUuid: string) {
  return await apiFetch(`/subscriptions/${idOrUuid}/attachments/${attachmentUuid}`, {
    method: 'DELETE',
  });
}

export function getSubscriptionIcsFeedUrl(): string {
  return `${getApiUrl()}/subscriptions/calendar/feed.ics`;
}

export function getSubscriptionCsvExportUrl(): string {
  return `${getApiUrl()}/subscriptions/export/csv`;
}

// Phase 3: CSV Import, FX Rates, Ledger Sync & Bakong KHQR
export async function importSubscriptionsCsvApi(fileName: string, rows: Array<Record<string, any>>) {
  return await apiFetch('/subscriptions/import/csv', {
    method: 'POST',
    body: JSON.stringify({ file_name: fileName, rows }),
  });
}

export async function getImportBatchesApi() {
  return await apiFetch('/subscriptions/import/batches');
}

export async function rollbackImportBatchApi(batchUuid: string) {
  return await apiFetch(`/subscriptions/import/${batchUuid}/rollback`, { method: 'POST' });
}

export async function getSubscriptionLedgerSyncsApi() {
  return await apiFetch('/subscriptions/ledger-syncs');
}

export async function getSubscriptionAlertsApi() {
  return await apiFetch('/subscriptions/alerts');
}

export async function getExchangeRatesApi() {
  return await apiFetch('/subscriptions/exchange-rates');
}

export async function syncToLedgerApi(idOrUuid: string | number, paymentMethod?: string) {
  return await apiFetch(`/subscriptions/${idOrUuid}/ledger-sync`, {
    method: 'POST',
    body: JSON.stringify({ payment_method: paymentMethod }),
  });
}

export async function matchKhqrPaymentApi(payload: {
  subscription_id: string;
  khqr_md5: string;
  paid_amount: number;
  currency: 'USD' | 'KHR';
}) {
  return await apiFetch('/subscriptions/payments/khqr-match', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// Phase 4: HRM Members, Webhooks, Notice Milestones & Freemium Quota
export async function getSubscriptionMembersApi(idOrUuid: string | number) {
  return await apiFetch(`/subscriptions/${idOrUuid}/members`);
}

export async function syncSubscriptionMembersApi(idOrUuid: string | number, members?: Array<Record<string, any>>) {
  return await apiFetch(`/subscriptions/${idOrUuid}/members/sync`, {
    method: 'POST',
    body: JSON.stringify({ members }),
  });
}

export async function reclaimSubscriptionMemberApi(idOrUuid: string | number, memberId: number) {
  return await apiFetch(`/subscriptions/${idOrUuid}/members/${memberId}/reclaim`, { method: 'POST' });
}

export async function getSubscriptionWebhooksApi() {
  return await apiFetch('/subscriptions/webhooks');
}

export async function createSubscriptionWebhookApi(payload: {
  name: string;
  channel: 'telegram' | 'slack' | 'zapier' | 'custom';
  endpoint_url: string;
}) {
  return await apiFetch('/subscriptions/webhooks', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteSubscriptionWebhookApi(webhookUuid: string) {
  return await apiFetch(`/subscriptions/webhooks/${webhookUuid}`, { method: 'DELETE' });
}

export async function getNoticeMilestonesApi(idOrUuid: string | number) {
  return await apiFetch(`/subscriptions/${idOrUuid}/notice-milestones`);
}

export async function createNoticeMilestoneApi(idOrUuid: string | number, noticeDaysBefore: number, notes?: string) {
  return await apiFetch(`/subscriptions/${idOrUuid}/notice-milestones`, {
    method: 'POST',
    body: JSON.stringify({ notice_days_before: noticeDaysBefore, notes }),
  });
}

export async function getSubscriptionQuotaStatusApi() {
  return await apiFetch('/subscriptions/quota-status');
}

// Phase 5: Enterprise Governance & Sub-Pages
export async function extractInvoiceOcrApi(file: File) {
  const form = new FormData();
  form.append('file', file);
  return await apiFetch('/subscriptions/ocr/invoice-extract', { method: 'POST', body: form });
}

export async function getShadowItApi() {
  return await apiFetch('/subscriptions/shadow-it/detect');
}

export async function resolveShadowItApi(payload: Record<string, any>) {
  return await apiFetch('/subscriptions/shadow-it/resolve', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getCategoryBenchmarkApi(category: string) {
  return await apiFetch(`/subscriptions/benchmarks/${encodeURIComponent(category)}`);
}

export async function syncSsoLicensesApi() {
  return await apiFetch('/subscriptions/integrations/sso-sync', { method: 'POST' });
}

export async function getVirtualCardsApi() {
  return await apiFetch('/subscriptions/payments/virtual-card');
}

export async function createVirtualCardApi(payload: { vendor_name: string; monthly_cap: number; currency?: string }) {
  return await apiFetch('/subscriptions/payments/virtual-card', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function toggleVirtualCardApi(cardUuid: string) {
  return await apiFetch(`/subscriptions/payments/virtual-card/${cardUuid}/toggle`, { method: 'PATCH' });
}

export async function getVendorComplianceApi() {
  return await apiFetch('/subscriptions/vendors/compliance');
}

export async function saveVendorComplianceApi(payload: Record<string, any>) {
  return await apiFetch('/subscriptions/vendors/compliance', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getProcurementRequestsApi() {
  return await apiFetch('/subscriptions/procurement/requests');
}

export async function createProcurementRequestApi(payload: Record<string, any>) {
  return await apiFetch('/subscriptions/procurement/requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function approveProcurementRequestApi(idOrUuid: string | number) {
  return await apiFetch(`/subscriptions/procurement/${idOrUuid}/approve`, { method: 'PUT' });
}

export async function getIntercompanyRechargesApi() {
  return await apiFetch('/subscriptions/billing/intercompany-recharge');
}

export async function createIntercompanyRechargeApi(payload: Record<string, any>) {
  return await apiFetch('/subscriptions/billing/intercompany-recharge', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getCoTermingApi() {
  return await apiFetch('/subscriptions/contracts/co-terming');
}

export async function getTaxLedgersApi() {
  return await apiFetch('/subscriptions/tax/ledgers');
}

export async function calculateTaxApi(payload: Record<string, any>) {
  return await apiFetch('/subscriptions/tax/calculate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getAnnualScenarioForecastApi(headcountGrowthPct = 15) {
  return await apiFetch(`/subscriptions/forecast/annual?headcount_growth_pct=${headcountGrowthPct}`);
}
