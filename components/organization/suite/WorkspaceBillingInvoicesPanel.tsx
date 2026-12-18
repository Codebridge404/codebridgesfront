/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Organization-8 - Tenant Billing Invoices & Plan Upgrade Panel
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Receipt, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
import { getTenantBillingInvoicesApi } from '@/lib/api/organizationSuite';

export function WorkspaceBillingInvoicesPanel() {
  const { translateText } = useTranslation();
  const [invoices, setInvoices] = useState<Array<{ id: number; invoice_number: string; plan_name?: string; amount: number; currency: string; payment_method: string; status: string; created_at: string }>>([]);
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
    <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-3">
      <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2"><Receipt className="w-4 h-4 text-brand" />{translateText('Billing Invoice Receipts')}</h3>
      {error && <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}
      {loading ? <div className="py-4 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" /></div> : (
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b"><tr><th className="px-3 py-2 text-left">{translateText('Invoice')}</th><th className="px-3 py-2 text-left">{translateText('Plan')}</th><th className="px-3 py-2 text-left">{translateText('Method')}</th><th className="px-3 py-2 text-right">{translateText('Amount')}</th><th className="px-3 py-2 text-left">{translateText('Status')}</th></tr></thead>
          <tbody className="divide-y">
            {invoices.length === 0 ? <tr><td colSpan={5} className="py-6 text-center text-slate-400">{translateText('No billing invoices recorded yet.')}</td></tr> : invoices.map((inv) => (
              <tr key={inv.id}><td className="px-3 py-1.5 font-mono font-bold">{inv.invoice_number}</td><td className="px-3 py-1.5">{inv.plan_name || '-'}</td><td className="px-3 py-1.5 uppercase">{translateText(inv.payment_method)}</td><td className="px-3 py-1.5 text-right font-mono font-bold">{inv.currency} {Number(inv.amount).toFixed(2)}</td><td className="px-3 py-1.5"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100">{translateText(inv.status)}</span></td></tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
