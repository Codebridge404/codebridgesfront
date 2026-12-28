/**
 * Author: Antigravity Team
 * Date: 2026-12-16
 * Task: ISSUe-FE-7 & Organization-FE-8 - Tenant Self-Service Platform Billing & Checkout Tab
 */

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CreditCard,
  RefreshCw,
  CheckCircle2,
  Clock,
  Tag,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import {
  PlatformPaymentRecord,
  PlatformSubscriptionRecord,
  getPlatformBillingPaymentsApi,
  getPlatformBillingSubscriptionApi,
  initiatePlatformCheckoutApi,
} from '@/lib/api/billing';

export function WorkspaceBillingTab() {
  const [subscription, setSubscription] = useState<PlatformSubscriptionRecord | null>(null);
  const [payments, setPayments] = useState<PlatformPaymentRecord[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [quotaUsage, setQuotaUsage] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPlanId, setSelectedPlanId] = useState<number | ''>('');
  const [providerAccountId, setProviderAccountId] = useState<number>(1);
  const [promoCode, setPromoCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadBilling = useCallback(async () => {
    setLoading(true);
    try {
      const [subRes, payRes, plansRes, quotaRes] = await Promise.allSettled([
        getPlatformBillingSubscriptionApi(),
        getPlatformBillingPaymentsApi(),
        apiFetch('/tenants/subscription-plans?plan_type=family'),
        apiFetch('/tenants/quota-usage'),
      ]);

      if (subRes.status === 'fulfilled' && subRes.value?.data) {
        setSubscription(subRes.value.data.subscription || null);
      }
      if (payRes.status === 'fulfilled' && Array.isArray(payRes.value?.data)) {
        setPayments(payRes.value.data);
      }
      if (plansRes.status === 'fulfilled') {
        const list = Array.isArray(plansRes.value?.data) ? plansRes.value.data : [];
        setPlans(list);
        if (list.length > 0 && selectedPlanId === '') {
          setSelectedPlanId(Number(list[0].id));
        }
      }
      if (quotaRes.status === 'fulfilled') {
        setQuotaUsage(quotaRes.value?.data || quotaRes.value || null);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedPlanId]);

  useEffect(() => {
    loadBilling();
  }, [loadBilling]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlanId) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await initiatePlatformCheckoutApi({
        plan_id: Number(selectedPlanId),
        provider_account_id: Number(providerAccountId),
        promo_code: promoCode.trim() ? promoCode.trim().toUpperCase() : undefined,
      });
      const ref = res?.data?.payment?.merchant_reference;
      setFeedback({
        type: 'success',
        text: `Checkout initiated${ref ? ` (Ref: ${ref})` : ''}. Complete payment with your selected gateway to activate entitlements.`,
      });
      setPromoCode('');
      loadBilling();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Unable to initiate subscription checkout.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {feedback && (
        <div
          className={`px-4 py-3 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Current Subscription Summary */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-subtle text-brand flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900">Active Platform Plan &amp; Quotas</h2>
              <p className="text-xs text-slate-500">Live CodeBridges subscription status and workspace capacity</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadBilling}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="py-6 text-center text-xs text-slate-400 font-semibold">Loading subscription details...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70">
              <div className="text-[10px] font-black uppercase text-slate-400">Current Plan</div>
              <div className="text-base font-black text-slate-900 mt-1">
                {subscription?.plan_name || 'Free / Trial Tier'}
              </div>
              <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-brand-subtle text-brand">
                {subscription?.status || 'trial'}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70">
              <div className="text-[10px] font-black uppercase text-slate-400">Billing Cycle &amp; Price</div>
              <div className="text-base font-black text-slate-900 mt-1">
                {subscription
                  ? `${subscription.currency || 'USD'} ${Number(subscription.agreed_price || 0).toFixed(2)}`
                  : '—'}
              </div>
              <div className="text-[11px] text-slate-500 font-medium mt-1 capitalize">
                {subscription?.billing_cycle || 'monthly'}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70">
              <div className="text-[10px] font-black uppercase text-slate-400">Renewal / Expiry</div>
              <div className="text-sm font-black text-slate-900 mt-1 inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                {subscription?.expires_at ? new Date(subscription.expires_at).toLocaleDateString() : '—'}
              </div>
              {subscription?.grace_period_ends_at && (
                <div className="text-[11px] text-amber-700 font-semibold mt-1">
                  Grace until {new Date(subscription.grace_period_ends_at).toLocaleDateString()}
                </div>
              )}
            </div>
          </div>
        )}

        {quotaUsage && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            {[
              { label: 'Outlets', used: quotaUsage.outlets_used ?? quotaUsage.used?.outlets, max: quotaUsage.max_outlets ?? quotaUsage.limits?.outlets },
              { label: 'Users / Staff', used: quotaUsage.users_used ?? quotaUsage.used?.users, max: quotaUsage.max_users ?? quotaUsage.limits?.users },
              { label: 'Registers', used: quotaUsage.registers_used ?? quotaUsage.used?.registers, max: quotaUsage.max_registers ?? quotaUsage.limits?.registers },
            ].map((q) => (
              <div key={q.label} className="p-3 rounded-xl border border-slate-100 bg-white">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span>{q.label}</span>
                  <span className="font-mono">
                    {q.used ?? 0} / {q.max ?? '∞'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Plan Upgrade / Renewal Checkout */}
      <form
        onSubmit={handleCheckout}
        className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <h3 className="text-sm font-black text-slate-900">Upgrade or Renew Subscription</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Select Plan</label>
            <select
              value={selectedPlanId}
              onChange={(e) => setSelectedPlanId(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
            >
              {plans.length === 0 ? (
                <option value="">No active plans available</option>
              ) : (
                plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.currency || 'USD'} {Number(p.price ?? p.monthly_price ?? 0).toFixed(2)}
                  </option>
                ))
              )}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Provider Account ID</label>
            <input
              type="number"
              min={1}
              required
              value={providerAccountId}
              onChange={(e) => setProviderAccountId(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-semibold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              <span className="inline-flex items-center gap-1">
                <Tag className="w-3 h-3" /> Promo Code (Optional)
              </span>
            </label>
            <input
              type="text"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              placeholder="e.g., LAUNCH25"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold uppercase"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting || !selectedPlanId}
            className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Creating Checkout...' : 'Initiate Checkout'}
          </button>
        </div>
      </form>

      {/* Payment History Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100">
          <h3 className="text-sm font-black text-slate-900">Billing Payment History ({payments.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <th className="px-4 py-2.5">Reference</th>
                <th className="px-4 py-2.5">Amount</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Paid / Verified At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-400 font-semibold">
                    No subscription payments recorded yet.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.uuid || p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono font-bold text-slate-800">{p.merchant_reference}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-700">
                      {p.expected_currency} {Number(p.expected_amount || 0).toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          p.status === 'paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : p.status === 'pending'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-500">
                      {p.paid_at ? new Date(p.paid_at).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
