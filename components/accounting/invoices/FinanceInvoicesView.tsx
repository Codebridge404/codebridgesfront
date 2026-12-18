/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Financial-Phase-2 - Bilingual AR Customer Invoices & 30/60/90 Aging (#7)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Receipt, Plus, Printer, DollarSign, Send, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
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
  const [invoices, setInvoices] = useState<FinanceInvoice[]>([]);
  const [aging, setAging] = useState<AgingBuckets | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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
      setNotice(translateText('Invoice created and posted to AR.'));
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to create invoice.'));
    }
  };

  const handlePay = async (inv: FinanceInvoice) => {
    const raw = window.prompt(`${translateText('Payment amount')} (${translateText('Balance Due')}: $${Number(inv.balance_due).toFixed(2)}):`, String(inv.balance_due));
    if (raw === null) return;
    const trimmed = raw.trim();
    const amount = Number(trimmed);
    if (!trimmed || !Number.isFinite(amount) || amount <= 0) {
      setError(translateText('Please enter a valid payment amount greater than 0.'));
      return;
    }
    setError(null);
    try {
      await recordFinanceInvoicePaymentApi(inv.id, {
        amount,
        payment_date: new Date().toISOString().slice(0, 10),
      });
      setNotice(translateText('Payment recorded.'));
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to record payment.'));
    }
  };

  const handleMarkSent = async (id: number) => {
    setError(null);
    try {
      await updateFinanceInvoiceApi(id, { status: 'sent' });
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to update invoice.'));
    }
  };

  const handlePrint = async (id: number) => {
    setError(null);
    try {
      await openFinanceHtmlPreviewApi(`/finance/invoices/${id}/html`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to open printable invoice.'));
    }
  };

  return (
    <div className="space-y-4">
      {aging && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            ['Current', aging.current, 'bg-slate-50'],
            ['1-30 Days', aging.days_1_30, 'bg-amber-50'],
            ['31-60 Days', aging.days_31_60, 'bg-orange-50'],
            ['61-90 Days', aging.days_61_90, 'bg-rose-50'],
            ['90+ Days', aging.days_90_plus, 'bg-rose-100/70'],
          ].map(([label, val, cls]) => (
            <div key={String(label)} className={`p-3 rounded-2xl border border-slate-200/80 ${cls}`}>
              <p className="text-[11px] font-bold text-slate-500">{translateText(String(label))}</p>
              <p className="text-base font-black font-mono text-slate-900">${Number(val).toFixed(2)}</p>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-brand" />
            {translateText('Customer Invoices (AR)')}
          </h3>
          <button type="button" onClick={() => setShowForm((v) => !v)} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white hover:bg-brand-hover flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" />
            {translateText('New Invoice')}
          </button>
        </div>

        {error && <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}
        {notice && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">{notice}</div>}

        {showForm && (
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-6 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200">
            <input required placeholder={translateText('Customer Name')} value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} className="md:col-span-2 px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
            <input type="email" placeholder={translateText('Customer Email')} value={form.customer_email} onChange={(e) => setForm({ ...form, customer_email: e.target.value })} className="md:col-span-2 px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
            <input required type="date" value={form.issue_date} onChange={(e) => setForm({ ...form, issue_date: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
            <input required type="date" min={form.issue_date} value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
            <input required placeholder={translateText('Item Description')} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="md:col-span-2 px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
            <input required type="number" step="0.01" min={0.01} placeholder={translateText('Quantity')} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
            <input required type="number" step="0.01" min={0} placeholder={translateText('Unit Price')} value={form.unit_price} onChange={(e) => setForm({ ...form, unit_price: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
            <input type="number" step="0.01" min={0} max={50} placeholder={translateText('Tax Rate (%)')} value={form.tax_rate} onChange={(e) => setForm({ ...form, tax_rate: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
            <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white">{translateText('Issue Invoice')}</button>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Invoice')}</th>
                <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Customer')}</th>
                <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Due Date')}</th>
                <th className="px-3 py-2 text-right font-bold text-slate-500 uppercase">{translateText('Total')}</th>
                <th className="px-3 py-2 text-right font-bold text-slate-500 uppercase">{translateText('Balance Due')}</th>
                <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Status')}</th>
                <th className="px-3 py-2 text-right font-bold text-slate-500 uppercase">{translateText('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="py-8 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" /></td></tr>
              ) : invoices.length === 0 ? (
                <tr><td colSpan={7} className="py-8 text-center text-slate-400">{translateText('No customer invoices found.')}</td></tr>
              ) : invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2 font-mono font-bold">{inv.invoice_number}</td>
                  <td className="px-3 py-2 font-semibold">{inv.customer_name}</td>
                  <td className={`px-3 py-2 ${inv.is_overdue ? 'text-rose-600 font-bold' : 'text-slate-600'}`}>{inv.due_date}</td>
                  <td className="px-3 py-2 text-right font-mono">${Number(inv.grand_total).toFixed(2)}</td>
                  <td className="px-3 py-2 text-right font-mono font-bold">${Number(inv.balance_due).toFixed(2)}</td>
                  <td className="px-3 py-2"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100">{translateText(inv.status)}</span></td>
                  <td className="px-3 py-2 text-right space-x-1">
                    {inv.status === 'draft' && (
                      <button type="button" onClick={() => handleMarkSent(inv.id)} className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold inline-flex items-center gap-1"><Send className="w-3 h-3" />{translateText('Send')}</button>
                    )}
                    {['sent', 'partial'].includes(inv.status) && (
                      <button type="button" onClick={() => handlePay(inv)} className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold inline-flex items-center gap-1"><DollarSign className="w-3 h-3" />{translateText('Receive')}</button>
                    )}
                    <button type="button" onClick={() => handlePrint(inv.id)} className="p-1 text-slate-500 hover:text-slate-900" title={translateText('Print Invoice')}><Printer className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
