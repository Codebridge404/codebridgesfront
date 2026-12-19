/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: SuperAdmin Phase 1 - Typed API Client (BE #7, #8, #14, #15, #20, #26, #27, #28, #39, #40, #41)
 */

import { apiFetch, apiFetchRaw } from './client';

export interface SaasRevenueTelemetry {
  mrr: number;
  arr: number;
  arpu: number;
  active_subscribers: number;
  trial_subscribers: number;
  churned_subscribers: number;
  churn_rate_pct: number;
  total_collected_30d: number;
  pending_orders_amount: number;
  currency: string;
}

export interface TenantHealthRow {
  tenant_id: number;
  tenant_uuid: string;
  name: string;
  slug: string;
  status: string;
  plan_name: string | null;
  subscription_status: string | null;
  trial_ends_at: string | null;
  expires_at: string | null;
  active_users: number;
  outlets_count: number;
  last_login_at: string | null;
  failed_payments_30d: number;
  health_score: number;
  risk_band: 'healthy' | 'at_risk' | 'critical';
  reasons: string[];
}

export interface PlatformOrderRow {
  id: number;
  uuid: string;
  tenant_id: number;
  tenant_name: string;
  tenant_slug: string;
  plan_name: string | null;
  amount: number;
  currency: string;
  payment_method: string | null;
  provider_reference: string | null;
  receipt_url: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  paid_at: string | null;
}

export interface PlatformFeatureFlag {
  id: number;
  key: string;
  name: string;
  description: string | null;
  is_enabled: boolean;
  rollout_pct: number;
  target_tiers: string[];
  target_tenant_ids: number[];
  updated_at: string;
}

export interface PlatformBackupRun {
  id: number;
  uuid: string;
  service: string;
  backup_type: string;
  status: string;
  file_path: string | null;
  size_bytes: number | null;
  sha256: string | null;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface SlowQueryRow {
  id?: number;
  method: string;
  path: string;
  status_code: number;
  duration_ms: number;
  request_id: string | null;
  tenant_id: number | null;
  created_at: string;
}

export interface SlowQuerySummary {
  items: SlowQueryRow[];
  by_route: Array<{ method: string; path: string; count: number; avg_ms: number; max_ms: number }>;
  threshold_ms: number;
}

export interface TenantCustomDomainRow {
  id: number;
  tenant_id: number;
  domain: string;
  verification_token: string;
  dns_verified_at: string | null;
  ssl_status: string;
  ssl_expires_at: string | null;
  is_primary: boolean;
  created_at: string;
}

export async function getSuperAdminRevenueTelemetryApi(): Promise<{ status: string; data: SaasRevenueTelemetry }> {
  return apiFetch('/super-admin/analytics/revenue');
}

export async function getSuperAdminTenantHealthApi(): Promise<{ status: string; data: TenantHealthRow[] }> {
  return apiFetch('/super-admin/analytics/tenant-health');
}

export async function extendTenantTrialApi(
  tenantId: number | string,
  payload: { days?: number; trial_ends_at?: string; reason: string }
) {
  return apiFetch(`/super-admin/tenants/${tenantId}/trial`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function impersonateTenantApi(tenantId: number | string, reason?: string) {
  return apiFetch(`/super-admin/impersonate/${tenantId}`, {
    method: 'POST',
    body: JSON.stringify({ reason: reason || 'Support shadow session' }),
  });
}

export async function getPlatformOrdersApi(status?: string): Promise<{ status: string; data: PlatformOrderRow[] }> {
  const qs = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
  return apiFetch(`/super-admin/platform/orders${qs}`);
}

export async function approvePlatformOrderApi(id: number | string, notes?: string) {
  return apiFetch(`/super-admin/platform/orders/${id}/approve`, {
    method: 'POST',
    body: JSON.stringify({ notes: notes || undefined }),
  });
}

export async function rejectPlatformOrderApi(id: number | string, reason: string) {
  return apiFetch(`/super-admin/platform/orders/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export async function openPlatformOrderInvoiceApi(id: number | string) {
  const res = await apiFetchRaw(`/super-admin/platform/orders/${id}/invoice`);
  if (!res.ok) throw new Error('Unable to load tax invoice.');
  const html = await res.text();
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener,noreferrer');
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function getFeatureFlagsApi(): Promise<{ status: string; data: PlatformFeatureFlag[] }> {
  return apiFetch('/super-admin/feature-flags');
}

export async function createFeatureFlagApi(payload: {
  key: string;
  name: string;
  description?: string | null;
  is_enabled?: boolean;
  rollout_pct?: number;
  target_tiers?: string[];
  target_tenant_ids?: number[];
}) {
  return apiFetch('/super-admin/feature-flags', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateFeatureFlagApi(
  id: number,
  payload: Partial<{
    name: string;
    description: string | null;
    is_enabled: boolean;
    rollout_pct: number;
    target_tiers: string[];
    target_tenant_ids: number[];
  }>
) {
  return apiFetch(`/super-admin/feature-flags/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteFeatureFlagApi(id: number) {
  return apiFetch(`/super-admin/feature-flags/${id}`, { method: 'DELETE' });
}

export async function getInfrastructureBackupsApi(): Promise<{ status: string; data: PlatformBackupRun[] }> {
  return apiFetch('/super-admin/infrastructure/backups');
}

export async function triggerInfrastructureBackupApi(payload: { service?: string; backup_type?: string }) {
  return apiFetch('/super-admin/infrastructure/backups', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function downloadInfrastructureBackupApi(id: number, filename?: string) {
  const res = await apiFetchRaw(`/super-admin/infrastructure/backups/${id}/download`);
  if (!res.ok) throw new Error('Backup download unavailable.');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `backup-${id}.enc`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function triggerSuperAdminTenantExportApi(tenantId: number | string) {
  return apiFetch(`/super-admin/tenants/${tenantId}/export`, { method: 'POST' });
}

export async function getSlowQueriesTelemetryApi(params?: {
  min_ms?: number;
  limit?: number;
  path?: string;
}): Promise<{ status: string; data: SlowQuerySummary }> {
  const qs = new URLSearchParams();
  if (params?.min_ms) qs.set('min_ms', String(params.min_ms));
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.path) qs.set('path', params.path);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiFetch(`/super-admin/infrastructure/slow-queries${suffix}`);
}

export async function getErrorLogsTelemetryApi(params?: {
  status_code?: number;
  limit?: number;
  path?: string;
}): Promise<{ status: string; data: SlowQuerySummary }> {
  const qs = new URLSearchParams();
  if (params?.status_code) qs.set('status_code', String(params.status_code));
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.path) qs.set('path', params.path);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiFetch(`/super-admin/infrastructure/error-logs${suffix}`);
}

export async function getSuperAdminTenantDomainsApi(
  tenantId: number | string
): Promise<{ status: string; data: TenantCustomDomainRow[] }> {
  return apiFetch(`/super-admin/tenants/${tenantId}/domains`);
}

export async function addSuperAdminTenantDomainApi(tenantId: number | string, domain: string) {
  return apiFetch(`/super-admin/tenants/${tenantId}/domains`, {
    method: 'POST',
    body: JSON.stringify({ domain }),
  });
}

export async function verifySuperAdminTenantDomainApi(tenantId: number | string, domainId: number) {
  return apiFetch(`/super-admin/tenants/${tenantId}/domains/${domainId}/verify-dns`, {
    method: 'POST',
  });
}

export async function deleteSuperAdminTenantDomainApi(tenantId: number | string, domainId: number) {
  return apiFetch(`/super-admin/tenants/${tenantId}/domains/${domainId}`, {
    method: 'DELETE',
  });
}
