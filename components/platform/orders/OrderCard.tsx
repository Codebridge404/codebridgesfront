/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Platform OrderCard to match unique.md with Dark Mode & EN/KM
 */

'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  CheckCircle2,
  XCircle,
  FileText,
  ExternalLink,
  CreditCard,
  Hash,
  Clock,
  ShieldAlert,
  Loader2,
  Receipt,
} from 'lucide-react';
import { PlatformOrderRow } from '@/lib/api/superAdminSuite';
import { getOrderStatusBadge, getSafeReceiptUrl, formatOrderMoney } from './types';
import { useTranslation } from '@/components/common';

interface OrderCardProps {
  order: PlatformOrderRow;
  busyOrderId: number | null;
  onApprove: (order: PlatformOrderRow) => void;
  onReject: (order: PlatformOrderRow) => void;
  onOpenInvoice: (order: PlatformOrderRow) => void;
}

function formatDateTime(value: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function OrderCard({
  order,
  busyOrderId,
  onApprove,
  onReject,
  onOpenInvoice,
}: OrderCardProps) {
  const { translateText } = useTranslation();
  const isBusy = busyOrderId === order.id;
  const safeReceiptUrl = getSafeReceiptUrl(order.receipt_url);
  const normalizedStatus = (order.status || '').toLowerCase();
  const isPending = normalizedStatus === 'pending' || normalizedStatus === 'pending_verification';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2, transition: { type: 'spring', stiffness: 420, damping: 28 } }}
      className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] flex flex-col justify-between gap-4 transition-shadow"
    >
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 truncate">
                {order.tenant_name}
              </h3>
            </div>
            <p className="text-[11px] font-mono text-slate-400 dark:text-slate-500 mt-0.5 truncate">
              {order.tenant_slug} · #{order.id}
            </p>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border shrink-0 ${getOrderStatusBadge(
              order.status
            )}`}
          >
            {translateText(order.status.replace(/_/g, ' '))}
          </span>
        </div>

        {/* Amount & Plan Banner */}
        <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {translateText('Subscription Plan')}
            </p>
            <p className="text-xs font-extrabold text-slate-900 dark:text-slate-50 truncate mt-0.5">
              {order.plan_name ? translateText(order.plan_name) : translateText('Standard Plan')}
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {translateText('Amount')}
            </p>
            <p className="text-sm font-black text-blue-600 dark:text-blue-400 font-mono mt-0.5">
              {formatOrderMoney(Number(order.amount), order.currency)}
            </p>
          </div>
        </div>

        {/* Payment Metadata */}
        <div className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500 dark:text-slate-400">
              <CreditCard className="w-3.5 h-3.5 text-slate-400" />
              {translateText('Payment Method')}
            </span>
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {order.payment_method ? translateText(order.payment_method) : '—'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500 dark:text-slate-400 shrink-0">
              <Hash className="w-3.5 h-3.5 text-slate-400" />
              {translateText('Bakong / Provider Ref')}
            </span>
            <span
              className="font-mono font-bold text-slate-800 dark:text-slate-200 truncate max-w-[170px]"
              title={order.provider_reference || undefined}
            >
              {order.provider_reference || '—'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500 dark:text-slate-400">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {translateText('Created')}
            </span>
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {formatDateTime(order.created_at)}
            </span>
          </div>

          {order.paid_at && (
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {translateText('Paid At')}
              </span>
              <span className="font-medium text-emerald-700 dark:text-emerald-300">
                {formatDateTime(order.paid_at)}
              </span>
            </div>
          )}

          {/* Receipt Link */}
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500 dark:text-slate-400">
              <Receipt className="w-3.5 h-3.5 text-slate-400" />
              {translateText('Receipt Proof')}
            </span>
            {safeReceiptUrl ? (
              <a
                href={safeReceiptUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-blue-600 dark:text-blue-400 hover:underline"
              >
                <span>{translateText('View Receipt')}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : order.receipt_url ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                <ShieldAlert className="w-3.5 h-3.5" />
                {translateText('Blocked Invalid URL')}
              </span>
            ) : (
              <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                {translateText('No receipt attached')}
              </span>
            )}
          </div>
        </div>

        {/* Notes / Rejection Reason */}
        {order.notes && (
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300 font-medium">
            <span className="font-extrabold text-slate-700 dark:text-slate-200">
              {translateText('Notes')}:{' '}
            </span>
            {order.notes}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
        {isPending && (
          <>
            <button
              type="button"
              onClick={() => onApprove(order)}
              disabled={isBusy}
              className="flex-1 min-w-[96px] py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>{translateText('Approve')}</span>
            </button>
            <button
              type="button"
              onClick={() => onReject(order)}
              disabled={isBusy}
              className="flex-1 min-w-[96px] py-2 px-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>{translateText('Reject')}</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => onOpenInvoice(order)}
          disabled={isBusy}
          className={`${
            isPending ? 'w-full sm:w-auto' : 'flex-1'
          } py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50`}
        >
          <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>{translateText('Invoice')}</span>
        </button>
      </div>
    </motion.div>
  );
}
