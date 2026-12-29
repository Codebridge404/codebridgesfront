/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Financial Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { ArrowDownLeft, FileText, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api/client';
import { useTranslation } from '@/components/common';

export function InvoicesArCard() {
  const { translateText } = useTranslation();
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadInvoices() {
      try {
        setLoading(true);
        // Load sales orders where payment_status is pending or partial
        const res = await apiFetch('/sales?status=pending');
        const list = Array.isArray(res) ? res : res?.data || [];
        setInvoices(list.slice(0, 5));
      } catch (err) {
        console.error('Failed to load accounts receivable invoices:', err);
      } finally {
        setLoading(false);
      }
    }

    loadInvoices();
  }, []);

  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-3">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <ArrowDownLeft className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">{translateText('Invoices & Receivables (AR)')}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{translateText('B2B client invoices awaiting payment')}</p>
          </div>
        </div>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800/60">
          {loading ? '...' : `${invoices.length} ${translateText('Active')}`}
        </span>
      </div>

      {loading ? (
        <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500 font-medium flex items-center justify-center gap-1.5">
          <Loader2 className="w-4 h-4 animate-spin text-brand" />
          <span>{translateText('Loading receivables...')}</span>
        </div>
      ) : invoices.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500 font-medium space-y-1">
          <p>{translateText('No outstanding B2B invoices or unpaid orders.')}</p>
          <p className="text-[11px] text-slate-400/80 dark:text-slate-500">{translateText('All customer invoices are fully settled.')}</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {invoices.map((inv) => (
            <div key={inv.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-xs text-slate-900 dark:text-slate-100 truncate">
                    {inv.customer_name || inv.customer?.name || translateText('Customer Walk-in')}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">
                    {translateText(inv.status || 'Pending')}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                  {inv.invoice_number || inv.sale_number || `INV-${String(inv.id).substring(0, 8)}`}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="font-black text-xs text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                  ${parseFloat(inv.total_amount || inv.total || '0').toFixed(2)}
                </span>
                <Link
                  href="/pos/orders"
                  className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                  title={translateText('View Order Details')}
                >
                  <FileText className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
