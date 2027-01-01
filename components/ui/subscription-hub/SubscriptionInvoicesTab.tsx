/**
 * Author: Antigravity Team
 * Date: 2026-12-27
 * Task: End-to-End Platform Subscription Checkout & Billing Flow
 */

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Receipt, Download, RefreshCw, RotateCcw, Loader2, X, AlertCircle } from 'lucide-react';
import {
  PlatformPaymentRecord,
  RefundReasonCode,
  SubscriptionRefundRequestRecord,
  getAuthUser,
  getTenantRefundRequestsApi,
  requestPlatformRefundApi,
} from '@/lib/api';
import { useToast, useTranslation } from '@/components/common';

const REFUND_REASONS: Array<{ code: RefundReasonCode; label: string }> = [
  { code: 'accidental_purchase', label: 'Accidental purchase' },
  { code: 'duplicate_charge', label: 'Duplicate charge' },
  { code: 'missing_features', label: 'Missing features' },
  { code: 'technical_issues', label: 'Technical issues' },
  { code: 'not_as_expected', label: 'Not as expected' },
  { code: 'other', label: 'Other' },
];

const REFUND_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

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
  const toast = useToast();
  const [refundRequests, setRefundRequests] = useState<SubscriptionRefundRequestRecord[]>([]);
  const [refundTarget, setRefundTarget] = useState<PlatformPaymentRecord | null>(null);
  const [refundType, setRefundType] = useState<'full' | 'partial'>('full');
  const [requestedAmount, setRequestedAmount] = useState('');
  const [refundReason, setRefundReason] = useState<RefundReasonCode>('accidental_purchase');
  const [refundDetails, setRefundDetails] = useState('');
  const [submittingRefund, setSubmittingRefund] = useState(false);
  const [refundError, setRefundError] = useState<string | null>(null);

  const loadRefundRequests = useCallback(async () => {
    try {
      const res = await getTenantRefundRequestsApi();
      setRefundRequests(Array.isArray(res?.data) ? res.data : []);
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    loadRefundRequests();
  }, [loadRefundRequests, payments]);

  const openRefundModal = (p: PlatformPaymentRecord) => {
    setRefundTarget(p);
    setRefundType('full');
    setRequestedAmount(Number(p.paid_amount ?? p.expected_amount).toFixed(2));
    setRefundReason('accidental_purchase');
    setRefundDetails('');
    setRefundError(null);
  };

  const handleSubmitRefundRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget?.uuid) return;
    setSubmittingRefund(true);
    setRefundError(null);
    try {
      const res = await requestPlatformRefundApi(refundTarget.uuid, {
        refund_type: refundType,
        requested_amount: refundType === 'partial' ? Number(requestedAmount) : undefined,
        reason: refundReason,
        details: refundDetails.trim() || undefined,
      });
      toast.success(
        res?.message || translateText('Refund request submitted. Our billing team will review it shortly.')
      );
      setRefundTarget(null);
      await loadRefundRequests();
      onRefresh();
    } catch (err: any) {
      setRefundError(err?.message || translateText('Unable to submit refund request.'));
    } finally {
      setSubmittingRefund(false);
    }
  };

  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const formatInvoiceDate = (iso?: string | null, withTime = false) => {
    if (!iso) return withTime ? 'Unpaid' : new Date().toISOString().slice(0, 10);
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return withTime ? 'Unpaid' : new Date().toISOString().slice(0, 10);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    if (!withTime) return `${yyyy}-${mm}-${dd}`;
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
  };

  const handleDownloadReceipt = (p: PlatformPaymentRecord) => {
    const authUser = getAuthUser?.() || null;
    const invoiceNo = `INV-${String(p.id).padStart(6, '0')}`;
    const currency = p.paid_currency || p.expected_currency || 'USD';
    const totalAmount = Number(p.paid_amount ?? p.expected_amount ?? 0).toFixed(2);
    const rawStatus = String(p.status || 'pending').toLowerCase();
    const displayStatus = rawStatus === 'paid' ? 'VERIFIED' : rawStatus.toUpperCase();
    const issuedDate = formatInvoiceDate(p.created_at || p.paid_at || p.verified_at, false);
    const paidDate = p.paid_at ? formatInvoiceDate(p.paid_at, true) : 'Unpaid';
    const rawCycle = p.tenant_subscription?.billing_cycle || 'monthly';
    const cycleLabel = rawCycle.charAt(0).toUpperCase() + rawCycle.slice(1);
    const providerName = p.provider_account?.name || 'Platform Billing';

    const billToName = activeOrgName || authUser?.tenant_name || authUser?.company_name || 'Workspace';
    const billToEmail = authUser?.email || '';
    const billToAddress = authUser?.tenant?.address || authUser?.address || '';

    const rowsHtml =
      Array.isArray(p.items) && p.items.length > 0
        ? p.items
            .map(
              (item) => `
      <tr>
        <td>${escapeHtml(item.description)}</td>
        <td>${escapeHtml(cycleLabel)}</td>
        <td>${escapeHtml(providerName)}</td>
        <td>${escapeHtml(Number(item.total_amount).toFixed(2))}</td>
      </tr>`
            )
            .join('')
        : `
      <tr>
        <td>${escapeHtml(p.tenant_subscription?.plan_name || 'Platform Subscription')}</td>
        <td>${escapeHtml(cycleLabel)}</td>
        <td>${escapeHtml(providerName)}</td>
        <td>${escapeHtml(totalAmount)}</td>
      </tr>`;

    const billToLines = [billToName, billToEmail, billToAddress]
      .filter(Boolean)
      .map((line) => escapeHtml(String(line)))
      .join('<br>');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Tax Invoice ${escapeHtml(invoiceNo)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif; color: #111827; margin: 32px; background: #ffffff; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e5e7eb; padding-bottom: 16px; gap: 24px; }
  h1 { margin: 0 0 10px 0; font-size: 28px; color: #0f172a; }
  h3 { margin: 24px 0 8px 0; font-size: 16px; color: #0f172a; }
  p { margin: 4px 0; line-height: 1.5; font-size: 14px; }
  table { width: 100%; border-collapse: collapse; margin-top: 24px; }
  th, td { border: 1px solid #d1d5db; padding: 12px; text-align: left; font-size: 14px; }
  th { background: #f3f4f6; font-weight: 700; color: #111827; }
  .total { text-align: right; font-size: 18px; font-weight: 700; margin-top: 16px; color: #0f172a; }
  .actions { margin-top: 24px; text-align: right; }
  .print-btn { padding: 8px 16px; border: 1px solid #cbd5e1; border-radius: 8px; background: #0f172a; color: #ffffff; font-weight: 600; cursor: pointer; }
  @media print { .actions { display: none; } body { margin: 16px; } }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>CodeBridges Tax Invoice</h1>
      <p>Invoice #: <strong>${escapeHtml(invoiceNo)}</strong><br>Reference: ${escapeHtml(p.merchant_reference)}</p>
    </div>
    <div>
      <p>Status: <strong>${escapeHtml(displayStatus)}</strong><br>Issued: ${escapeHtml(issuedDate)}<br>Paid: ${escapeHtml(paidDate)}</p>
    </div>
  </div>
  <div>
    <h3>Bill To</h3>
    <p>${billToLines}</p>
  </div>
  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th>Billing Cycle</th>
        <th>Provider</th>
        <th>Amount (${escapeHtml(currency)})</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>
  <p class="total">Total: ${escapeHtml(currency)} ${escapeHtml(totalAmount)}</p>
  <div class="actions">
    <button type="button" class="print-btn" onclick="window.print()">Print / Save PDF</button>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const opened = window.open(url, '_blank', 'noopener,noreferrer');
    if (!opened) {
      const a = document.createElement('a');
      a.href = url;
      a.download = `tax-invoice-${invoiceNo}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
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
                const existingRefund = refundRequests.find(
                  (r) => r.subscription_payment_id === p.id || r.payment_uuid === p.uuid
                );
                const isPaid = (p.status || '').toLowerCase() === 'paid';
                const paidMs = p.paid_at ? new Date(p.paid_at).getTime() : NaN;
                const withinRefundWindow =
                  isPaid && !Number.isNaN(paidMs) && Date.now() - paidMs <= REFUND_WINDOW_MS;
                const canRequestRefund =
                  withinRefundWindow &&
                  (!existingRefund || existingRefund.status === 'rejected');

                return (
                  <tr
                    key={p.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="p-3.5 font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {displayDate ? new Date(displayDate).toLocaleDateString() : '—'}
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                          {p.merchant_reference}
                        </span>
                        {Array.isArray(p.items) && p.items.some((it) => it.item_type === 'addon') && (
                          <span className="px-1.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-[9px] font-extrabold uppercase">
                            {translateText('Add-ons')}
                          </span>
                        )}
                      </div>
                      {Array.isArray(p.items) && p.items.length > 0 ? (
                        <ul className="mt-1 space-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {p.items.map((item) => (
                            <li key={item.id}>
                              • {item.description} — {item.currency} {Number(item.total_amount).toFixed(2)}
                            </li>
                          ))}
                        </ul>
                      ) : p.tenant_subscription?.plan_name ? (
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {p.tenant_subscription.plan_name}
                        </p>
                      ) : null}
                    </td>
                    <td className="p-3.5 font-black text-slate-900 dark:text-slate-50 whitespace-nowrap">
                      {p.expected_currency} {Number(p.expected_amount).toFixed(2)}
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${statusPill(
                            p.status
                          )}`}
                        >
                          {translateText(
                            (p.status || '').toLowerCase() === 'paid' ? 'Payment Completed' : p.status
                          )}
                        </span>
                        {existingRefund && (
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase border ${
                              existingRefund.status === 'approved'
                                ? 'bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-500/25'
                                : existingRefund.status === 'rejected'
                                ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/25'
                                : 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/25'
                            }`}
                          >
                            {translateText(`Refund ${existingRefund.status}`)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {canRequestRefund && (
                          <button
                            type="button"
                            onClick={() => openRefundModal(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 text-amber-700 dark:text-amber-300 hover:bg-amber-100 text-[10px] font-extrabold cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>{translateText('Request Refund')}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDownloadReceipt(p)}
                          title={translateText('Download Receipt')}
                          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-brand dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {refundTarget && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
          onClick={() => setRefundTarget(null)}
          role="dialog"
          aria-modal="true"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmitRefundRequest}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-base font-black text-slate-900 dark:text-slate-50">
                {translateText('Request a Refund')}
              </h4>
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-xs space-y-0.5">
              <p className="font-mono font-bold text-slate-800 dark:text-slate-200">
                {refundTarget.merchant_reference}
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                {translateText('Paid')}: {refundTarget.expected_currency}{' '}
                {Number(refundTarget.paid_amount ?? refundTarget.expected_amount).toFixed(2)} ·{' '}
                {translateText('Eligible within 14 days of purchase')}
              </p>
            </div>

            {refundError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{refundError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setRefundType('full');
                  setRequestedAmount(
                    Number(refundTarget.paid_amount ?? refundTarget.expected_amount).toFixed(2)
                  );
                }}
                className={`p-2.5 rounded-xl border text-xs font-extrabold cursor-pointer ${
                  refundType === 'full'
                    ? 'bg-brand/10 border-brand text-brand dark:text-blue-300'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {translateText('Full Refund')}
              </button>
              <button
                type="button"
                onClick={() => setRefundType('partial')}
                className={`p-2.5 rounded-xl border text-xs font-extrabold cursor-pointer ${
                  refundType === 'partial'
                    ? 'bg-brand/10 border-brand text-brand dark:text-blue-300'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {translateText('Partial Refund')}
              </button>
            </div>

            {refundType === 'partial' && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  {translateText('Requested Amount')} ({refundTarget.expected_currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={Number(refundTarget.paid_amount ?? refundTarget.expected_amount)}
                  value={requestedAmount}
                  onChange={(e) => setRequestedAmount(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                {translateText('Reason')}
              </label>
              <select
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value as RefundReasonCode)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold"
              >
                {REFUND_REASONS.map((r) => (
                  <option key={r.code} value={r.code}>
                    {translateText(r.label)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                {translateText('Details (optional)')}
              </label>
              <textarea
                rows={2}
                maxLength={1000}
                value={refundDetails}
                onChange={(e) => setRefundDetails(e.target.value)}
                placeholder={translateText('Provide any extra details for our billing team...')}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
              >
                {translateText('Cancel')}
              </button>
              <button
                type="submit"
                disabled={submittingRefund}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                {submittingRefund && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{translateText('Submit Refund Request')}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
