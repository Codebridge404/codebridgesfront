/**
 * Author: Antigravity Team
 * Date: 2026-12-17
 * Task: Financial-Phase-3-5 - Bilingual Financial Statements (#9), FX (#11), Budgets (#19) & GDT Tax (#21)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Download, Loader2, Plus, Trash2, RefreshCw } from 'lucide-react';
import { useTranslation } from '@/components/common';
import {
  getTrialBalanceApi,
  getPnlReportApi,
  getBalanceSheetApi,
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

export function FinanceReportsHubView() {
  const { translateText, language } = useTranslation();
  const [tab, setTab] = useState<'tb' | 'pnl' | 'bs' | 'tax' | 'budgets' | 'fx'>('tb');
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7));
  const [from, setFrom] = useState(() => `${new Date().toISOString().slice(0, 7)}-01`);
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [outletId, setOutletId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [tb, setTb] = useState<any>(null);
  const [pnl, setPnl] = useState<any>(null);
  const [bs, setBs] = useState<any>(null);
  const [tax, setTax] = useState<any>(null);
  const [budgets, setBudgets] = useState<FinanceBudget[]>([]);
  const [accounts, setAccounts] = useState<FinanceAccount[]>([]);
  const [budgetForm, setBudgetForm] = useState({ account_id: '', budget_amount: '', notes: '' });
  const [fxForm, setFxForm] = useState({ new_rate_khr: '4100', khr_balance_amount: '', entry_date: new Date().toISOString().slice(0, 10) });

  const loadTab = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (tab === 'tb') setTb((await getTrialBalanceApi({ from, to, outlet_id: outletId || undefined }))?.data);
      if (tab === 'pnl') setPnl((await getPnlReportApi({ from, to, outlet_id: outletId || undefined }))?.data);
      if (tab === 'bs') setBs((await getBalanceSheetApi({ as_of: to, outlet_id: outletId || undefined }))?.data);
      if (tab === 'tax') setTax((await getGdtTaxReportApi(period))?.data);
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
  }, [tab, from, to, period, outletId, translateText]);

  useEffect(() => {
    void loadTab();
  }, [loadTab]);

  const handleExport = async () => {
    setError(null);
    try {
      if (tab === 'tb') await downloadFinanceFileApi(`/finance/reports/trial-balance?format=csv&from=${from}&to=${to}`, 'trial-balance.csv');
      if (tab === 'pnl') await downloadFinanceFileApi(`/finance/reports/pnl?format=csv&from=${from}&to=${to}`, `pnl-${from}-to-${to}.csv`);
      if (tab === 'bs') await downloadFinanceFileApi(`/finance/reports/balance-sheet?format=csv&as_of=${to}`, `balance-sheet-${to}.csv`);
      if (tab === 'tax') await downloadFinanceFileApi(`/finance/reports/gdt-tax/csv?period=${period}`, `gdt-tax-${period}.csv`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('CSV export failed.'));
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
      setNotice(translateText('Budget saved.'));
      await loadTab();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to save budget.'));
    }
  };

  const handleRevalueFx = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const res = await revalueFinanceFxApi({
        new_rate_khr: Number(fxForm.new_rate_khr),
        khr_balance_amount: Number(fxForm.khr_balance_amount),
        entry_date: fxForm.entry_date,
      });
      setNotice(`${translateText('FX Revaluation posted')}: $${Number(res?.data?.variance_usd ?? res?.variance_usd ?? 0).toFixed(2)}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('FX revaluation failed.'));
    }
  };

  const accLabel = (r: { code?: string; account_code?: string; name?: string; account_name?: string; name_km?: string | null; account_name_km?: string | null }) => {
    const code = r.code || r.account_code || '';
    const km = r.name_km || r.account_name_km;
    const en = r.name || r.account_name || '';
    return `${code} - ${language === 'km' && km ? km : en}`;
  };

  return (
    <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            ['tb', 'Trial Balance'],
            ['pnl', 'Profit & Loss'],
            ['bs', 'Balance Sheet'],
            ['tax', 'GDT Tax Return'],
            ['budgets', 'Budgets vs Actual'],
            ['fx', 'FX Revaluation'],
          ].map(([key, label]) => (
            <button key={key} type="button" onClick={() => setTab(key as typeof tab)} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${tab === key ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600'}`}>
              {translateText(label)}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['tb', 'pnl'].includes(tab) && (
            <>
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="px-2 py-1 text-xs border rounded-xl" />
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="px-2 py-1 text-xs border rounded-xl" />
            </>
          )}
          {tab === 'bs' && <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="px-2 py-1 text-xs border rounded-xl" />}
          {['tb', 'pnl', 'bs'].includes(tab) && (
            <input placeholder={translateText('Outlet ID')} value={outletId} onChange={(e) => setOutletId(e.target.value)} className="w-24 px-2 py-1 text-xs border rounded-xl" />
          )}
          {['tax', 'budgets'].includes(tab) && <input type="month" value={period} onChange={(e) => setPeriod(e.target.value)} className="px-2 py-1 text-xs border rounded-xl" />}
          {['tb', 'pnl', 'bs', 'tax'].includes(tab) && (
            <button type="button" onClick={handleExport} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white flex items-center gap-1">
              <Download className="w-3.5 h-3.5" />{translateText('Export CSV')}
            </button>
          )}
        </div>
      </div>

      {error && <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}
      {notice && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">{notice}</div>}

      {loading && <div className="py-10 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto text-brand" /></div>}

      {!loading && tab === 'tb' && tb && (
        <div className="space-y-2 overflow-x-auto">
          <div className="flex justify-between text-xs font-bold">
            <span>{translateText('Total Debit')}: ${Number(tb.total_debit).toFixed(2)} | {translateText('Total Credit')}: ${Number(tb.total_credit).toFixed(2)}</span>
            <span className={tb.is_balanced ? 'text-emerald-600' : 'text-rose-600'}>{translateText(tb.is_balanced ? 'Balanced' : 'Unbalanced')}</span>
          </div>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b"><tr><th className="px-3 py-2 text-left">{translateText('Account')}</th><th className="px-3 py-2 text-right">{translateText('Debit')}</th><th className="px-3 py-2 text-right">{translateText('Credit')}</th><th className="px-3 py-2 text-right">{translateText('Balance')}</th></tr></thead>
            <tbody className="divide-y">
              {(tb.rows || []).map((r: any) => (
                <tr key={r.id}><td className="px-3 py-1.5 font-medium">{accLabel(r)}</td><td className="px-3 py-1.5 text-right font-mono">${Number(r.total_debit).toFixed(2)}</td><td className="px-3 py-1.5 text-right font-mono">${Number(r.total_credit).toFixed(2)}</td><td className="px-3 py-1.5 text-right font-mono font-bold">${Number(r.balance).toFixed(2)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && tab === 'pnl' && pnl && (
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100"><p className="text-slate-500 font-bold">{translateText('Total Revenue')}</p><p className="text-lg font-black font-mono text-emerald-700">${Number(pnl.total_revenue).toFixed(2)}</p></div>
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-100"><p className="text-slate-500 font-bold">{translateText('Total Expenses')}</p><p className="text-lg font-black font-mono text-rose-700">${Number(pnl.total_expenses).toFixed(2)}</p></div>
            <div className="p-3 rounded-2xl bg-slate-900 text-white"><p className="text-slate-300 font-bold">{translateText('Net Income')}</p><p className="text-lg font-black font-mono">${Number(pnl.net_income).toFixed(2)}</p></div>
          </div>
          <table className="w-full"><tbody className="divide-y">
            {(pnl.revenue || []).map((r: any) => <tr key={r.id}><td className="py-1.5">{accLabel(r)}</td><td className="py-1.5 text-right font-mono text-emerald-700">${Number(r.balance).toFixed(2)}</td></tr>)}
            {(pnl.expenses || []).map((r: any) => <tr key={r.id}><td className="py-1.5">{accLabel(r)}</td><td className="py-1.5 text-right font-mono text-rose-700">(${Number(r.balance).toFixed(2)})</td></tr>)}
          </tbody></table>
        </div>
      )}

      {!loading && tab === 'bs' && bs && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3 rounded-2xl bg-slate-50 border">
            <h4 className="font-extrabold mb-2 flex justify-between"><span>{translateText('Assets')}</span><span className="font-mono">${Number(bs.total_assets).toFixed(2)}</span></h4>
            {(bs.assets || []).map((r: any) => <div key={r.id} className="flex justify-between py-1 border-b border-slate-200/60"><span>{accLabel(r)}</span><span className="font-mono">${Number(r.balance).toFixed(2)}</span></div>)}
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 border">
            <h4 className="font-extrabold mb-2 flex justify-between"><span>{translateText('Liabilities & Equity')}</span><span className="font-mono">${Number(bs.total_liabilities + bs.total_equity).toFixed(2)}</span></h4>
            {(bs.liabilities || []).map((r: any) => <div key={r.id} className="flex justify-between py-1 border-b border-slate-200/60"><span>{accLabel(r)}</span><span className="font-mono">${Number(r.balance).toFixed(2)}</span></div>)}
            {(bs.equity || []).map((r: any) => <div key={r.id} className="flex justify-between py-1 border-b border-slate-200/60"><span>{accLabel(r)}</span><span className="font-mono">${Number(r.balance).toFixed(2)}</span></div>)}
            <div className="flex justify-between py-1 font-bold"><span>{translateText('Current Net Income')}</span><span className="font-mono">${Number(bs.current_net_income).toFixed(2)}</span></div>
          </div>
        </div>
      )}

      {!loading && tab === 'tax' && tax && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          {[
            ['Taxable Sales', `$${Number(tax.taxable_sales_usd).toFixed(2)}`],
            ['Output VAT', `$${Number(tax.output_vat_usd).toFixed(2)}`],
            ['Input VAT Credit', `$${Number(tax.input_vat_usd).toFixed(2)}`],
            ['Net VAT Payable', `$${Number(tax.net_vat_payable_usd).toFixed(2)}`],
            ['PToI (1%)', `$${Number(tax.ptoi_payable_usd).toFixed(2)}`],
            ['WHT / Salary Tax', `$${Number(tax.wht_salary_tax_usd).toFixed(2)}`],
            ['Total Tax Due (USD)', `$${Number(tax.total_tax_due_usd).toFixed(2)}`],
            ['Total Tax Due (KHR)', `${Number(tax.total_tax_due_khr).toLocaleString()} KHR`],
          ].map(([k, v]) => (
            <div key={k} className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-slate-500 font-bold">{translateText(k)}</p>
              <p className="text-base font-black font-mono text-slate-900">{v}</p>
            </div>
          ))}
        </div>
      )}

      {!loading && tab === 'budgets' && (
        <div className="space-y-3">
          <form onSubmit={handleAddBudget} className="grid grid-cols-1 md:grid-cols-4 gap-2 p-3 rounded-2xl bg-slate-50 border">
            <select required value={budgetForm.account_id} onChange={(e) => setBudgetForm({ ...budgetForm, account_id: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white">
              <option value="">{translateText('Select Account')}</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
            </select>
            <input required type="number" step="0.01" placeholder={translateText('Budget Amount')} value={budgetForm.budget_amount} onChange={(e) => setBudgetForm({ ...budgetForm, budget_amount: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white" />
            <input placeholder={translateText('Notes')} value={budgetForm.notes} onChange={(e) => setBudgetForm({ ...budgetForm, notes: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white" />
            <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white flex items-center justify-center gap-1"><Plus className="w-3.5 h-3.5" />{translateText('Add Budget')}</button>
          </form>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b"><tr><th className="px-3 py-2 text-left">{translateText('Account')}</th><th className="px-3 py-2 text-right">{translateText('Budget')}</th><th className="px-3 py-2 text-right">{translateText('Actual')}</th><th className="px-3 py-2 text-right">{translateText('Variance')}</th><th className="px-3 py-2 text-right">{translateText('Used %')}</th><th className="px-3 py-2" /></tr></thead>
            <tbody className="divide-y">
              {budgets.map((b) => (
                <tr key={b.id}>
                  <td className="px-3 py-2 font-medium">{accLabel(b)}</td>
                  <td className="px-3 py-2 text-right font-mono">${Number(b.budget_amount).toFixed(2)}</td>
                  <td className="px-3 py-2 text-right font-mono">${Number(b.actual_amount).toFixed(2)}</td>
                  <td className={`px-3 py-2 text-right font-mono font-bold ${b.variance < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>${Number(b.variance).toFixed(2)}</td>
                  <td className="px-3 py-2 text-right font-mono">{b.utilization_pct}%</td>
                  <td className="px-3 py-2 text-right"><button type="button" onClick={async () => { await deleteFinanceBudgetApi(b.id); await loadTab(); }} className="text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && tab === 'fx' && (
        <form onSubmit={handleRevalueFx} className="grid grid-cols-1 md:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 border max-w-3xl">
          <input required type="number" step="0.01" placeholder={translateText('New Rate (KHR/USD)')} value={fxForm.new_rate_khr} onChange={(e) => setFxForm({ ...fxForm, new_rate_khr: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
          <input required type="number" step="0.01" placeholder={translateText('KHR Balance Amount')} value={fxForm.khr_balance_amount} onChange={(e) => setFxForm({ ...fxForm, khr_balance_amount: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
          <input required type="date" value={fxForm.entry_date} onChange={(e) => setFxForm({ ...fxForm, entry_date: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
          <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white flex items-center justify-center gap-1"><RefreshCw className="w-3.5 h-3.5" />{translateText('Post FX Revaluation')}</button>
        </form>
      )}
    </div>
  );
}
