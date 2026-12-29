/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Financial Suite Redesign
 */

'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { Download, Loader2, Plus, Trash2, RefreshCw } from 'lucide-react';
import { useTranslation, useConfirm, useToast } from '@/components/common';
import {
  getTrialBalanceApi,
  getPnlReportApi,
  getBalanceSheetApi,
  getCashFlowReportApi,
  getGdtTaxReportApi,
  getFinanceBudgetsApi,
  createFinanceBudgetApi,
  deleteFinanceBudgetApi,
  getFinanceAccountsApi,
  revalueFinanceFxApi,
  downloadFinanceFileApi,
  type FinanceAccount,
  type FinanceBudget,
} from '@/lib/api/finance';

interface ReportAccountRow {
  id: number;
  code: string;
  name: string;
  name_km?: string | null;
  type?: string;
  normal_balance?: string;
  total_debit: number;
  total_credit: number;
  balance: number;
  signed_balance?: number;
}

interface TrialBalanceReport {
  rows: ReportAccountRow[];
  total_debit: number;
  total_credit: number;
  is_balanced: boolean;
}

interface PnlReport {
  from: string;
  to: string;
  revenue: ReportAccountRow[];
  expenses: ReportAccountRow[];
  total_revenue: number;
  total_expenses: number;
  net_income: number;
}

interface BalanceSheetReport {
  as_of: string;
  assets: ReportAccountRow[];
  liabilities: ReportAccountRow[];
  equity: ReportAccountRow[];
  current_net_income: number;
  total_assets: number;
  total_liabilities: number;
  total_equity: number;
  is_balanced?: boolean;
}

interface CashFlowSourceRow {
  source_type: string;
  inflow: number;
  outflow: number;
}

interface CashFlowReport {
  from: string;
  to: string;
  by_source: CashFlowSourceRow[];
  total_inflow: number;
  total_outflow: number;
  net_cash_change: number;
}

interface GdtTaxReport {
  period: string;
  from?: string;
  to?: string;
  exchange_rate_khr?: number;
  vat_rate?: number;
  ptoi_rate?: number;
  taxable_sales_usd: number;
  output_vat_usd: number;
  input_vat_usd: number;
  net_vat_payable_usd: number;
  ptoi_payable_usd: number;
  wht_salary_tax_usd: number;
  total_tax_due_usd: number;
  total_tax_due_khr: number;
}

const VALID_TABS = ['tb', 'pnl', 'bs', 'cf', 'tax', 'budgets', 'fx'] as const;
type ReportTab = (typeof VALID_TABS)[number];

export function FinanceReportsHubView() {
  const { translateText, language } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();
  const searchParams = useSearchParams();
  const urlTabParam = searchParams?.get('tab') as ReportTab | null;
  const lastTabParamRef = useRef<string | null>(urlTabParam);
  const [tab, setTab] = useState<ReportTab>(() =>
    urlTabParam && VALID_TABS.includes(urlTabParam) ? urlTabParam : 'tb'
  );

  useEffect(() => {
    if (urlTabParam && VALID_TABS.includes(urlTabParam) && urlTabParam !== lastTabParamRef.current) {
      lastTabParamRef.current = urlTabParam;
      setTab(urlTabParam);
    } else if (!urlTabParam) {
      lastTabParamRef.current = null;
    }
  }, [urlTabParam]);

  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7));
  const [from, setFrom] = useState(() => `${new Date().toISOString().slice(0, 7)}-01`);
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [outletId, setOutletId] = useState('');
  const [debouncedOutletId, setDebouncedOutletId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tb, setTb] = useState<TrialBalanceReport | null>(null);
  const [pnl, setPnl] = useState<PnlReport | null>(null);
  const [bs, setBs] = useState<BalanceSheetReport | null>(null);
  const [cf, setCf] = useState<CashFlowReport | null>(null);
  const [tax, setTax] = useState<GdtTaxReport | null>(null);
  const [budgets, setBudgets] = useState<FinanceBudget[]>([]);
  const [accounts, setAccounts] = useState<FinanceAccount[]>([]);
  const [budgetForm, setBudgetForm] = useState({ account_id: '', budget_amount: '', notes: '' });
  const [fxForm, setFxForm] = useState({ new_rate_khr: '4100', khr_balance_amount: '', entry_date: new Date().toISOString().slice(0, 10) });

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedOutletId(outletId), 300);
    return () => clearTimeout(timer);
  }, [outletId]);

  const getValidatedOutletId = (raw: string): string | undefined => {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    const num = Number(trimmed);
    if (!Number.isInteger(num) || num < 1) return undefined;
    return String(num);
  };

  const loadTab = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const outletParam = getValidatedOutletId(debouncedOutletId);
      if (tab === 'tb') setTb(((await getTrialBalanceApi({ from, to, outlet_id: outletParam }))?.data as TrialBalanceReport | undefined) ?? null);
      if (tab === 'pnl') setPnl(((await getPnlReportApi({ from, to, outlet_id: outletParam }))?.data as PnlReport | undefined) ?? null);
      if (tab === 'bs') setBs(((await getBalanceSheetApi({ as_of: to, outlet_id: outletParam }))?.data as BalanceSheetReport | undefined) ?? null);
      if (tab === 'cf') setCf(((await getCashFlowReportApi({ from, to }))?.data as CashFlowReport | undefined) ?? null);
      if (tab === 'tax') setTax(((await getGdtTaxReportApi(period))?.data as GdtTaxReport | undefined) ?? null);
      if (tab === 'budgets') {
        const [bRes, aRes] = await Promise.all([getFinanceBudgetsApi(Number(period.slice(0, 4))), getFinanceAccountsApi()]);
        setBudgets(Array.isArray(bRes?.data) ? bRes.data : []);
        setAccounts(Array.isArray(aRes?.data) ? aRes.data : []);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load financial report.'));
    } finally {
      setLoading(false);
    }
  }, [tab, from, to, period, debouncedOutletId, translateText]);

  useEffect(() => {
    void loadTab();
  }, [loadTab]);

  const handleExport = async () => {
    setError(null);
    const trimmedOutlet = debouncedOutletId.trim();
    const validOutlet = getValidatedOutletId(trimmedOutlet);
    if (trimmedOutlet && !validOutlet) {
      toast.error(translateText('Please enter a valid positive outlet ID.'));
      return;
    }
    const outParam = validOutlet ? `&outlet_id=${encodeURIComponent(validOutlet)}` : '';
    try {
      if (tab === 'tb') await downloadFinanceFileApi(`/finance/reports/trial-balance?format=csv&from=${from}&to=${to}${outParam}`, 'trial-balance.csv');
      if (tab === 'pnl') await downloadFinanceFileApi(`/finance/reports/pnl?format=csv&from=${from}&to=${to}${outParam}`, `pnl-${from}-to-${to}.csv`);
      if (tab === 'bs') await downloadFinanceFileApi(`/finance/reports/balance-sheet?format=csv&as_of=${to}${outParam}`, `balance-sheet-${to}.csv`);
      if (tab === 'tax') await downloadFinanceFileApi(`/finance/reports/gdt-tax/csv?period=${period}`, `gdt-tax-${period}.csv`);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : translateText('CSV export failed.');
      setError(msg);
      toast.error(msg);
    }
  };

  const handleAddBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createFinanceBudgetApi({
        account_id: Number(budgetForm.account_id),
        year: Number(period.slice(0, 4)),
        budget_amount: Number(budgetForm.budget_amount),
        notes: budgetForm.notes || undefined,
      });
      setBudgetForm({ account_id: '', budget_amount: '', notes: '' });
      toast.success(translateText('Budget saved.'));
      await loadTab();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : translateText('Failed to save budget.');
      setError(msg);
      toast.error(msg);
    }
  };

  const handleDeleteBudget = async (id: number) => {
    const ok = await confirm({
      title: translateText('Delete Budget?'),
      description: translateText('Are you sure you want to delete this budget entry?'),
      variant: 'danger',
      confirmText: translateText('Delete'),
      cancelText: translateText('Cancel'),
    });
    if (!ok) return;

    setError(null);
    try {
      await deleteFinanceBudgetApi(id);
      toast.success(translateText('Budget deleted.'));
      await loadTab();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to delete budget.');
      setError(msg);
      toast.error(msg);
    }
  };

  const handleRevalueFx = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await revalueFinanceFxApi({
        new_rate_khr: Number(fxForm.new_rate_khr),
        khr_balance_amount: Number(fxForm.khr_balance_amount),
        entry_date: fxForm.entry_date,
      });
      toast.success(`${translateText('FX Revaluation posted')}: $${Number(res?.data?.variance_usd ?? res?.variance_usd ?? 0).toFixed(2)}`);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : translateText('FX revaluation failed.');
      setError(msg);
      toast.error(msg);
    }
  };

  const accLabel = (r: {
    code?: string;
    account_code?: string;
    name?: string;
    account_name?: string;
    name_km?: string | null;
    account_name_km?: string | null;
  }) => {
    const code = r.code || r.account_code || '';
    const km = r.name_km || r.account_name_km;
    const en = r.name || r.account_name || '';
    return `${code} - ${language === 'km' && km ? km : en}`;
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            ['tb', 'Trial Balance'],
            ['pnl', 'Profit & Loss'],
            ['bs', 'Balance Sheet'],
            ['cf', 'Cash Flow'],
            ['tax', 'GDT Tax Return'],
            ['budgets', 'Budgets vs Actual'],
            ['fx', 'FX Revaluation'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key as ReportTab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                tab === key
                  ? 'bg-brand text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {translateText(label)}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['tb', 'pnl', 'cf'].includes(tab) && (
            <>
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="px-2 py-1 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
              />
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="px-2 py-1 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
              />
            </>
          )}
          {tab === 'bs' && (
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="px-2 py-1 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
            />
          )}
          {['tb', 'pnl', 'bs'].includes(tab) && (
            <input
              type="number"
              min={1}
              inputMode="numeric"
              placeholder={translateText('Outlet ID')}
              value={outletId}
              onChange={(e) => setOutletId(e.target.value)}
              className="w-24 px-2 py-1 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
            />
          )}
          {['tax', 'budgets'].includes(tab) && (
            <input
              type="month"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="px-2 py-1 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
            />
          )}
          {['tb', 'pnl', 'bs', 'tax'].includes(tab) && (
            <button
              type="button"
              onClick={handleExport}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              {translateText('Export CSV')}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          {error}
        </div>
      )}

      {loading && (
        <div className="py-10 text-center">
          <Loader2 className="w-5 h-5 animate-spin mx-auto text-brand" />
        </div>
      )}

      {!loading && tab === 'tb' && tb && (
        <div className="space-y-2 overflow-x-auto">
          <div className="flex justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
            <span className="font-mono tabular-nums">
              {translateText('Total Debit')}: ${Number(tb.total_debit).toFixed(2)} | {translateText('Total Credit')}: ${Number(tb.total_credit).toFixed(2)}
            </span>
            <span className={tb.is_balanced ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
              {translateText(tb.is_balanced ? 'Balanced' : 'Unbalanced')}
            </span>
          </div>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2 text-left font-bold uppercase">{translateText('Account')}</th>
                <th className="px-3 py-2 text-right font-bold uppercase">{translateText('Debit')}</th>
                <th className="px-3 py-2 text-right font-bold uppercase">{translateText('Credit')}</th>
                <th className="px-3 py-2 text-right font-bold uppercase">{translateText('Balance')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(tb.rows || []).map((r: ReportAccountRow) => (
                <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="px-3 py-1.5 font-medium text-slate-800 dark:text-slate-200">{accLabel(r)}</td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">${Number(r.total_debit).toFixed(2)}</td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">${Number(r.total_credit).toFixed(2)}</td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">${Number(r.balance).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && tab === 'pnl' && pnl && (
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800/60">
              <p className="text-slate-500 dark:text-slate-400 font-bold">{translateText('Total Revenue')}</p>
              <p className="text-lg font-black font-mono tabular-nums text-emerald-700 dark:text-emerald-400">${Number(pnl.total_revenue).toFixed(2)}</p>
            </div>
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-800/60">
              <p className="text-slate-500 dark:text-slate-400 font-bold">{translateText('Total Expenses')}</p>
              <p className="text-lg font-black font-mono tabular-nums text-rose-700 dark:text-rose-400">${Number(pnl.total_expenses).toFixed(2)}</p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-900 dark:bg-slate-800 text-white border border-slate-800 dark:border-slate-700">
              <p className="text-slate-300 font-bold">{translateText('Net Income')}</p>
              <p className="text-lg font-black font-mono tabular-nums">${Number(pnl.net_income).toFixed(2)}</p>
            </div>
          </div>
          <table className="w-full">
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(pnl.revenue || []).map((r: ReportAccountRow) => (
                <tr key={r.id}>
                  <td className="py-1.5 text-slate-800 dark:text-slate-200">{accLabel(r)}</td>
                  <td className="py-1.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">${Number(r.balance).toFixed(2)}</td>
                </tr>
              ))}
              {(pnl.expenses || []).map((r: ReportAccountRow) => (
                <tr key={r.id}>
                  <td className="py-1.5 text-slate-800 dark:text-slate-200">{accLabel(r)}</td>
                  <td className="py-1.5 text-right font-mono tabular-nums text-rose-700 dark:text-rose-400">(${Number(r.balance).toFixed(2)})</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && tab === 'bs' && bs && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
            <h4 className="font-extrabold mb-2 flex justify-between text-slate-900 dark:text-slate-100">
              <span>{translateText('Assets')}</span>
              <span className="font-mono tabular-nums">${Number(bs.total_assets).toFixed(2)}</span>
            </h4>
            {(bs.assets || []).map((r: ReportAccountRow) => (
              <div key={r.id} className="flex justify-between py-1 border-b border-slate-200/60 dark:border-slate-700/60 text-slate-700 dark:text-slate-300">
                <span>{accLabel(r)}</span>
                <span className="font-mono tabular-nums">${Number(r.balance).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
            <h4 className="font-extrabold mb-2 flex justify-between text-slate-900 dark:text-slate-100">
              <span>{translateText('Liabilities & Equity')}</span>
              <span className="font-mono tabular-nums">${Number(bs.total_liabilities + bs.total_equity).toFixed(2)}</span>
            </h4>
            {(bs.liabilities || []).map((r: ReportAccountRow) => (
              <div key={r.id} className="flex justify-between py-1 border-b border-slate-200/60 dark:border-slate-700/60 text-slate-700 dark:text-slate-300">
                <span>{accLabel(r)}</span>
                <span className="font-mono tabular-nums">${Number(r.balance).toFixed(2)}</span>
              </div>
            ))}
            {(bs.equity || []).map((r: ReportAccountRow) => (
              <div key={r.id} className="flex justify-between py-1 border-b border-slate-200/60 dark:border-slate-700/60 text-slate-700 dark:text-slate-300">
                <span>{accLabel(r)}</span>
                <span className="font-mono tabular-nums">${Number(r.balance).toFixed(2)}</span>
              </div>
            ))}
            <div className="flex justify-between py-1 font-bold text-slate-900 dark:text-slate-100">
              <span>{translateText('Current Net Income')}</span>
              <span className="font-mono tabular-nums">${Number(bs.current_net_income).toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}

      {!loading && tab === 'cf' && cf && (
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800/60">
              <p className="text-slate-500 dark:text-slate-400 font-bold">{translateText('Total Cash Inflow')}</p>
              <p className="text-lg font-black font-mono tabular-nums text-emerald-700 dark:text-emerald-400">${Number(cf.total_inflow ?? 0).toFixed(2)}</p>
            </div>
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-800/60">
              <p className="text-slate-500 dark:text-slate-400 font-bold">{translateText('Total Cash Outflow')}</p>
              <p className="text-lg font-black font-mono tabular-nums text-rose-700 dark:text-rose-400">${Number(cf.total_outflow ?? 0).toFixed(2)}</p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-900 dark:bg-slate-800 text-white border border-slate-800 dark:border-slate-700">
              <p className="text-slate-300 font-bold">{translateText('Net Cash Change')}</p>
              <p className="text-lg font-black font-mono tabular-nums">${Number(cf.net_cash_change ?? 0).toFixed(2)}</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2 text-left font-bold uppercase">{translateText('Source')}</th>
                  <th className="px-3 py-2 text-right font-bold uppercase">{translateText('Inflow')}</th>
                  <th className="px-3 py-2 text-right font-bold uppercase">{translateText('Outflow')}</th>
                  <th className="px-3 py-2 text-right font-bold uppercase">{translateText('Net Cash')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(cf.by_source || []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400 dark:text-slate-500">
                      {translateText('No cash movements recorded in this period.')}
                    </td>
                  </tr>
                ) : (
                  (cf.by_source || []).map((row: CashFlowSourceRow) => {
                    const inflow = Number(row.inflow ?? 0);
                    const outflow = Number(row.outflow ?? 0);
                    const net = inflow - outflow;
                    return (
                      <tr key={row.source_type} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-3 py-1.5 font-medium capitalize text-slate-800 dark:text-slate-200">{translateText(row.source_type)}</td>
                        <td className="px-3 py-1.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">${inflow.toFixed(2)}</td>
                        <td className="px-3 py-1.5 text-right font-mono tabular-nums text-rose-700 dark:text-rose-400">${outflow.toFixed(2)}</td>
                        <td
                          className={`px-3 py-1.5 text-right font-mono tabular-nums font-bold ${
                            net >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          ${net.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && tab === 'tax' && tax && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          {[
            [translateText('Taxable Sales'), `$${Number(tax.taxable_sales_usd).toFixed(2)}`],
            [translateText('Output VAT'), `$${Number(tax.output_vat_usd).toFixed(2)}`],
            [translateText('Input VAT Credit'), `$${Number(tax.input_vat_usd).toFixed(2)}`],
            [translateText('Net VAT Payable'), `$${Number(tax.net_vat_payable_usd).toFixed(2)}`],
            [`${translateText('PToI')} (${Number(tax.ptoi_rate ?? 1)}%)`, `$${Number(tax.ptoi_payable_usd).toFixed(2)}`],
            [translateText('WHT / Salary Tax'), `$${Number(tax.wht_salary_tax_usd).toFixed(2)}`],
            [translateText('Total Tax Due (USD)'), `$${Number(tax.total_tax_due_usd).toFixed(2)}`],
            [translateText('Total Tax Due (KHR)'), `${Number(tax.total_tax_due_khr).toLocaleString()} KHR`],
          ].map(([k, v]) => (
            <div key={k} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
              <p className="text-slate-500 dark:text-slate-400 font-bold">{k}</p>
              <p className="text-base font-black font-mono tabular-nums text-slate-900 dark:text-slate-100">{v}</p>
            </div>
          ))}
        </div>
      )}

      {!loading && tab === 'budgets' && (
        <div className="space-y-3">
          <form onSubmit={handleAddBudget} className="grid grid-cols-1 md:grid-cols-4 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
            <select
              required
              value={budgetForm.account_id}
              onChange={(e) => setBudgetForm({ ...budgetForm, account_id: e.target.value })}
              className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              <option value="">{translateText('Select Account')}</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {accLabel(a)}
                </option>
              ))}
            </select>
            <input
              required
              type="number"
              step="0.01"
              min={0}
              placeholder={translateText('Budget Amount')}
              value={budgetForm.budget_amount}
              onChange={(e) => setBudgetForm({ ...budgetForm, budget_amount: e.target.value })}
              className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
            <input
              placeholder={translateText('Notes')}
              value={budgetForm.notes}
              onChange={(e) => setBudgetForm({ ...budgetForm, notes: e.target.value })}
              className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              {translateText('Add Budget')}
            </button>
          </form>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2 text-left font-bold uppercase">{translateText('Account')}</th>
                  <th className="px-3 py-2 text-right font-bold uppercase">{translateText('Budget')}</th>
                  <th className="px-3 py-2 text-right font-bold uppercase">{translateText('Actual')}</th>
                  <th className="px-3 py-2 text-right font-bold uppercase">{translateText('Variance')}</th>
                  <th className="px-3 py-2 text-right font-bold uppercase">{translateText('Used %')}</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {budgets.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">{accLabel(b)}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">${Number(b.budget_amount).toFixed(2)}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">${Number(b.actual_amount).toFixed(2)}</td>
                    <td
                      className={`px-3 py-2 text-right font-mono tabular-nums font-bold ${
                        b.variance < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      ${Number(b.variance).toFixed(2)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">{b.utilization_pct}%</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteBudget(b.id)}
                        className="text-rose-500 hover:text-rose-700 dark:hover:text-rose-400 p-1 cursor-pointer transition-colors"
                        title={translateText('Delete')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && tab === 'fx' && (
        <form onSubmit={handleRevalueFx} className="grid grid-cols-1 md:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 max-w-3xl">
          <input
            required
            type="number"
            step="0.01"
            min={100}
            placeholder={translateText('New Rate (KHR/USD)')}
            value={fxForm.new_rate_khr}
            onChange={(e) => setFxForm({ ...fxForm, new_rate_khr: e.target.value })}
            className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
          <input
            required
            type="number"
            step="0.01"
            placeholder={translateText('KHR Balance Amount')}
            value={fxForm.khr_balance_amount}
            onChange={(e) => setFxForm({ ...fxForm, khr_balance_amount: e.target.value })}
            className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
          <input
            required
            type="date"
            value={fxForm.entry_date}
            onChange={(e) => setFxForm({ ...fxForm, entry_date: e.target.value })}
            className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white flex items-center justify-center gap-1 cursor-pointer transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {translateText('Post FX Revaluation')}
          </button>
        </form>
      )}
    </div>
  );
}
