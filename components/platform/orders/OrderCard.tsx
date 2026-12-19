/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: FE #27 - Platform Orders & Receipt Verification Card
 */

'use client';

import React from 'react';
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
    <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-slate-300/80 transition-all">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-brand shrink-0" />
              <h3 className="text-sm font-black text-slate-900 truncate">{order.tenant_name}</h3>
            </div>
            <p className="text-[11px] font-mono text-slate-500 mt-0.5 truncate">
              {order.tenant_slug} &bull; #{order.id}
            </p>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border shrink-0 ${getOrderStatusBadge(
              order.status
            )}`}
          >
            {translateText(order.status.replace(/_/g, ' '))}
          </span>
        </div>

        {/* Amount & Plan Banner */}
        <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {translateText('Subscription Plan')}
            </p>
            <p className="text-xs font-extrabold text-slate-900 truncate mt-0.5">
              {order.plan_name ? translateText(order.plan_name) : translateText('Standard Plan')}
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {translateText('Amount')}
            </p>
            <p className="text-sm font-black text-brand font-mono mt-0.5">
              {formatOrderMoney(Number(order.amount), order.currency)}
            </p>
          </div>
        </div>

        {/* Payment Metadata */}
        <div className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2 text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
              <CreditCard className="w-3.5 h-3.5 text-slate-400" />
              {translateText('Payment Method')}
            </span>
            <span className="font-bold text-slate-800">
              {order.payment_method ? translateText(order.payment_method) : '—'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500 shrink-0">
              <Hash className="w-3.5 h-3.5 text-slate-400" />
              {translateText('Bakong / Provider Ref')}
            </span>
            <span className="font-mono font-bold text-slate-800 truncate max-w-[170px]" title={order.provider_reference || undefined}>
              {order.provider_reference || '—'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {translateText('Created')}
            </span>
            <span className="font-medium text-slate-700">{formatDateTime(order.created_at)}</span>
          </div>

          {order.paid_at && (
            <div className="flex items-center justify-between gap-2 text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                {translateText('Paid At')}
              </span>
              <span className="font-medium text-emerald-800">{formatDateTime(order.paid_at)}</span>
            </div>
          )}

          {/* Receipt Link (strictly validated https:// or http://) */}
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
              <Receipt className="w-3.5 h-3.5 text-slate-400" />
              {translateText('Receipt Proof')}
            </span>
            {safeReceiptUrl ? (
              <a
                href={safeReceiptUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-brand hover:underline"
              >
                <span>{translateText('View Receipt')}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : order.receipt_url ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600">
                <ShieldAlert className="w-3.5 h-3.5" />
                {translateText('Blocked Invalid URL')}
              </span>
            ) : (
              <span className="text-[11px] font-medium text-slate-400">
                {translateText('No receipt attached')}
              </span>
            )}
          </div>
        </div>

        {/* Notes / Rejection Reason */}
        {order.notes && (
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] text-slate-600 font-medium">
            <span className="font-extrabold text-slate-700">{translateText('Notes')}: </span>
            {order.notes}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
        {isPending && (
          <>
            <button
              type="button"
              onClick={() => onApprove(order)}
              disabled={isBusy}
              className="flex-1 min-w-[96px] py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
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
              className="flex-1 min-w-[96px] py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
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
          } py-2 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50`}
        >
          <FileText className="w-3.5 h-3.5 text-brand" />
          <span>{translateText('Invoice')}</span>
        </button>
      </div>
    </div>
  );
}
