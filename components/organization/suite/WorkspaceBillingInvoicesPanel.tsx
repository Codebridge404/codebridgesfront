/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Receipt, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
import { getTenantBillingInvoicesApi } from '@/lib/api/organizationSuite';

function invoiceStatusStyle(status: string): string {
  const normalized = status.toLowerCase();
  if (normalized === 'paid' || normalized === 'completed' || normalized === 'settled') {
    return 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60';
  }
  if (normalized === 'pending' || normalized === 'processing') {
    return 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60';
  }
  if (normalized === 'failed' || normalized === 'cancelled' || normalized === 'void' || normalized === 'refunded') {
    return 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60';
  }
  return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700';
}

export function WorkspaceBillingInvoicesPanel() {
  const { translateText } = useTranslation();
  const [invoices, setInvoices] = useState<
    Array<{
      id: number;
      invoice_number: string;
      plan_name?: string;
      amount: number;
      currency: string;
      payment_method: string;
      status: string;
      created_at: string;
    }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getTenantBillingInvoicesApi();
      setInvoices(Array.isArray(res?.data) ? res.data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load billing invoices.'));
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="bg-white dark:bg-[#111827] p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-brand dark:text-blue-400 flex items-center justify-center shrink-0">
          <Receipt className="w-4 h-4" />
        </div>
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
          {translateText('Billing Invoice Receipts')}
        </h3>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-6 text-center">
          <Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400 dark:text-slate-500" />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full text-xs">
            <thead className="bg-slate-50/70 dark:bg-slate-900/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-3.5 py-2.5 text-left">{translateText('Invoice')}</th>
                <th className="px-3.5 py-2.5 text-left">{translateText('Plan')}</th>
                <th className="px-3.5 py-2.5 text-left">{translateText('Method')}</th>
                <th className="px-3.5 py-2.5 text-right">{translateText('Amount')}</th>
                <th className="px-3.5 py-2.5 text-left">{translateText('Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-200">
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400 dark:text-slate-500 font-medium">
                    {translateText('No billing invoices recorded yet.')}
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr
                    key={inv.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-3.5 py-2.5 font-mono font-bold text-slate-900 dark:text-slate-100">
                      {inv.invoice_number}
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-700 dark:text-slate-200">
                      {inv.plan_name || '-'}
                    </td>
                    <td className="px-3.5 py-2.5 uppercase text-slate-600 dark:text-slate-300 font-semibold">
                      {translateText(inv.payment_method)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {inv.currency} {Number(inv.amount).toFixed(2)}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${invoiceStatusStyle(
                          inv.status
                        )}`}
                      >
                        {translateText(inv.status)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
