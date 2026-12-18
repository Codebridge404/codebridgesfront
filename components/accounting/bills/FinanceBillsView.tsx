/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Financial-Phase-2-4 - Bilingual AP Vendor Bills (#8), PO Sync (#14) & HRM Payroll Post (#15)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { FileText, Plus, RefreshCw, CheckCircle2, DollarSign, Users, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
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
  const [subTab, setSubTab] = useState<'bills' | 'payroll'>('bills');
  const [bills, setBills] = useState<FinanceBill[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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
      setNotice(translateText('Vendor bill created.'));
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to create vendor bill.'));
    }
  };

  const handleApprove = async (id: number) => {
    setError(null);
    try {
      await updateFinanceBillApi(id, { status: 'approved' });
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to approve bill.'));
    }
  };

  const handlePay = async (b: FinanceBill) => {
    const raw = window.prompt(`${translateText('Payment amount')} (${translateText('Balance Due')}: $${Number(b.balance_due).toFixed(2)}):`, String(b.balance_due));
    if (raw === null) return;
    const trimmed = raw.trim();
    const amount = Number(trimmed);
    if (!trimmed || !Number.isFinite(amount) || amount <= 0) {
      setError(translateText('Please enter a valid payment amount greater than 0.'));
      return;
    }
    setError(null);
    try {
      await recordFinanceBillPaymentApi(b.id, { amount, payment_date: new Date().toISOString().slice(0, 10) });
      setNotice(translateText('Bill payment recorded.'));
      setSelectedIds((prev) => prev.filter((id) => id !== b.id));
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to record bill payment.'));
    }
  };

  const handleBatchPay = async () => {
    if (selectedIds.length === 0) return;
    if (selectedIds.length > 50) {
      setError(translateText('You can batch-pay up to 50 bills at once.'));
      return;
    }
    setError(null);
    setNotice(null);
    try {
      const res = await batchPayFinanceBillsApi({ bill_ids: selectedIds, payment_date: new Date().toISOString().slice(0, 10) });
      setNotice(`${translateText('Batch paid bills')}: ${res?.count ?? selectedIds.length}`);
      setSelectedIds([]);
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Batch payment failed.'));
    }
  };

  const handleSyncPo = async () => {
    setError(null);
    setNotice(null);
    try {
      const res = await syncFinanceInventoryApi();
      setNotice(`${translateText('Synced received POs into draft bills')}: ${res?.created_count ?? 0}`);
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to sync purchase orders.'));
    }
  };

  const handlePostPayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await postFinanceHrmPayrollApi({
        ...payroll,
        total_gross: Number(payroll.total_gross || 0),
        total_net: Number(payroll.total_net || 0),
        total_tax: Number(payroll.total_tax || 0),
        total_nssf_employer: Number(payroll.total_nssf_employer || 0),
      });
      setNotice(translateText('Payroll journal posted to General Ledger.'));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to post payroll journal.'));
    }
  };

  return (
    <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setSubTab('bills')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${subTab === 'bills' ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600'}`}>
            <FileText className="w-3.5 h-3.5" />
            {translateText('Vendor Bills (AP)')}
          </button>
          <button type="button" onClick={() => setSubTab('payroll')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${subTab === 'payroll' ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600'}`}>
            <Users className="w-3.5 h-3.5" />
            {translateText('HRM Payroll Posting')}
          </button>
        </div>
        {subTab === 'bills' && (
          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.length > 0 && (
              <button type="button" onClick={handleBatchPay} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5" />
                {translateText('Batch Pay Selected')} ({selectedIds.length})
              </button>
            )}
            <button type="button" onClick={handleSyncPo} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1">
              <RefreshCw className="w-3.5 h-3.5" />
              {translateText('Sync Received POs')}
            </button>
            <button type="button" onClick={() => setShowForm((v) => !v)} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" />
              {translateText('New Vendor Bill')}
            </button>
          </div>
        )}
      </div>

      {error && <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}
      {notice && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">{notice}</div>}

      {subTab === 'bills' ? (
        <>
          {showForm && (
            <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-7 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200">
              <input required placeholder={translateText('Supplier Name')} value={form.supplier_name} onChange={(e) => setForm({ ...form, supplier_name: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
              <input required type="date" value={form.bill_date} onChange={(e) => setForm({ ...form, bill_date: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
              <input required type="date" min={form.bill_date} value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
              <input required placeholder={translateText('Description')} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
              <input required type="number" step="0.01" min={0} placeholder={translateText('Amount')} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
              <input type="number" step="0.01" min={0} placeholder={translateText('Tax Total')} value={form.tax_total} onChange={(e) => setForm({ ...form, tax_total: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
              <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white">{translateText('Save Bill')}</button>
            </form>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 w-8" />
                  <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Bill')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Supplier')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Due Date')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 uppercase">{translateText('Total')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 uppercase">{translateText('Balance Due')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Status')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 uppercase">{translateText('Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={8} className="py-8 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" /></td></tr>
                ) : bills.length === 0 ? (
                  <tr><td colSpan={8} className="py-8 text-center text-slate-400">{translateText('No vendor bills found.')}</td></tr>
                ) : bills.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2">
                      {['approved', 'partial'].includes(b.status) && (
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(b.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              if (selectedIds.length >= 50 && !selectedIds.includes(b.id)) {
                                setError(translateText('You can batch-pay up to 50 bills at once.'));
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
                    <td className="px-3 py-2 font-mono font-bold">{b.bill_number}</td>
                    <td className="px-3 py-2 font-semibold">{b.supplier_name}</td>
                    <td className={`px-3 py-2 ${b.is_overdue ? 'text-rose-600 font-bold' : 'text-slate-600'}`}>{b.due_date}</td>
                    <td className="px-3 py-2 text-right font-mono">${Number(b.grand_total).toFixed(2)}</td>
                    <td className="px-3 py-2 text-right font-mono font-bold">${Number(b.balance_due).toFixed(2)}</td>
                    <td className="px-3 py-2"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100">{translateText(b.status)}</span></td>
                    <td className="px-3 py-2 text-right space-x-1">
                      {b.status === 'draft' && (
                        <button type="button" onClick={() => handleApprove(b.id)} className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold inline-flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />{translateText('Approve')}</button>
                      )}
                      {['approved', 'partial'].includes(b.status) && (
                        <button type="button" onClick={() => handlePay(b)} className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold inline-flex items-center gap-1"><DollarSign className="w-3 h-3" />{translateText('Pay')}</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <form onSubmit={handlePostPayroll} className="grid grid-cols-1 md:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 max-w-4xl">
          <input required placeholder={translateText('Reference')} value={payroll.reference} onChange={(e) => setPayroll({ ...payroll, reference: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
          <input required placeholder={translateText('Payroll Period Label')} value={payroll.label} onChange={(e) => setPayroll({ ...payroll, label: e.target.value })} className="md:col-span-2 px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
          <input required type="date" value={payroll.entry_date} onChange={(e) => setPayroll({ ...payroll, entry_date: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
          <input required type="number" step="0.01" min={0.01} placeholder={translateText('Total Gross')} value={payroll.total_gross} onChange={(e) => setPayroll({ ...payroll, total_gross: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
          <input required type="number" step="0.01" min={0} placeholder={translateText('Total Net')} value={payroll.total_net} onChange={(e) => setPayroll({ ...payroll, total_net: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
          <input type="number" step="0.01" min={0} placeholder={translateText('Total Tax')} value={payroll.total_tax} onChange={(e) => setPayroll({ ...payroll, total_tax: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
          <input type="number" step="0.01" min={0} placeholder={translateText('NSSF Employer')} value={payroll.total_nssf_employer} onChange={(e) => setPayroll({ ...payroll, total_nssf_employer: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
          <button type="submit" className="md:col-span-4 px-4 py-2 rounded-xl text-xs font-bold bg-brand text-white">{translateText('Post Payroll Journal to GL')}</button>
        </form>
      )}
    </div>
  );
}
