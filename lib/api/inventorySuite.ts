/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Inventory-Phases-1-5 - Complete Typed Inventory & Supply Chain API Client
 */

import { apiFetch, apiFetchRaw } from './client';

const qs = (params?: Record<string, string | number | undefined | null>) => {
  if (!params) return '';
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v) !== '') sp.append(k, String(v));
  });
  const s = sp.toString();
  return s ? `?${s}` : '';
};

// Phase 1
export const getInventoryLocationsApi = (warehouseId?: number | string) =>
  apiFetch(`/inventory/locations${qs({ warehouse_id: warehouseId })}`);
export const createInventoryLocationApi = (payload: Record<string, unknown>) =>
  apiFetch('/inventory/locations', { method: 'POST', body: JSON.stringify(payload) });
export const deleteInventoryLocationApi = (id: number) =>
  apiFetch(`/inventory/locations/${id}`, { method: 'DELETE' });

// Phase 2
export const getThreeWayMatchesApi = () => apiFetch('/inventory/three-way-match');
export const createThreeWayMatchApi = (payload: Record<string, unknown>) =>
  apiFetch('/inventory/three-way-match', { method: 'POST', body: JSON.stringify(payload) });
export const getInventoryValuationApi = (method: 'fifo' | 'avg' = 'avg') =>
  apiFetch(`/inventory/valuation${qs({ method })}`);

// Phase 3
export const getInventoryAbcApi = () => apiFetch('/inventory/analytics/abc');
export const getInventoryForecastApi = (days = 30) => apiFetch(`/inventory/analytics/forecast${qs({ days })}`);
export const getInventoryShrinkageApi = () => apiFetch('/inventory/shrinkage-analytics');
export const getInventoryBomsApi = () => apiFetch('/inventory/boms');
export const createInventoryBomApi = (payload: Record<string, unknown>) =>
  apiFetch('/inventory/boms', { method: 'POST', body: JSON.stringify(payload) });
export const deleteInventoryBomApi = (id: number) =>
  apiFetch(`/inventory/boms/${id}`, { method: 'DELETE' });
export const assembleInventoryBomApi = (id: number, payload: { outlet_id: number; quantity: number }) =>
  apiFetch(`/inventory/boms/${id}/assemble`, { method: 'POST', body: JSON.stringify(payload) });
export const getLandedCostsApi = () => apiFetch('/inventory/landed-costs');
export const createLandedCostApi = (payload: Record<string, unknown>) =>
  apiFetch('/inventory/landed-costs', { method: 'POST', body: JSON.stringify(payload) });
export const getPoFxQuoteApi = (amount: number, currency: 'USD' | 'KHR') =>
  apiFetch(`/inventory/purchase-orders/fx-quote${qs({ amount, currency })}`);

// Phase 4
export const submitInventoryOfflineSyncApi = (events: Array<{ idempotency_key: string; action: string; payload: Record<string, unknown> }>) =>
  apiFetch('/inventory/offline-sync', { method: 'POST', body: JSON.stringify({ events }) });
export const getPickingWavesApi = () => apiFetch('/inventory/picking-waves');
export const createPickingWaveApi = (payload: Record<string, unknown>) =>
  apiFetch('/inventory/picking-waves', { method: 'POST', body: JSON.stringify(payload) });
export const updatePutAwayApi = (id: number, status: string) =>
  apiFetch(`/inventory/put-away/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
export const getQcInspectionsApi = () => apiFetch('/inventory/qc-inspections');
export const createQcInspectionApi = (payload: Record<string, unknown>) =>
  apiFetch('/inventory/qc-inspections', { method: 'POST', body: JSON.stringify(payload) });
export const decideQcInspectionApi = (id: number, payload: { status: 'passed' | 'quarantined'; notes?: string }) =>
  apiFetch(`/inventory/qc-inspections/${id}/decide`, { method: 'PATCH', body: JSON.stringify(payload) });
export const getParLevelsApi = () => apiFetch('/inventory/par-levels');
export const saveParLevelApi = (payload: Record<string, unknown>) =>
  apiFetch('/inventory/par-levels', { method: 'POST', body: JSON.stringify(payload) });
export const autoBalanceParLevelsApi = () =>
  apiFetch('/inventory/replenishment/auto-balance', { method: 'POST', body: JSON.stringify({}) });

// Phase 5
export const getInventoryAsnsApi = () => apiFetch('/inventory/asns');
export const createInventoryAsnApi = (payload: Record<string, unknown>) =>
  apiFetch('/inventory/asns', { method: 'POST', body: JSON.stringify(payload) });
export const updateInventoryAsnApi = (id: number, status: string) =>
  apiFetch(`/inventory/asns/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
export const getInventoryAlertRulesApi = () => apiFetch('/inventory/alert-rules');
export const updateInventoryAlertRulesApi = (payload: Record<string, unknown>) =>
  apiFetch('/inventory/alert-rules', { method: 'PUT', body: JSON.stringify(payload) });
export const getInventoryRtvsApi = () => apiFetch('/inventory/rtvs');
export const createInventoryRtvApi = (payload: Record<string, unknown>) =>
  apiFetch('/inventory/rtvs', { method: 'POST', body: JSON.stringify(payload) });
export const updateInventoryRtvApi = (id: number, status: string) =>
  apiFetch(`/inventory/rtvs/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
export const getChannelBuffersApi = () => apiFetch('/inventory/channel-buffers');
export const saveChannelBufferApi = (payload: Record<string, unknown>) =>
  apiFetch('/inventory/channel-buffers', { method: 'PUT', body: JSON.stringify(payload) });
export const getInventoryAuditLogsApi = () => apiFetch('/inventory/audit-logs');
export const getConsignmentSettlementsApi = () => apiFetch('/inventory/consignment-settlements');
export const createConsignmentSettlementApi = (payload: Record<string, unknown>) =>
  apiFetch('/inventory/consignment-settlements', { method: 'POST', body: JSON.stringify(payload) });
export const getInventoryPeriodsApi = (year: number) => apiFetch(`/inventory/periods${qs({ year })}`);
export const closeInventoryPeriodApi = (year: number, month: number) =>
  apiFetch('/inventory/periods/close', { method: 'POST', body: JSON.stringify({ year, month }) });
export const reopenInventoryPeriodApi = (year: number, month: number) =>
  apiFetch('/inventory/periods/reopen', { method: 'POST', body: JSON.stringify({ year, month }) });
export const getCatalogPushesApi = () => apiFetch('/inventory/catalog/push-branches');
export const pushCatalogBranchesApi = (payload: Record<string, unknown>) =>
  apiFetch('/inventory/catalog/push-branches', { method: 'POST', body: JSON.stringify(payload) });
export const getInventoryWebhooksApi = () => apiFetch('/inventory/webhooks');
export const createInventoryWebhookApi = (payload: { url: string; events: string[] }) =>
  apiFetch('/inventory/webhooks', { method: 'POST', body: JSON.stringify(payload) });
export const deleteInventoryWebhookApi = (id: number) =>
  apiFetch(`/inventory/webhooks/${id}`, { method: 'DELETE' });
export const retryWebhookDeliveryApi = (id: number) =>
  apiFetch(`/inventory/webhooks/deliveries/${id}/retry`, { method: 'POST' });

export async function downloadInventoryFileApi(endpoint: string, filename: string): Promise<void> {
  const res = await apiFetchRaw(endpoint);
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
