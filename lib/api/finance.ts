/**
 * Author: Antigravity Team
 * Date: 2026-12-17
 * Task: Financial-Phases-1-5 - Complete Typed Financial & Accounting API Client
 */

import { apiFetch, apiFetchRaw } from './client';

export interface FinanceAccount {
  id: number;
  uuid: string;
  parent_id?: number | null;
  code: string;
  name: string;
  name_km?: string | null;
  type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
  normal_balance: 'debit' | 'credit';
  currency: string;
  is_system: boolean;
  is_active: boolean;
  description?: string | null;
}

export interface FinanceJournalLine {
  id?: number;
  account_id: number;
  account_code?: string;
  account_name?: string;
  account_name_km?: string | null;
  description?: string | null;
  debit: number;
  credit: number;
  outlet_id?: number | null;
}

export interface FinanceJournal {
  id: number;
  uuid: string;
  voucher_number: string;
  entry_date: string;
  reference?: string | null;
  description: string;
  currency: string;
  exchange_rate: number;
  total_debit: number;
  total_credit: number;
  status: 'draft' | 'posted' | 'reversed';
  source_type: string;
  lines?: FinanceJournalLine[];
}

export interface FinanceSettings {
  fiscal_year_start_month: number;
  base_currency: 'USD' | 'KHR';
  exchange_rate_khr: number;
  vat_rate: number;
  ptoi_rate: number;
  wht_rate: number;
  approval_threshold: number;
}

export interface FinancePeriod {
  id: number;
  year: number;
  month: number;
  start_date: string;
  end_date: string;
  status: 'open' | 'closed';
  closed_at?: string | null;
}

export interface FinanceInvoice {
  id: number;
  invoice_number: string;
  customer_name: string;
  customer_email?: string | null;
  issue_date: string;
  due_date: string;
  currency: string;
  subtotal: number;
  tax_rate: number;
  tax_total: number;
  grand_total: number;
  paid_amount: number;
  balance_due: number;
  is_overdue: boolean;
  status: 'draft' | 'sent' | 'partial' | 'paid' | 'void';
  notes?: string | null;
}

export interface FinanceBill {
  id: number;
  bill_number: string;
  supplier_name: string;
  purchase_order_id?: number | null;
  bill_date: string;
  due_date: string;
  currency: string;
  subtotal: number;
  tax_total: number;
  grand_total: number;
  paid_amount: number;
  balance_due: number;
  is_overdue: boolean;
  status: 'draft' | 'approved' | 'partial' | 'paid' | 'void';
  notes?: string | null;
}

export interface BankStatementLine {
  id: number;
  bank_account_id: number;
  transaction_date: string;
  reference?: string | null;
  description: string;
  amount: number;
  status: 'unmatched' | 'matched' | 'excluded';
  matched_journal_id?: number | null;
}

export interface FinanceFixedAsset {
  id: number;
  asset_code: string;
  name: string;
  category: string;
  acquisition_date: string;
  purchase_cost: number;
  salvage_value: number;
  useful_life_months: number;
  accumulated_depreciation: number;
  net_book_value: number;
  monthly_depreciation: number;
  status: 'active' | 'disposed' | 'fully_depreciated';
  last_depreciated_period?: string | null;
}

export interface FinanceBudget {
  id: number;
  account_id: number;
  account_code: string;
  account_name: string;
  account_name_km?: string | null;
  year: number;
  month?: number | null;
  budget_amount: number;
  actual_amount: number;
  variance: number;
  utilization_pct: number;
  notes?: string | null;
}

export interface FinanceCostAllocation {
  id: number;
  source_module: 'subscription' | 'meetings' | 'other';
  reference?: string | null;
  description: string;
  department_name: string;
  amount: number;
  currency: string;
  incurred_date: string;
  journal_id?: number | null;
}

export interface FinanceApproval {
  id: number;
  entity_type: 'journal' | 'bill' | 'period_unlock';
  entity_id: number;
  amount: number;
  reason?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  requested_by: number;
  reviewed_by?: number | null;
  reviewed_at?: string | null;
  review_notes?: string | null;
  created_at: string;
}

export interface FinanceAuditLog {
  id: number;
  user_id?: number | null;
  user_name?: string | null;
  action: string;
  entity_type?: string | null;
  entity_id?: string | null;
  created_at: string;
}

const qs = (params?: Record<string, string | number | undefined | null>) => {
  if (!params) return '';
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v) !== '') sp.append(k, String(v));
  });
  const s = sp.toString();
  return s ? `?${s}` : '';
};

// Phase 1: COA, Journals, Settings & Periods
export const getFinanceAccountsApi = (params?: { type?: string; q?: string }) =>
  apiFetch(`/finance/accounts${qs(params)}`);
export const importFinanceGdtPresetApi = () =>
  apiFetch('/finance/accounts/import-gdt-preset', { method: 'POST' });
export const createFinanceAccountApi = (payload: Partial<FinanceAccount>) =>
  apiFetch('/finance/accounts', { method: 'POST', body: JSON.stringify(payload) });
export const updateFinanceAccountApi = (id: number, payload: Partial<FinanceAccount>) =>
  apiFetch(`/finance/accounts/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
export const deleteFinanceAccountApi = (id: number) =>
  apiFetch(`/finance/accounts/${id}`, { method: 'DELETE' });

export const getFinanceJournalsApi = (params?: { status?: string; from?: string; to?: string }) =>
  apiFetch(`/finance/journals${qs(params)}`);
export const createFinanceJournalApi = (payload: Record<string, unknown>) =>
  apiFetch('/finance/journals', { method: 'POST', body: JSON.stringify(payload) });
export const postFinanceJournalApi = (id: number) =>
  apiFetch(`/finance/journals/${id}/post`, { method: 'POST' });
export const reverseFinanceJournalApi = (id: number, reason: string) =>
  apiFetch(`/finance/journals/${id}/reverse`, { method: 'POST', body: JSON.stringify({ reason }) });

export const getFinanceSettingsApi = () => apiFetch('/finance/settings');
export const updateFinanceSettingsApi = (payload: Partial<FinanceSettings>) =>
  apiFetch('/finance/settings', { method: 'PUT', body: JSON.stringify(payload) });
export const getFinancePeriodsApi = (year?: number) => apiFetch(`/finance/periods${qs({ year })}`);
export const closeFinancePeriodApi = (year: number, month: number) =>
  apiFetch('/finance/periods/close', { method: 'POST', body: JSON.stringify({ year, month }) });
export const reopenFinancePeriodApi = (year: number, month: number) =>
  apiFetch('/finance/periods/reopen', { method: 'POST', body: JSON.stringify({ year, month }) });

// Phase 2: AR Invoices, AP Bills & Bank Statements
export const getFinanceInvoicesApi = (params?: { status?: string; q?: string }) =>
  apiFetch(`/finance/invoices${qs(params)}`);
export const createFinanceInvoiceApi = (payload: Record<string, unknown>) =>
  apiFetch('/finance/invoices', { method: 'POST', body: JSON.stringify(payload) });
export const updateFinanceInvoiceApi = (id: number, payload: Record<string, unknown>) =>
  apiFetch(`/finance/invoices/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
export const recordFinanceInvoicePaymentApi = (id: number, payload: Record<string, unknown>) =>
  apiFetch(`/finance/invoices/${id}/payment`, { method: 'POST', body: JSON.stringify(payload) });
export const getFinanceInvoiceAgingApi = (asOf?: string) =>
  apiFetch(`/finance/invoices/aging${qs({ as_of: asOf })}`);

export const getFinanceBillsApi = (params?: { status?: string }) =>
  apiFetch(`/finance/bills${qs(params)}`);
export const createFinanceBillApi = (payload: Record<string, unknown>) =>
  apiFetch('/finance/bills', { method: 'POST', body: JSON.stringify(payload) });
export const updateFinanceBillApi = (id: number, payload: Record<string, unknown>) =>
  apiFetch(`/finance/bills/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
export const recordFinanceBillPaymentApi = (id: number, payload: Record<string, unknown>) =>
  apiFetch(`/finance/bills/${id}/payment`, { method: 'POST', body: JSON.stringify(payload) });
export const batchPayFinanceBillsApi = (payload: { bill_ids: number[]; payment_date: string; account_code?: string }) =>
  apiFetch('/finance/bills/batch-pay', { method: 'POST', body: JSON.stringify(payload) });

export const getBankStatementsApi = (bankAccountId: number) =>
  apiFetch(`/finance/bank-accounts/${bankAccountId}/statements`);
export const importBankStatementApi = (bankAccountId: number, csvContent: string) =>
  apiFetch(`/finance/bank-accounts/${bankAccountId}/import-statement`, {
    method: 'POST',
    body: JSON.stringify({ csv_content: csvContent }),
  });
export const matchBankStatementApi = (lineId: number, payload: { status: string; journal_id?: number | null }) =>
  apiFetch(`/finance/statements/${lineId}/match`, { method: 'POST', body: JSON.stringify(payload) });

// Phase 3: Reports, FX & GDT Tax
export const getTrialBalanceApi = (params?: { from?: string; to?: string; outlet_id?: string | number }) =>
  apiFetch(`/finance/reports/trial-balance${qs(params)}`);
export const getPnlReportApi = (params?: { from?: string; to?: string; outlet_id?: string | number }) =>
  apiFetch(`/finance/reports/pnl${qs(params)}`);
export const getBalanceSheetApi = (params?: { as_of?: string; outlet_id?: string | number }) =>
  apiFetch(`/finance/reports/balance-sheet${qs(params)}`);
export const getCashFlowReportApi = (params?: { from?: string; to?: string }) =>
  apiFetch(`/finance/reports/cash-flow${qs(params)}`);
export const getGdtTaxReportApi = (period?: string) =>
  apiFetch(`/finance/reports/gdt-tax${qs({ period })}`);
export const revalueFinanceFxApi = (payload: Record<string, unknown>) =>
  apiFetch('/finance/fx/revalue', { method: 'POST', body: JSON.stringify(payload) });

// Phase 4 & 5: Integrations, Budgets, Fixed Assets, Approvals & Audit
export const getFinancePosShiftsApi = () => apiFetch('/finance/integrations/pos-shifts');
export const postFinancePosShiftApi = (shiftId: number) =>
  apiFetch('/finance/integrations/pos-shift-post', { method: 'POST', body: JSON.stringify({ shift_id: shiftId }) });
export const syncFinanceInventoryApi = () =>
  apiFetch('/finance/integrations/inventory-sync', { method: 'POST', body: JSON.stringify({}) });
export const postFinanceHrmPayrollApi = (payload: Record<string, unknown>) =>
  apiFetch('/finance/integrations/hrm-payroll-post', { method: 'POST', body: JSON.stringify(payload) });
export const getFinanceCostAllocationsApi = (sourceModule?: string) =>
  apiFetch(`/finance/integrations/meeting-costs${qs({ source_module: sourceModule })}`);
export const createFinanceCostAllocationApi = (payload: Record<string, unknown>) =>
  apiFetch('/finance/integrations/meeting-costs', { method: 'POST', body: JSON.stringify(payload) });
export const createInterbranchTransferApi = (payload: Record<string, unknown>) =>
  apiFetch('/finance/interbranch-transfer', { method: 'POST', body: JSON.stringify(payload) });

export const getFinanceBudgetsApi = (year?: number) => apiFetch(`/finance/budgets${qs({ year })}`);
export const createFinanceBudgetApi = (payload: Record<string, unknown>) =>
  apiFetch('/finance/budgets', { method: 'POST', body: JSON.stringify(payload) });
export const deleteFinanceBudgetApi = (id: number) =>
  apiFetch(`/finance/budgets/${id}`, { method: 'DELETE' });

export const getFinanceFixedAssetsApi = () => apiFetch('/finance/fixed-assets');
export const createFinanceFixedAssetApi = (payload: Record<string, unknown>) =>
  apiFetch('/finance/fixed-assets', { method: 'POST', body: JSON.stringify(payload) });
export const runFinanceDepreciationApi = (period: string) =>
  apiFetch('/finance/fixed-assets/run-depreciation', { method: 'POST', body: JSON.stringify({ period }) });

export const getFinanceApprovalsApi = (status?: string) => apiFetch(`/finance/approvals${qs({ status })}`);
export const approveFinanceRequestApi = (id: number, reviewNotes?: string) =>
  apiFetch(`/finance/approvals/${id}/approve`, { method: 'PATCH', body: JSON.stringify({ review_notes: reviewNotes }) });
export const rejectFinanceRequestApi = (id: number, reviewNotes?: string) =>
  apiFetch(`/finance/approvals/${id}/reject`, { method: 'PATCH', body: JSON.stringify({ review_notes: reviewNotes }) });
export const getFinanceAuditLogsApi = () => apiFetch('/finance/audit-logs');

// Authenticated Blob Downloads via apiFetchRaw
export async function downloadFinanceFileApi(endpoint: string, filename: string): Promise<void> {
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

export async function openFinanceHtmlPreviewApi(endpoint: string): Promise<void> {
  const res = await apiFetchRaw(endpoint);
  if (!res.ok) throw new Error(`Preview failed (${res.status})`);
  const html = await res.text();
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener,noreferrer');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
