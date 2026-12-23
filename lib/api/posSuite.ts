/**
 * Author: Antigravity Team
 * Date: 2026-12-19
 * Task: POS Phase 2 - Typed API Client (BE #26-#33, #37-#42)
 */

/**
 * Author: Antigravity Team
 * Date: 2026-12-23
 * Task: PR37-FE-COMPAT - Add idempotency_key to redemptions and use /pos/barcodes/{code} for scale parser
 */

import { apiFetch } from './client';

function makeIdempotencyKey(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface PosTipSummary {
  total_tips: number;
  total_service_charge: number;
  tip_count: number;
  by_staff: Array<{ waitstaff_id: number | null; waitstaff_name: string; tips: number; service_charge: number; count: number }>;
}

export interface PosReservationRow {
  id: number;
  outlet_id: number;
  table_id: number | null;
  guest_name: string;
  guest_phone: string | null;
  party_size: number;
  reserved_for: string;
  duration_minutes: number;
  deposit_amount: number;
  is_vip: boolean;
  status: string;
  notes: string | null;
}

export interface PosKdsRouteRow {
  id: number;
  category_id: number | null;
  product_id: number | null;
  station_name: string;
  printer_ip: string | null;
  priority: number;
  is_active: boolean;
}

export interface PosPromotionRow {
  id: number;
  name: string;
  promo_type: 'happy_hour' | 'bogo' | 'bundle';
  discount_pct: number;
  discount_amount: number;
  days_of_week: number[];
  start_time: string | null;
  end_time: string | null;
  category_id: number | null;
  product_ids: number[];
  is_active: boolean;
  is_currently_active?: boolean;
}

export interface PosGiftCardRow {
  id: number;
  code: string;
  initial_balance: number;
  balance: number;
  currency: string;
  status: string;
  expires_at: string | null;
}

export interface PosPrinterRow {
  id: number;
  outlet_id: number | null;
  name: string;
  role: 'receipt' | 'kitchen' | 'bar' | 'pastry' | 'scale';
  connection_type: 'lan' | 'wifi' | 'bluetooth' | 'serial';
  ip_address: string | null;
  port: number | null;
  is_active: boolean;
}

export interface PosLoyaltyCustomer {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  points: number;
  tier: 'Standard' | 'Silver' | 'Gold' | 'Platinum';
  cash_value: number;
}

export interface PosModifierRow {
  id: number;
  product_id: number;
  group_name: string;
  option_name: string;
  price_delta: number;
  component_product_id: number | null;
  component_qty: number | null;
  is_active: boolean;
}

export interface PosRegisterRow {
  id: number;
  outlet_id: number;
  name: string;
  code: string;
  is_active: boolean;
  active_shift_id?: number | null;
  active_cashier_id?: number | null;
}

export interface PosScaleBarcodeResult {
  barcode: string;
  is_variable_weight: boolean;
  sku_prefix?: string;
  weight_kg?: number;
  embedded_price?: number;
  product: { id: number; name: string; sku: string; selling_price: number; barcode?: string | null } | null;
}

// #26 Tips & Service Charge
export async function recordPosTipApi(payload: {
  outlet_id?: number | null;
  shift_id?: number | null;
  sale_id?: number | null;
  waitstaff_id?: number | null;
  waitstaff_name?: string | null;
  tip_amount: number;
  service_charge_rate?: number;
  service_charge_amount?: number;
  signature_data?: string | null;
}) {
  return apiFetch('/pos/tips', { method: 'POST', body: JSON.stringify(payload) });
}

export async function getPosTipsSummaryApi(params?: { shift_id?: number; from?: string; to?: string }): Promise<{ status: string; data: PosTipSummary }> {
  const qs = new URLSearchParams();
  if (params?.shift_id) qs.set('shift_id', String(params.shift_id));
  if (params?.from) qs.set('from', params.from);
  if (params?.to) qs.set('to', params.to);
  return apiFetch(`/pos/tips/summary${qs.toString() ? `?${qs}` : ''}`);
}

// #27 Table Reservations
export async function getPosReservationsApi(date?: string): Promise<{ status: string; data: PosReservationRow[] }> {
  return apiFetch(`/pos/tables/reservations${date ? `?date=${encodeURIComponent(date)}` : ''}`);
}

export async function createPosReservationApi(payload: {
  outlet_id: number;
  table_id?: number | null;
  guest_name: string;
  guest_phone?: string | null;
  party_size: number;
  reserved_for: string;
  duration_minutes?: number;
  deposit_amount?: number;
  is_vip?: boolean;
  notes?: string | null;
}) {
  return apiFetch('/pos/tables/reservations', { method: 'POST', body: JSON.stringify(payload) });
}

export async function updatePosReservationApi(id: number, payload: { status?: string; table_id?: number | null; notes?: string | null }) {
  return apiFetch(`/pos/tables/reservations/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
}

// #28 KDS Station Routing
export async function getPosKdsRoutesApi(): Promise<{ status: string; data: PosKdsRouteRow[] }> {
  return apiFetch('/pos/kds/routes');
}

export async function createPosKdsRouteApi(payload: {
  category_id?: number | null;
  product_id?: number | null;
  station_name: string;
  printer_ip?: string | null;
  priority?: number;
}) {
  return apiFetch('/pos/kds/route', { method: 'POST', body: JSON.stringify(payload) });
}

// #29 Happy Hour & Time-Based Promotions
export async function getPosPromotionsApi(): Promise<{ status: string; data: PosPromotionRow[] }> {
  return apiFetch('/pos/promotions/time-based');
}

export async function createPosPromotionApi(payload: {
  name: string;
  promo_type: 'happy_hour' | 'bogo' | 'bundle';
  discount_pct?: number;
  discount_amount?: number;
  days_of_week?: number[];
  start_time?: string | null;
  end_time?: string | null;
  category_id?: number | null;
  product_ids?: number[];
}) {
  return apiFetch('/pos/promotions/time-based', { method: 'POST', body: JSON.stringify(payload) });
}

export async function togglePosPromotionApi(id: number, is_active: boolean) {
  return apiFetch(`/pos/promotions/time-based/${id}`, { method: 'PATCH', body: JSON.stringify({ is_active }) });
}

// #30 Gift Cards & Store Credit
export async function getPosGiftCardsApi(): Promise<{ status: string; data: PosGiftCardRow[] }> {
  return apiFetch('/pos/gift-cards');
}

export async function issuePosGiftCardApi(payload: { code?: string; initial_balance: number; currency?: string; pin: string; expires_at?: string | null }) {
  return apiFetch('/pos/gift-cards', { method: 'POST', body: JSON.stringify(payload) });
}

export async function lookupPosGiftCardApi(code: string): Promise<{ status: string; data: PosGiftCardRow }> {
  return apiFetch(`/pos/gift-cards/lookup?code=${encodeURIComponent(code)}`);
}

export async function redeemPosStoreCreditApi(payload: {
  code: string;
  pin: string;
  amount: number;
  sale_id?: number | null;
  notes?: string | null;
  idempotency_key?: string;
}) {
  return apiFetch('/pos/store-credit/redeem', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      idempotency_key: payload.idempotency_key || makeIdempotencyKey('sc'),
    }),
  });
}

// #31 Hardware Printers & Print Jobs
export async function getPosPrintersApi(): Promise<{ status: string; data: PosPrinterRow[] }> {
  return apiFetch('/pos/hardware/printers');
}

export async function savePosPrinterApi(payload: {
  outlet_id?: number | null;
  name: string;
  role: 'receipt' | 'kitchen' | 'bar' | 'pastry' | 'scale';
  connection_type: 'lan' | 'wifi' | 'bluetooth' | 'serial';
  ip_address?: string | null;
  port?: number | null;
}) {
  return apiFetch('/pos/hardware/printers', { method: 'POST', body: JSON.stringify(payload) });
}

export async function dispatchPosPrintJobApi(payload: {
  printer_id?: number | null;
  outlet_id?: number | null;
  job_type: 'receipt' | 'kitchen_ticket' | 'drawer_kick' | 'scale_read';
  payload?: Record<string, unknown>;
}) {
  return apiFetch('/pos/hardware/print-job', { method: 'POST', body: JSON.stringify(payload) });
}

// #32 Supervisor Override & Sale Void
export async function createSupervisorOverrideApi(payload: {
  pin: string;
  action: string;
  reason: string;
  sale_id?: number | null;
  outlet_id?: number | null;
}) {
  return apiFetch('/pos/supervisors/override', { method: 'POST', body: JSON.stringify(payload) });
}

export async function voidPosSaleApi(saleId: number, payload: { pin: string; reason: string }) {
  return apiFetch(`/pos/sales/${saleId}/void`, { method: 'POST', body: JSON.stringify(payload) });
}

// #33 Loyalty VIP Tiers & Points Redemption
export async function lookupPosLoyaltyCustomerApi(q: string): Promise<{ status: string; data: PosLoyaltyCustomer[] }> {
  return apiFetch(`/pos/loyalty/customer-profile?q=${encodeURIComponent(q)}`);
}

export async function redeemPosLoyaltyPointsApi(payload: {
  customer_id: number;
  points: number;
  sale_id?: number | null;
  idempotency_key?: string;
}) {
  return apiFetch('/pos/loyalty/customer-profile', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      idempotency_key: payload.idempotency_key || makeIdempotencyKey('lp'),
    }),
  });
}

// #37 Product Modifiers
export async function getPosProductModifiersApi(productId: number): Promise<{ status: string; data: PosModifierRow[] }> {
  return apiFetch(`/pos/products/${productId}/modifiers`);
}

export async function createPosProductModifierApi(
  productId: number,
  payload: { group_name: string; option_name: string; price_delta: number; component_product_id?: number | null; component_qty?: number | null }
) {
  return apiFetch(`/pos/products/${productId}/modifiers`, { method: 'POST', body: JSON.stringify(payload) });
}

// #38 & #39 Shift Links (GL + HRM Commissions)
export async function getPosShiftLinksApi(shiftId?: number): Promise<{ status: string; data: any[] }> {
  return apiFetch(`/pos/shifts/links${shiftId ? `?shift_id=${shiftId}` : ''}`);
}

export async function syncPosShiftLinkApi(shiftId: number, payload?: { hrm_attendance_id?: number | null; commission_rate?: number }) {
  return apiFetch(`/pos/shifts/${shiftId}/sync-link`, { method: 'POST', body: JSON.stringify(payload || {}) });
}

// #40 Online / Click-and-Collect Orders Queue
export async function getPosOnlineOrdersApi(status?: string): Promise<{ status: string; data: any[] }> {
  return apiFetch(`/pos/online-orders${status ? `?status=${encodeURIComponent(status)}` : ''}`);
}

export async function updatePosOnlineOrderStatusApi(id: number, status: 'accepted' | 'preparing' | 'ready' | 'completed' | 'cancelled') {
  return apiFetch(`/pos/online-orders/${id}/dispatch`, { method: 'POST', body: JSON.stringify({ status }) });
}

// #41 Multi-Register Terminal Binding
export async function getPosRegistersApi(outletId?: number): Promise<{ status: string; data: PosRegisterRow[] }> {
  return apiFetch(`/pos/registers${outletId ? `?outlet_id=${outletId}` : ''}`);
}

export async function createPosRegisterApi(payload: { outlet_id: number; name: string; code: string }) {
  return apiFetch('/pos/registers', { method: 'POST', body: JSON.stringify(payload) });
}

export async function updatePosRegisterApi(id: number, payload: { name?: string; is_active?: boolean }) {
  return apiFetch(`/pos/registers/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

// #42 Variable-Weight Scale Barcode Parser
export async function parseScaleBarcodeApi(code: string): Promise<{ status: string; data: PosScaleBarcodeResult }> {
  return apiFetch(`/pos/barcodes/${encodeURIComponent(code)}`);
}
