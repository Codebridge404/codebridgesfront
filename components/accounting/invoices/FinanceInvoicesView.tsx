/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Financial Suite Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Receipt, Plus, Printer, DollarSign, Send, Loader2, X } from 'lucide-react';
import { useTranslation, useToast } from '@/components/common';
import { Portal } from '@/components/ui/Portal';
import {
  getFinanceInvoicesApi,
  getFinanceInvoiceAgingApi,
  createFinanceInvoiceApi,
  updateFinanceInvoiceApi,
  recordFinanceInvoicePaymentApi,
  openFinanceHtmlPreviewApi,
  type FinanceInvoice,
} from '@/lib/api/finance';

interface AgingBuckets {
  current: number;
  days_1_30: number;
  days_31_60: number;
  days_61_90: number;
  days_90_plus: number;
  total: number;
}

export function FinanceInvoicesView() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [invoices, setInvoices] = useState<FinanceInvoice[]>([]);
  const [aging, setAging] = useState<AgingBuckets | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [payTarget, setPayTarget] = useState<FinanceInvoice | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [paying, setPaying] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    customer_name: '',
    customer_email: '',
    issue_date: new Date().toISOString().slice(0, 10),
    due_date: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    tax_rate: '10',
    description: '',
    quantity: '1',
    unit_price: '',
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
      const [invRes, ageRes] = await Promise.all([getFinanceInvoicesApi(), getFinanceInvoiceAgingApi()]);
      setInvoices(Array.isArray(invRes?.data) ? invRes.data : []);
      setAging(ageRes?.data ?? null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load invoices.'));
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
      await createFinanceInvoiceApi({
        customer_name: form.customer_name,
        customer_email: form.customer_email || undefined,
        issue_date: form.issue_date,
        due_date: form.due_date,
        tax_rate: Number(form.tax_rate || 0),
        status: 'sent',
        lines: [{ description: form.description, quantity: Number(form.quantity || 1), unit_price: Number(form.unit_price || 0) }],
      });
      setShowForm(false);
      setForm({ ...form, customer_name: '', customer_email: '', description: '', quantity: '1', tax_rate: '10', unit_price: '' });
      toast.success(translateText('Invoice created and posted to AR.'));
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to create invoice.');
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
      await recordFinanceInvoicePaymentApi(payTarget.id, {
        amount,
        payment_date: new Date().toISOString().slice(0, 10),
      });
      toast.success(translateText('Payment recorded.'));
      setPayTarget(null);
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to record payment.');
      setError(msg);
      toast.error(msg);
    } finally {
      setPaying(false);
    }
  };

  const handleMarkSent = async (id: number) => {
    setError(null);
    try {
      await updateFinanceInvoiceApi(id, { status: 'sent' });
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to update invoice.');
      setError(msg);
      toast.error(msg);
    }
  };

  const handlePrint = async (id: number) => {
    setError(null);
    try {
      await openFinanceHtmlPreviewApi(`/finance/invoices/${id}/html`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to open printable invoice.');
      setError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-4">
      {aging && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            ['Current', aging.current, 'bg-slate-50 dark:bg-slate-800/60'],
            ['1-30 Days', aging.days_1_30, 'bg-amber-50 dark:bg-amber-950/40'],
            ['31-60 Days', aging.days_31_60, 'bg-orange-50 dark:bg-orange-950/40'],
            ['61-90 Days', aging.days_61_90, 'bg-rose-50 dark:bg-rose-950/40'],
            ['90+ Days', aging.days_90_plus, 'bg-rose-100/70 dark:bg-rose-950/60'],
          ].map(([label, val, cls]) => (
            <div key={String(label)} className={`p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 ${cls}`}>
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{translateText(String(label))}</p>
              <p className="text-base font-black font-mono tabular-nums text-slate-900 dark:text-slate-100">${Number(val).toFixed(2)}</p>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-brand" />
            {translateText('Customer Invoices (AR)')}
          </h3>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white hover:bg-brand-hover flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            {translateText('New Invoice')}
          </button>
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">
            {error}
          </div>
        )}

        {showForm && (
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-6 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
            <input
              required
              placeholder={translateText('Customer Name')}
              value={form.customer_name}
              onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
              className="md:col-span-2 px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
            <input
              type="email"
              placeholder={translateText('Customer Email')}
              value={form.customer_email}
              onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
              className="md:col-span-2 px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
            <input
              required
              type="date"
              value={form.issue_date}
              onChange={(e) => setForm({ ...form, issue_date: e.target.value })}
              className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
            <input
              required
              type="date"
              min={form.issue_date}
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
              className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
            <input
              required
              placeholder={translateText('Item Description')}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="md:col-span-2 px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
            <input
              required
              type="number"
              step="0.01"
              min={0.01}
              placeholder={translateText('Quantity')}
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
            <input
              required
              type="number"
              step="0.01"
              min={0}
              placeholder={translateText('Unit Price')}
              value={form.unit_price}
              onChange={(e) => setForm({ ...form, unit_price: e.target.value })}
              className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
            <input
              type="number"
              step="0.01"
              min={0}
              max={50}
              placeholder={translateText('Tax Rate (%)')}
              value={form.tax_rate}
              onChange={(e) => setForm({ ...form, tax_rate: e.target.value })}
              className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
            <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer transition-colors">
              {translateText('Issue Invoice')}
            </button>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Invoice')}</th>
                <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Customer')}</th>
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
                  <td colSpan={7} className="py-8 text-center">
                    <Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" />
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 dark:text-slate-500">
                    {translateText('No customer invoices found.')}
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-3 py-2 font-mono font-bold text-slate-900 dark:text-slate-100">{inv.invoice_number}</td>
                    <td className="px-3 py-2 font-semibold text-slate-800 dark:text-slate-200">{inv.customer_name}</td>
                    <td className={`px-3 py-2 ${inv.is_overdue ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-slate-600 dark:text-slate-400'}`}>
                      {inv.due_date}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">${Number(inv.grand_total).toFixed(2)}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">${Number(inv.balance_due).toFixed(2)}</td>
                    <td className="px-3 py-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {translateText(inv.status)}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right space-x-1">
                      {inv.status === 'draft' && (
                        <button
                          type="button"
                          onClick={() => handleMarkSent(inv.id)}
                          className="px-2 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Send className="w-3 h-3" />
                          {translateText('Send')}
                        </button>
                      )}
                      {['sent', 'partial'].includes(inv.status) && (
                        <button
                          type="button"
                          onClick={() => {
                            setPayTarget(inv);
                            setPayAmount(String(inv.balance_due));
                          }}
                          className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <DollarSign className="w-3 h-3" />
                          {translateText('Receive')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handlePrint(inv.id)}
                        className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer transition-colors"
                        title={translateText('Print Invoice')}
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice Payment Modal */}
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
                    {translateText('Record Invoice Payment')}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    {payTarget.invoice_number} · {translateText('Balance Due')}: ${Number(payTarget.balance_due).toFixed(2)}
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
