/**
 * Author: Antigravity Team
 * Date: 2026-12-27
 * Task: End-to-End Platform Subscription Checkout & Billing Flow
 */

'use client';

import React from 'react';
import { Receipt, Download, RefreshCw } from 'lucide-react';
import { PlatformPaymentRecord } from '@/lib/api';
import { useTranslation } from '@/components/common';

interface SubscriptionInvoicesTabProps {
  payments: PlatformPaymentRecord[];
  activeOrgName?: string;
  onRefresh: () => void;
  refreshing?: boolean;
}

export function SubscriptionInvoicesTab({
  payments,
  activeOrgName,
  onRefresh,
  refreshing = false,
}: SubscriptionInvoicesTabProps) {
  const { translateText } = useTranslation();

  const handleDownloadReceipt = (p: PlatformPaymentRecord) => {
    const lines = [
      'CODEBRIDGES ENTERPRISE - SUBSCRIPTION PAYMENT RECEIPT',
      '------------------------------------------------------',
      `Workspace:          ${activeOrgName || 'Workspace'}`,
      `Merchant Reference: ${p.merchant_reference}`,
      `Transaction ID:     ${p.tran_id || 'Pending'}`,
      `Status:             ${String(p.status || '').toUpperCase()}`,
      `Expected Amount:    ${p.expected_currency} ${Number(p.expected_amount).toFixed(2)}`,
      `Paid Amount:        ${
        p.paid_amount !== null && p.paid_amount !== undefined
          ? `${p.paid_currency || p.expected_currency} ${Number(p.paid_amount).toFixed(2)}`
          : '—'
      }`,
      `Paid At:            ${p.paid_at ? new Date(p.paid_at).toLocaleString() : '—'}`,
      `Verified At:        ${p.verified_at ? new Date(p.verified_at).toLocaleString() : '—'}`,
      '------------------------------------------------------',
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt-${p.merchant_reference}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const statusPill = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s === 'paid') {
      return 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/25';
    }
    if (s === 'pending') {
      return 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/25';
    }
    if (s === 'refunded' || s === 'reversed') {
      return 'bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-500/25';
    }
    return 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/25';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-black text-slate-900 dark:text-slate-50">
            {translateText('Billing History & Payment Receipts')}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText('Live subscription checkout records and verified provider transactions')}
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-brand' : ''}`} />
          <span>{translateText('Refresh')}</span>
        </button>
      </div>

      {payments.length === 0 ? (
        <div className="p-10 rounded-2xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 text-center space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 mx-auto flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
            {translateText('No subscription payments recorded yet')}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            {translateText('When you upgrade or renew a workspace plan, your invoices and downloadable receipts will appear here.')}
          </p>
        </div>
      ) : (
        <div className="border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-x-auto bg-white dark:bg-[#111827]">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold uppercase text-[10px]">
              <tr>
                <th className="p-3.5">{translateText('Date')}</th>
                <th className="p-3.5">{translateText('Merchant Reference')}</th>
                <th className="p-3.5">{translateText('Amount')}</th>
                <th className="p-3.5">{translateText('Status')}</th>
                <th className="p-3.5 text-right">{translateText('Receipt')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300 font-medium">
              {payments.map((p) => {
                const displayDate = p.paid_at || p.verified_at || p.expires_at;
                return (
                  <tr
                    key={p.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="p-3.5 font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {displayDate ? new Date(displayDate).toLocaleDateString() : '—'}
                    </td>
                    <td className="p-3.5 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                      {p.merchant_reference}
                    </td>
                    <td className="p-3.5 font-black text-slate-900 dark:text-slate-50 whitespace-nowrap">
                      {p.expected_currency} {Number(p.expected_amount).toFixed(2)}
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${statusPill(
                          p.status
                        )}`}
                      >
                        {translateText(
                          (p.status || '').toLowerCase() === 'paid' ? 'Payment Completed' : p.status
                        )}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDownloadReceipt(p)}
                        title={translateText('Download Receipt')}
                        className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-brand dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
