/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Financial Suite Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { FileText, Plus, RefreshCw, CheckCircle2, DollarSign, Users, Loader2, X } from 'lucide-react';
import { useTranslation, useToast } from '@/components/common';
import { Portal } from '@/components/ui/Portal';
import {
  getFinanceBillsApi,
  createFinanceBillApi,
  updateFinanceBillApi,
  recordFinanceBillPaymentApi,
  batchPayFinanceBillsApi,
  syncFinanceInventoryApi,
  postFinanceHrmPayrollApi,
  type FinanceBill,
} from '@/lib/api/finance';

export function FinanceBillsView() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [subTab, setSubTab] = useState<'bills' | 'payroll'>('bills');
  const [bills, setBills] = useState<FinanceBill[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [payTarget, setPayTarget] = useState<FinanceBill | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [paying, setPaying] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    supplier_name: '',
    bill_date: new Date().toISOString().slice(0, 10),
    due_date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    description: '',
    amount: '',
    tax_total: '0',
  });

  const [payroll, setPayroll] = useState({
    reference: `PAY-${new Date().toISOString().slice(0, 7)}`,
    label: '',
    entry_date: new Date().toISOString().slice(0, 10),
    total_gross: '',
    total_net: '',
    total_tax: '0',
    total_nssf_employer: '0',
  });

  useEffect(() => {
    if (!payTarget) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !paying) setPayTarget(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [payTarget, paying]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getFinanceBillsApi();
      const list: FinanceBill[] = Array.isArray(res?.data) ? res.data : [];
      setBills(list);
      const payableIds = new Set(list.filter((b) => ['approved', 'partial'].includes(b.status)).map((b) => b.id));
      setSelectedIds((prev) => prev.filter((id) => payableIds.has(id)));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load vendor bills.'));
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createFinanceBillApi({
        supplier_name: form.supplier_name,
        bill_date: form.bill_date,
        due_date: form.due_date,
        tax_total: Number(form.tax_total || 0),
        lines: [{ description: form.description, quantity: 1, unit_price: Number(form.amount || 0) }],
      });
      setShowForm(false);
      setForm({ ...form, supplier_name: '', description: '', amount: '', tax_total: '0' });
      toast.success(translateText('Vendor bill created.'));
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to create vendor bill.');
      setError(msg);
      toast.error(msg);
    }
  };

  const handleApprove = async (id: number) => {
    setError(null);
    try {
      await updateFinanceBillApi(id, { status: 'approved' });
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to approve bill.');
      setError(msg);
      toast.error(msg);
    }
  };

  const handleSubmitPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    const amount = Number(payAmount.trim());
    if (!payAmount.trim() || !Number.isFinite(amount) || amount <= 0) {
      toast.error(translateText('Please enter a valid payment amount greater than 0.'));
      return;
    }
    setError(null);
    setPaying(true);
    try {
      await recordFinanceBillPaymentApi(payTarget.id, {
        amount,
        payment_date: new Date().toISOString().slice(0, 10),
      });
      toast.success(translateText('Bill payment recorded.'));
      setSelectedIds((prev) => prev.filter((id) => id !== payTarget.id));
      setPayTarget(null);
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to record bill payment.');
      setError(msg);
      toast.error(msg);
    } finally {
      setPaying(false);
    }
  };

  const handleBatchPay = async () => {
    if (selectedIds.length === 0) return;
    if (selectedIds.length > 50) {
      toast.error(translateText('You can batch-pay up to 50 bills at once.'));
      return;
    }
    setError(null);
    try {
      const res = await batchPayFinanceBillsApi({
        bill_ids: selectedIds,
        payment_date: new Date().toISOString().slice(0, 10),
      });
      toast.success(`${translateText('Batch paid bills')}: ${res?.count ?? selectedIds.length}`);
      setSelectedIds([]);
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Batch payment failed.');
      setError(msg);
      toast.error(msg);
    }
  };

  const handleSyncPo = async () => {
    setError(null);
    try {
      const res = await syncFinanceInventoryApi();
      toast.success(`${translateText('Synced received POs into draft bills')}: ${res?.created_count ?? 0}`);
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to sync purchase orders.');
      setError(msg);
      toast.error(msg);
    }
  };

  const handlePostPayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await postFinanceHrmPayrollApi({
        ...payroll,
        total_gross: Number(payroll.total_gross || 0),
        total_net: Number(payroll.total_net || 0),
        total_tax: Number(payroll.total_tax || 0),
        total_nssf_employer: Number(payroll.total_nssf_employer || 0),
      });
      toast.success(translateText('Payroll journal posted to General Ledger.'));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to post payroll journal.');
      setError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('bills')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
              subTab === 'bills'
                ? 'bg-brand text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            {translateText('Vendor Bills (AP)')}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('payroll')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
              subTab === 'payroll'
                ? 'bg-brand text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            {translateText('HRM Payroll Posting')}
          </button>
        </div>
        {subTab === 'bills' && (
          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={handleBatchPay}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 cursor-pointer transition-colors"
              >
                <DollarSign className="w-3.5 h-3.5" />
                {translateText('Batch Pay Selected')} ({selectedIds.length})
              </button>
            )}
            <button
              type="button"
              onClick={handleSyncPo}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {translateText('Sync Received POs')}
            </button>
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              {translateText('New Vendor Bill')}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          {error}
        </div>
      )}

      {subTab === 'bills' ? (
        <>
          {showForm && (
            <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-7 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
              <input
                required
                placeholder={translateText('Supplier Name')}
                value={form.supplier_name}
                onChange={(e) => setForm({ ...form, supplier_name: e.target.value })}
                className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <input
                required
                type="date"
                value={form.bill_date}
                onChange={(e) => setForm({ ...form, bill_date: e.target.value })}
                className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <input
                required
                type="date"
                min={form.bill_date}
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <input
                required
                placeholder={translateText('Description')}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <input
                required
                type="number"
                step="0.01"
                min={0}
                placeholder={translateText('Amount')}
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <input
                type="number"
                step="0.01"
                min={0}
                placeholder={translateText('Tax Total')}
                value={form.tax_total}
                onChange={(e) => setForm({ ...form, tax_total: e.target.value })}
                className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer transition-colors">
                {translateText('Save Bill')}
              </button>
            </form>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-3 py-2 w-8" />
                  <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Bill')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Supplier')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Due Date')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Total')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Balance Due')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Status')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center">
                      <Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" />
                    </td>
                  </tr>
                ) : bills.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400 dark:text-slate-500">
                      {translateText('No vendor bills found.')}
                    </td>
                  </tr>
                ) : (
                  bills.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-3 py-2">
                        {['approved', 'partial'].includes(b.status) && (
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(b.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                if (selectedIds.length >= 50 && !selectedIds.includes(b.id)) {
                                  toast.error(translateText('You can batch-pay up to 50 bills at once.'));
                                  return;
                                }
                                setSelectedIds((prev) => (prev.includes(b.id) ? prev : [...prev, b.id]));
                              } else {
                                setSelectedIds((prev) => prev.filter((x) => x !== b.id));
                              }
                            }}
                          />
                        )}
                      </td>
                      <td className="px-3 py-2 font-mono font-bold text-slate-900 dark:text-slate-100">{b.bill_number}</td>
                      <td className="px-3 py-2 font-semibold text-slate-800 dark:text-slate-200">{b.supplier_name}</td>
                      <td className={`px-3 py-2 ${b.is_overdue ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-slate-600 dark:text-slate-400'}`}>
                        {b.due_date}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">${Number(b.grand_total).toFixed(2)}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">${Number(b.balance_due).toFixed(2)}</td>
                      <td className="px-3 py-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {translateText(b.status)}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right space-x-1">
                        {b.status === 'draft' && (
                          <button
                            type="button"
                            onClick={() => handleApprove(b.id)}
                            className="px-2 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {translateText('Approve')}
                          </button>
                        )}
                        {['approved', 'partial'].includes(b.status) && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayTarget(b);
                              setPayAmount(String(b.balance_due));
                            }}
                            className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <DollarSign className="w-3 h-3" />
                            {translateText('Pay')}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <form onSubmit={handlePostPayroll} className="grid grid-cols-1 md:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 max-w-4xl">
          <input
            required
            placeholder={translateText('Reference')}
            value={payroll.reference}
            onChange={(e) => setPayroll({ ...payroll, reference: e.target.value })}
            className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
          <input
            required
            placeholder={translateText('Payroll Period Label')}
            value={payroll.label}
            onChange={(e) => setPayroll({ ...payroll, label: e.target.value })}
            className="md:col-span-2 px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
          <input
            required
            type="date"
            value={payroll.entry_date}
            onChange={(e) => setPayroll({ ...payroll, entry_date: e.target.value })}
            className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
          <input
            required
            type="number"
            step="0.01"
            min={0.01}
            placeholder={translateText('Total Gross')}
            value={payroll.total_gross}
            onChange={(e) => setPayroll({ ...payroll, total_gross: e.target.value })}
            className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
          <input
            required
            type="number"
            step="0.01"
            min={0}
            placeholder={translateText('Total Net')}
            value={payroll.total_net}
            onChange={(e) => setPayroll({ ...payroll, total_net: e.target.value })}
            className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
          <input
            type="number"
            step="0.01"
            min={0}
            placeholder={translateText('Total Tax')}
            value={payroll.total_tax}
            onChange={(e) => setPayroll({ ...payroll, total_tax: e.target.value })}
            className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
          <input
            type="number"
            step="0.01"
            min={0}
            placeholder={translateText('NSSF Employer')}
            value={payroll.total_nssf_employer}
            onChange={(e) => setPayroll({ ...payroll, total_nssf_employer: e.target.value })}
            className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
          <button type="submit" className="md:col-span-4 px-4 py-2 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer transition-colors">
            {translateText('Post Payroll Journal to GL')}
          </button>
        </form>
      )}

      {/* Bill Payment Modal */}
      {payTarget && (
        <Portal>
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget && !paying) setPayTarget(null);
            }}
            className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 font-sans"
          >
            <form
              onSubmit={handleSubmitPay}
              className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/60 flex items-center justify-between">
                <div>
                  <h4 className="font-black text-sm text-slate-900 dark:text-slate-100">
                    {translateText('Record Bill Payment')}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    {payTarget.bill_number} · {translateText('Balance Due')}: ${Number(payTarget.balance_due).toFixed(2)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => !paying && setPayTarget(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {translateText('Payment amount')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    autoFocus
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 font-mono font-bold text-xs focus:outline-none focus:ring-1 focus:ring-brand"
                  />
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setPayTarget(null)}
                    disabled={paying}
                    className="flex-1 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {translateText('Cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={paying}
                    className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {paying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{translateText('Confirm Payment')}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </Portal>
      )}
    </div>
  );
}
