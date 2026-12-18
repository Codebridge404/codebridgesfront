/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Organization-8-15 - Typed Organization Suite API Client
 */

import { apiFetch, apiFetchRaw } from './client';

export const getTenantBillingInvoicesApi = () => apiFetch('/tenants/billing/invoices');
export const upgradeTenantPlanApi = (payload: { plan_id: number; payment_method?: 'khqr' | 'card' | 'bank' }) =>
  apiFetch('/tenants/billing/upgrade', { method: 'POST', body: JSON.stringify(payload) });

export const switchActiveOutletApi = (outletId: number) =>
  apiFetch('/tenants/switch-outlet', { method: 'POST', body: JSON.stringify({ outlet_id: outletId }) });

export const getTenantDomainsApi = () => apiFetch('/tenants/domains');
export const createTenantDomainApi = (domain: string) =>
  apiFetch('/tenants/domains', { method: 'POST', body: JSON.stringify({ domain }) });
export const verifyTenantDomainApi = (id: number) =>
  apiFetch(`/tenants/domains/${id}/verify`, { method: 'POST' });
export const deleteTenantDomainApi = (id: number) =>
  apiFetch(`/tenants/domains/${id}`, { method: 'DELETE' });

export const getStaffTransfersApi = () => apiFetch('/outlets/staff-transfers');
export const transferStaffToOutletApi = (outletId: number, payload: { user_id: number; effective_date: string; retain_role?: boolean; new_role?: string; notes?: string }) =>
  apiFetch(`/outlets/${outletId}/transfer-staff`, { method: 'POST', body: JSON.stringify(payload) });

export const getMultiStorePolicyApi = () => apiFetch('/tenants/multi-store-policy');
export const activateMultiStoreBundleApi = (includeFinancial = false) =>
  apiFetch('/tenants/multi-store-policy/activate', { method: 'POST', body: JSON.stringify({ include_financial: includeFinancial }) });

export const getOrgApiKeysApi = () => apiFetch('/organization/api-keys');
export const createOrgApiKeyApi = (payload: { name: string; scopes?: string[]; expires_at?: string }) =>
  apiFetch('/organization/api-keys', { method: 'POST', body: JSON.stringify(payload) });
export const deleteOrgApiKeyApi = (id: number) =>
  apiFetch(`/organization/api-keys/${id}`, { method: 'DELETE' });
export const createOrgWebhookApi = (payload: { url: string; events: string[] }) =>
  apiFetch('/organization/webhooks', { method: 'POST', body: JSON.stringify(payload) });
export const deleteOrgWebhookApi = (id: number) =>
  apiFetch(`/organization/webhooks/${id}`, { method: 'DELETE' });

export const getTenantExportsApi = () => apiFetch('/tenants/export-data');
export const createTenantExportApi = () =>
  apiFetch('/tenants/export-data', { method: 'POST' });

export async function downloadTenantExportApi(id: number, reference: string): Promise<void> {
  const res = await apiFetchRaw(`/tenants/export-data/${id}/download`);
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${reference}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
