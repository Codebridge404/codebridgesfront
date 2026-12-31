'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Loader2, X } from 'lucide-react';
import {
  cancelPlatformSubscriptionApi,
  CancellationReasonCode,
  getSubscriptionRefundPreviewApi,
  PlatformSubscriptionRecord,
  SubscriptionRefundPreview,
} from '@/lib/api/billing';
import { useToast, useTranslation } from '@/components/common';

interface CancelSubscriptionModalProps {
  subscription: PlatformSubscriptionRecord;
  planDisplayName: string;
  onClose: () => void;
  onCancelled: () => Promise<void>;
}

const CANCELLATION_REASONS: Array<{ code: CancellationReasonCode; label: string }> = [
  { code: 'too_expensive', label: 'Too expensive' },
  { code: 'missing_features', label: 'Missing features' },
  { code: 'technical_issues', label: 'Technical issues' },
  { code: 'switching_platform', label: 'Switching to another platform' },
  { code: 'no_longer_needed', label: 'No longer needed' },
  { code: 'business_closed', label: 'Business closed' },
  { code: 'other', label: 'Other' },
];

export function CancelSubscriptionModal({
  subscription,
  planDisplayName,
  onClose,
  onCancelled,
}: CancelSubscriptionModalProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [reason, setReason] = useState<CancellationReasonCode>('too_expensive');
  const [feedback, setFeedback] = useState('');
  const [cancelOption, setCancelOption] = useState<'period_end' | 'cancel_and_refund'>('period_end');
  const [refundPreview, setRefundPreview] = useState<SubscriptionRefundPreview | null>(null);
  const [createdRefundRef, setCreatedRefundRef] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!subscription.uuid) return;
    let cancelled = false;
    getSubscriptionRefundPreviewApi(subscription.uuid)
      .then((res) => {
        if (!cancelled && res?.data) {
          setRefundPreview(res.data);
        }
      })
      .catch(() => {
        // Non-blocking preview
      });
    return () => {
      cancelled = true;
    };
  }, [subscription.uuid]);

  const formattedExpiry = subscription.expires_at
    ? new Date(subscription.expires_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : translateText('the end of your billing period');

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subscription.uuid) {
      setError(translateText('Subscription identifier is missing. Please refresh and try again.'));
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const wantRefund = cancelOption === 'cancel_and_refund' && Boolean(refundPreview?.eligible);
      const res = await cancelPlatformSubscriptionApi(subscription.uuid, {
        reason,
        feedback: feedback.trim() || undefined,
        confirm: true,
        ...(wantRefund ? { request_refund: true } : {}),
      });
      toast.success(
        res?.message || translateText('Subscription cancellation scheduled.')
      );
      await onCancelled();
      if (res?.data?.refund_request?.uuid) {
        setCreatedRefundRef(
          res.data.refund_request.refund_reference || res.data.refund_request.uuid
        );
      } else {
        onClose();
      }
    } catch (err: any) {
      setError(
        err?.message ||
          translateText('Unable to schedule cancellation right now. Please try again.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-subscription-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3
              id="cancel-subscription-title"
              className="text-base font-black text-slate-900 dark:text-slate-50"
            >
              {translateText('Cancel your subscription?')}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={translateText('Close')}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {createdRefundRef ? (
          <div className="p-6 space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-black text-emerald-900 dark:text-emerald-200">
                  {translateText('Cancellation Scheduled · Refund Pending Review')}
                </p>
                <p className="text-emerald-800/90 dark:text-emerald-300/90">
                  {translateText('Refund Reference')}:{' '}
                  <span className="font-mono font-bold">{createdRefundRef}</span>.{' '}
                  {translateText('Your refund request will be reviewed by the platform administrator.')}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <Link
                href="/organization/billing/refunds"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold"
              >
                {translateText('Track Refund Request')}
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
              >
                {translateText('Done')}
              </button>
            </div>
          </div>
        ) : (
        <form onSubmit={handleConfirm} className="p-6 space-y-4">
          <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/25 space-y-1.5 text-xs">
            <p className="font-bold text-amber-950 dark:text-amber-200">
              {translateText('You will continue to have access to')}{' '}
              <span className="font-black">{planDisplayName}</span>{' '}
              {translateText('until')}{' '}
              <span className="font-black">{formattedExpiry}</span>.
            </p>
            <p className="text-amber-800/90 dark:text-amber-300/90">
              {translateText(
                'After this date, access provided by this subscription will end. Your business data and payment history will be preserved.'
              )}
            </p>
          </div>

          {refundPreview?.eligible && (
            <div className="space-y-2">
              <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                {translateText('Cancellation options')}
              </p>
              <div className="space-y-2">
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold cursor-pointer">
                  <input
                    type="radio"
                    name="cancel_option"
                    checked={cancelOption === 'period_end'}
                    onChange={() => setCancelOption('period_end')}
                    className="accent-brand"
                  />
                  <span>{translateText('Cancel at the end of the paid period')}</span>
                </label>
                <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-blue-200 dark:border-blue-500/30 bg-blue-50/60 dark:bg-blue-500/10 text-xs font-semibold cursor-pointer">
                  <input
                    type="radio"
                    name="cancel_option"
                    checked={cancelOption === 'cancel_and_refund'}
                    onChange={() => setCancelOption('cancel_and_refund')}
                    className="mt-0.5 accent-brand"
                  />
                  <div className="space-y-0.5">
                    <p className="font-extrabold text-blue-900 dark:text-blue-200">
                      {translateText('Cancel and request a refund')}
                    </p>
                    <p className="text-[11px] text-blue-800/90 dark:text-blue-300/90">
                      {translateText('Original payment')}: {refundPreview.currency}{' '}
                      {Number(refundPreview.original_amount).toFixed(2)} ·{' '}
                      {translateText('Estimated eligible refund')}:{' '}
                      <strong>
                        {refundPreview.currency} {Number(refundPreview.estimated_refund_amount).toFixed(2)}
                      </strong>{' '}
                      ({translateText('Pending review')})
                    </p>
                  </div>
                </label>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 text-rose-700 dark:text-rose-300 text-xs font-bold">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
              {translateText('Why are you cancelling?')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CANCELLATION_REASONS.map((item) => {
                const selected = reason === item.code;
                return (
                  <label
                    key={item.code}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                      selected
                        ? 'bg-rose-50/70 dark:bg-rose-500/10 border-rose-300 dark:border-rose-500/40 text-rose-900 dark:text-rose-200'
                        : 'bg-slate-50/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="cancellation_reason"
                      value={item.code}
                      checked={selected}
                      onChange={() => setReason(item.code)}
                      className="accent-rose-600"
                    />
                    <span>{translateText(item.label)}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cancellation-feedback"
              className="text-xs font-bold text-slate-700 dark:text-slate-300 block"
            >
              {translateText('Additional feedback (optional)')}
            </label>
            <textarea
              id="cancellation-feedback"
              rows={3}
              maxLength={1000}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder={translateText('Tell us how we can improve...')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/30"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              {translateText('Keep Subscription')}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-xs cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{translateText('Confirm Cancellation')}</span>
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
