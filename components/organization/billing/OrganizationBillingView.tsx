'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  Download,
  FileSpreadsheet,
  Loader2,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  Activity,
} from 'lucide-react';
import {
  BillingCurrencySummary,
  BillingHistoryItem,
  getBillingHistoryApi,
  getBillingSummaryApi,
  getPlatformBillingSubscriptionApi,
  getTenantRefundRequestsApi,
  PlatformSubscriptionRecord,
  SubscriptionRefundRequestRecord,
  TenantBillingUsage,
  withdrawRefundRequestApi,
} from '@/lib/api/billing';
import { useToast, useTranslation } from '@/components/common';

interface OrganizationBillingViewProps {
  initialTab?: 'overview' | 'invoices' | 'refunds' | 'activity';
}

export function OrganizationBillingView({
  initialTab = 'overview',
}: OrganizationBillingViewProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [tab, setTab] = useState<'overview' | 'invoices' | 'refunds' | 'activity'>(initialTab);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<BillingCurrencySummary>({
    currency: 'USD',
    total_paid: 0,
    total_refunded: 0,
    refund_pending: 0,
    net_paid: 0,
  });
  const [subscription, setSubscription] = useState<PlatformSubscriptionRecord | null>(null);
  const [usage, setUsage] = useState<TenantBillingUsage | null>(null);
  const [billingEvents, setBillingEvents] = useState<Array<Record<string, any>>>([]);
  const [history, setHistory] = useState<BillingHistoryItem[]>([]);
  const [refunds, setRefunds] = useState<SubscriptionRefundRequestRecord[]>([]);

  // History filters
  const [search, setSearch] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [refundStatus, setRefundStatus] = useState('all');
  const [withdrawingUuid, setWithdrawingUuid] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, histRes, refRes, subRes] = await Promise.allSettled([
        getBillingSummaryApi(),
        getBillingHistoryApi({
          q: search.trim() || undefined,
          payment_status: paymentStatus,
          refund_status: refundStatus,
          per_page: 50,
        }),
        getTenantRefundRequestsApi(),
        getPlatformBillingSubscriptionApi(),
      ]);

      if (sumRes.status === 'fulfilled' && sumRes.value?.data?.primary) {
        setSummary(sumRes.value.data.primary);
      }
      if (histRes.status === 'fulfilled' && Array.isArray(histRes.value?.data)) {
        setHistory(histRes.value.data);
      }
      if (refRes.status === 'fulfilled' && Array.isArray(refRes.value?.data)) {
        setRefunds(refRes.value.data);
      }
      if (subRes.status === 'fulfilled' && subRes.value?.data) {
        setSubscription(subRes.value.data.subscription ?? null);
        setUsage(subRes.value.data.usage ?? null);
        setBillingEvents(
          Array.isArray(subRes.value.data.billing_events) ? subRes.value.data.billing_events : []
        );
      }
    } finally {
      setLoading(false);
    }
  }, [search, paymentStatus, refundStatus]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleWithdraw = async (uuid: string) => {
    setWithdrawingUuid(uuid);
    try {
      const res = await withdrawRefundRequestApi(uuid);
      toast.success(res?.message || translateText('Refund request withdrawn.'));
      await loadAll();
    } catch (err: any) {
      toast.error(err?.message || translateText('Unable to withdraw refund request.'));
    } finally {
      setWithdrawingUuid(null);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Date',
      'Merchant Reference',
      'Plan',
      'Billing Cycle',
      'Amount',
      'Currency',
      'Payment Status',
      'Refund Status',
      'Refunded Amount',
    ];
    const rows = history.map((h) => [
      h.paid_at || h.created_at || '',
      h.merchant_reference,
      h.plan_name || '',
      h.billing_cycle || '',
      Number(h.paid_amount ?? h.expected_amount).toFixed(2),
      h.paid_currency || h.expected_currency,
      h.payment_status,
      h.refund_status || 'none',
      Number(h.refunded_amount || 0).toFixed(2),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `billing-history-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadReceipt = (h: BillingHistoryItem) => {
    const lines = [
      'CODEBRIDGE PLATFORM — OFFICIAL SUBSCRIPTION RECEIPT',
      '------------------------------------------------------',
      `Merchant Reference: ${h.merchant_reference}`,
      `Transaction ID:     ${h.tran_id || '—'}`,
      `Plan:               ${h.plan_name || 'Subscription'} (${h.billing_cycle || 'monthly'})`,
      `Paid Amount:        ${h.paid_currency || h.expected_currency} ${Number(h.paid_amount ?? h.expected_amount).toFixed(2)}`,
      `Payment Status:     ${String(h.payment_status || '').toUpperCase()}`,
      `Refund Status:      ${String(h.refund_status || 'NONE').toUpperCase()}`,
      `Refunded Amount:    ${h.paid_currency || h.expected_currency} ${Number(h.refunded_amount || 0).toFixed(2)}`,
      `Paid At:            ${h.paid_at ? new Date(h.paid_at).toLocaleString() : '—'}`,
      '------------------------------------------------------',
    ].join('\n');
    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt-${h.merchant_reference}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const curPrefix = summary.currency === 'USD' ? '$' : `${summary.currency} `;

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-5 font-sans">
      {/* Header */}
      <div className="bg-white dark:bg-[#111827] px-5 py-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand to-indigo-600 text-white flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50">
              {translateText('Billing History & Payment Receipts')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {translateText('Complete payment records, refund tracking, and subscription activity across all plans.')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/organization/modules"
            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold"
          >
            {translateText('Subscribed Modules')}
          </Link>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{translateText('Refresh')}</span>
          </button>
        </div>
      </div>

      {/* Billing Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800">
          <p className="text-[10px] font-extrabold uppercase text-slate-400">{translateText('Total Paid')}</p>
          <p className="text-xl font-black text-slate-900 dark:text-slate-50 mt-1">
            {curPrefix}{summary.total_paid.toFixed(2)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800">
          <p className="text-[10px] font-extrabold uppercase text-slate-400">{translateText('Total Refunded')}</p>
          <p className="text-xl font-black text-sky-600 dark:text-sky-400 mt-1">
            {curPrefix}{summary.total_refunded.toFixed(2)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-amber-200/80 dark:border-amber-500/25">
          <p className="text-[10px] font-extrabold uppercase text-amber-600 dark:text-amber-400">
            {translateText('Refund Pending')}
          </p>
          <p className="text-xl font-black text-amber-700 dark:text-amber-300 mt-1">
            {curPrefix}{summary.refund_pending.toFixed(2)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-emerald-200/80 dark:border-emerald-500/25">
          <p className="text-[10px] font-extrabold uppercase text-emerald-600 dark:text-emerald-400">
            {translateText('Net Paid')}
          </p>
          <p className="text-xl font-black text-emerald-700 dark:text-emerald-300 mt-1">
            {curPrefix}{summary.net_paid.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-[#111827] px-3 py-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex flex-wrap gap-1.5 text-xs font-bold">
        {(
          [
            { key: 'overview', label: 'Overview' },
            { key: 'invoices', label: 'Invoices & Receipts', count: history.length },
            { key: 'refunds', label: 'Refund Requests', count: refunds.length },
            { key: 'activity', label: 'Billing Activity', count: billingEvents.length },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-2 rounded-xl cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
              tab === t.key
                ? 'bg-brand text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <span>{translateText(t.label)}</span>
            {'count' in t && (
              <span className="px-1.5 py-0.5 rounded-md bg-black/10 dark:bg-white/10 text-[10px] font-extrabold">
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="p-12 bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{translateText('Loading billing records...')}</span>
        </div>
      ) : tab === 'overview' ? (
        <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase text-brand">
                {translateText('Active Subscription')}
              </p>
              <h2 className="text-lg font-black text-slate-900 dark:text-slate-50">
                {subscription?.plan_name || translateText('Free Default Plan')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {subscription?.cancel_at_period_end
                  ? translateText('Cancellation Scheduled')
                  : translateText(subscription?.status || 'active')}{' '}
                {subscription?.expires_at &&
                  `· ${translateText('Expires')} ${new Date(subscription.expires_at).toLocaleDateString()}`}
              </p>
            </div>
            <Link
              href="/organization/billing/renew"
              className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold shrink-0"
            >
              {translateText('Upgrade / Renew Plan')}
            </Link>
          </div>
          {usage && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800">
                <p className="text-slate-400 font-bold uppercase text-[10px]">{translateText('Stores')}</p>
                <p className="font-black text-slate-900 dark:text-slate-50 mt-0.5">
                  {usage.outlets_used} / {usage.max_outlets}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800">
                <p className="text-slate-400 font-bold uppercase text-[10px]">{translateText('Users')}</p>
                <p className="font-black text-slate-900 dark:text-slate-50 mt-0.5">
                  {usage.staff_used} / {usage.max_staff}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800">
                <p className="text-slate-400 font-bold uppercase text-[10px]">{translateText('Registers Limit')}</p>
                <p className="font-black text-slate-900 dark:text-slate-50 mt-0.5">{usage.max_registers}</p>
              </div>
            </div>
          )}
        </div>
      ) : tab === 'invoices' ? (
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
          <div className="p-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={translateText('Search reference or plan...')}
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                />
              </div>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold"
              >
                <option value="all">{translateText('All Payments')}</option>
                <option value="paid">{translateText('Paid')}</option>
                <option value="pending">{translateText('Pending')}</option>
                <option value="refunded">{translateText('Refunded')}</option>
              </select>
              <select
                value={refundStatus}
                onChange={(e) => setRefundStatus(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold"
              >
                <option value="all">{translateText('All Refunds')}</option>
                <option value="pending">{translateText('Refund Pending')}</option>
                <option value="approved">{translateText('Refund Approved')}</option>
                <option value="rejected">{translateText('Refund Rejected')}</option>
              </select>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-bold cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{translateText('Export CSV')}</span>
            </button>
          </div>

          {history.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              <Receipt className="w-6 h-6 mx-auto mb-2 text-slate-300" />
              {translateText('No payment history found.')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-800 text-[10px] font-extrabold uppercase text-slate-500">
                  <tr>
                    <th className="p-3.5">{translateText('Date')}</th>
                    <th className="p-3.5">{translateText('Reference')}</th>
                    <th className="p-3.5">{translateText('Plan')}</th>
                    <th className="p-3.5">{translateText('Amount')}</th>
                    <th className="p-3.5">{translateText('Payment')}</th>
                    <th className="p-3.5">{translateText('Refund')}</th>
                    <th className="p-3.5 text-right">{translateText('Receipt')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {history.map((h) => (
                    <tr key={h.uuid || h.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="p-3.5 font-bold whitespace-nowrap">
                        {h.paid_at || h.created_at
                          ? new Date((h.paid_at || h.created_at)!).toLocaleDateString()
                          : '—'}
                      </td>
                      <td className="p-3.5 font-mono text-[11px]">{h.merchant_reference}</td>
                      <td className="p-3.5 font-semibold">{h.plan_name || 'Subscription'}</td>
                      <td className="p-3.5 font-black whitespace-nowrap">
                        {h.paid_currency || h.expected_currency}{' '}
                        {Number(h.paid_amount ?? h.expected_amount).toFixed(2)}
                      </td>
                      <td className="p-3.5 uppercase font-bold text-[10px]">{h.payment_status}</td>
                      <td className="p-3.5 uppercase font-bold text-[10px]">
                        {h.refund_status ? h.refund_status : '—'}
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDownloadReceipt(h)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          title={translateText('Download Receipt')}
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : tab === 'refunds' ? (
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
          {refunds.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              <RotateCcw className="w-6 h-6 mx-auto mb-2 text-slate-300" />
              {translateText('No refund requests submitted yet.')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-800 text-[10px] font-extrabold uppercase text-slate-500">
                  <tr>
                    <th className="p-3.5">{translateText('Refund ID')}</th>
                    <th className="p-3.5">{translateText('Subscription')}</th>
                    <th className="p-3.5">{translateText('Original')}</th>
                    <th className="p-3.5">{translateText('Requested Refund')}</th>
                    <th className="p-3.5">{translateText('Status')}</th>
                    <th className="p-3.5 text-right">{translateText('Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {refunds.map((r) => (
                    <tr key={r.uuid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="p-3.5 font-mono font-bold text-[11px]">
                        {r.refund_reference || r.uuid.slice(0, 8)}
                      </td>
                      <td className="p-3.5 font-semibold">{r.plan_name || 'Subscription'}</td>
                      <td className="p-3.5">
                        {r.currency} {Number(r.original_amount ?? r.requested_amount).toFixed(2)}
                      </td>
                      <td className="p-3.5 font-black">
                        {r.currency} {Number(r.approved_amount ?? r.requested_amount).toFixed(2)}
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-slate-100 dark:bg-slate-800">
                          {translateText(r.status)}
                        </span>
                        {r.rejection_reason && (
                          <p className="text-[10px] text-rose-600 mt-0.5">{r.rejection_reason}</p>
                        )}
                      </td>
                      <td className="p-3.5 text-right">
                        {r.status === 'pending' ? (
                          <button
                            type="button"
                            disabled={withdrawingUuid === r.uuid}
                            onClick={() => handleWithdraw(r.uuid)}
                            className="px-3 py-1 rounded-lg bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            {translateText('Withdraw')}
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-400">
                            {r.provider_reference ? `Ref: ${r.provider_reference}` : '—'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5">
          {billingEvents.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              <Activity className="w-6 h-6 mx-auto mb-2 text-slate-300" />
              {translateText('No billing activity recorded yet.')}
            </div>
          ) : (
            billingEvents.map((ev, idx) => (
              <div
                key={ev.id ?? idx}
                className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-xs"
              >
                <span className="font-bold capitalize text-slate-800 dark:text-slate-200">
                  {String(ev.event_type || 'event').replace(/_/g, ' ')}
                </span>
                <span className="text-[11px] text-slate-500 font-mono">
                  {ev.created_at ? new Date(ev.created_at).toLocaleString() : '—'}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
