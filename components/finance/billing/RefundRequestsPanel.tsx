'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, XCircle, RefreshCw, Loader2, RotateCcw, AlertCircle } from 'lucide-react';
import {
  getSuperAdminRefundRequestsApi,
  reviewSuperAdminRefundRequestApi,
  SubscriptionRefundRequestRecord,
} from '@/lib/api/billing';
import { useTranslation } from '@/components/common';

interface RefundRequestsPanelProps {
  onToast?: (message: string, type?: 'success' | 'error') => void;
}

export function RefundRequestsPanel({ onToast }: RefundRequestsPanelProps) {
  const { translateText } = useTranslation();
  const onToastRef = useRef(onToast);
  useEffect(() => {
    onToastRef.current = onToast;
  }, [onToast]);
  const [items, setItems] = useState<SubscriptionRefundRequestRecord[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [loading, setLoading] = useState(true);
  const [reviewTarget, setReviewTarget] = useState<SubscriptionRefundRequestRecord | null>(null);
  const [reviewMode, setReviewMode] = useState<'approve' | 'reject'>('approve');
  const [approvedAmount, setApprovedAmount] = useState('');
  const [providerReference, setProviderReference] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [revokeAccess, setRevokeAccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getSuperAdminRefundRequestsApi(filter === 'all' ? undefined : filter);
      setItems(Array.isArray(res?.data) ? res.data : []);
    } catch (err: any) {
      onToastRef.current?.(err?.message || translateText('Failed to load refund requests.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [filter, translateText]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const openReview = (item: SubscriptionRefundRequestRecord, mode: 'approve' | 'reject') => {
    setReviewTarget(item);
    setReviewMode(mode);
    setApprovedAmount(Number(item.requested_amount || 0).toFixed(2));
    setProviderReference('');
    setAdminNotes('');
    setRevokeAccess(item.refund_type === 'full');
    setError(null);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;

    if (reviewMode === 'approve' && !providerReference.trim()) {
      setError(translateText('Provider transfer reference is required to approve a refund.'));
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await reviewSuperAdminRefundRequestApi(reviewTarget.uuid, {
        approve: reviewMode === 'approve',
        approved_amount: reviewMode === 'approve' ? Number(approvedAmount) : undefined,
        provider_reference: reviewMode === 'approve' ? providerReference.trim() : undefined,
        admin_notes: adminNotes.trim() || undefined,
        revoke_access: reviewMode === 'approve' ? revokeAccess : undefined,
      });
      onToast?.(res?.message || translateText('Refund request updated.'), 'success');
      setReviewTarget(null);
      await loadRequests();
    } catch (err: any) {
      setError(err?.message || translateText('Failed to update refund request.'));
    } finally {
      setSubmitting(false);
    }
  };

  const statusBadge = (status: string) => {
    if (status === 'approved') {
      return 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30';
    }
    if (status === 'rejected') {
      return 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30';
    }
    return 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30';
  };

  return (
    <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
      <div className="p-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-slate-900 dark:text-slate-50">
            {translateText('Customer Refund Approval Queue')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {translateText('Review 14-day refund requests, record bank/provider transfer references, and approve full or partial refunds.')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-[11px] font-bold">
            {(['all', 'pending', 'approved', 'rejected'] as const).map((statusKey) => (
              <button
                key={statusKey}
                type="button"
                onClick={() => setFilter(statusKey)}
                className={`px-2.5 py-1 rounded-lg capitalize cursor-pointer transition-colors ${
                  filter === statusKey
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {translateText(statusKey)}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={loadRequests}
            disabled={loading}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-blue-600 cursor-pointer disabled:opacity-50"
            title={translateText('Refresh')}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-10 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{translateText('Loading refund requests...')}</span>
        </div>
      ) : items.length === 0 ? (
        <div className="p-10 text-center space-y-1.5">
          <RotateCcw className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
            {translateText('No refund requests found')}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-800 text-[10px] font-extrabold uppercase text-slate-500 dark:text-slate-400">
              <tr>
                <th className="p-3.5">{translateText('Organization')}</th>
                <th className="p-3.5">{translateText('Receipt / Plan')}</th>
                <th className="p-3.5">{translateText('Refund Amount')}</th>
                <th className="p-3.5">{translateText('Reason')}</th>
                <th className="p-3.5">{translateText('Status')}</th>
                <th className="p-3.5 text-right">{translateText('Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((item) => (
                <tr key={item.uuid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="p-3.5">
                    <p className="font-bold text-slate-900 dark:text-slate-100">
                      {item.tenant_name || `Tenant #${item.tenant_id}`}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {item.requester_email || item.tenant_code || ''}
                    </p>
                  </td>
                  <td className="p-3.5">
                    <p className="font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200">
                      {item.merchant_reference || '—'}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {item.plan_name || 'Subscription'}
                    </p>
                  </td>
                  <td className="p-3.5 whitespace-nowrap">
                    <p className="font-black text-slate-900 dark:text-slate-50">
                      {item.currency} {Number(item.approved_amount ?? item.requested_amount).toFixed(2)}
                    </p>
                    <span className="text-[10px] uppercase font-bold text-slate-400">
                      {item.refund_type}
                    </span>
                  </td>
                  <td className="p-3.5 max-w-[220px]">
                    <p className="font-semibold text-slate-700 dark:text-slate-300 capitalize">
                      {item.reason.replace(/_/g, ' ')}
                    </p>
                    {item.details && (
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate" title={item.details}>
                        {item.details}
                      </p>
                    )}
                    {item.provider_reference && (
                      <p className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                        Ref: {item.provider_reference}
                      </p>
                    )}
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${statusBadge(
                        item.status
                      )}`}
                    >
                      {translateText(item.status)}
                    </span>
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap">
                    {item.status === 'pending' ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openReview(item, 'approve')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{translateText('Approve')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openReview(item, 'reject')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 text-rose-600 dark:text-rose-400 text-[11px] font-bold cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{translateText('Reject')}</span>
                        </button>
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-400">
                        {item.reviewed_at ? new Date(item.reviewed_at).toLocaleDateString() : 'Reviewed'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {reviewTarget && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
          onClick={() => setReviewTarget(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmitReview}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4"
          >
            <h4 className="text-base font-black text-slate-900 dark:text-slate-50">
              {reviewMode === 'approve'
                ? translateText('Approve Refund Request')
                : translateText('Reject Refund Request')}
            </h4>

            <p className="text-xs text-slate-600 dark:text-slate-400">
              {reviewTarget.tenant_name} · <span className="font-mono">{reviewTarget.merchant_reference}</span>
            </p>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {reviewMode === 'approve' && (
              <>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    {translateText('Approved Refund Amount')} ({reviewTarget.currency})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={Number(reviewTarget.payment_paid_amount || reviewTarget.requested_amount)}
                    value={approvedAmount}
                    onChange={(e) => setApprovedAmount(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    {translateText('Provider Transfer Reference')} *
                  </label>
                  <input
                    type="text"
                    value={providerReference}
                    onChange={(e) => setProviderReference(e.target.value)}
                    placeholder="e.g. BAKONG-TXN-12345"
                    required
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={revokeAccess}
                    onChange={(e) => setRevokeAccess(e.target.checked)}
                    className="accent-rose-600"
                  />
                  <span>{translateText('Revoke subscription access immediately (automatic on full refund)')}</span>
                </label>
              </>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                {translateText('Admin Notes (Optional)')}
              </label>
              <textarea
                rows={2}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
              >
                {translateText('Cancel')}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-extrabold cursor-pointer disabled:opacity-60 ${
                  reviewMode === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {reviewMode === 'approve' ? translateText('Confirm Approval') : translateText('Confirm Rejection')}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
