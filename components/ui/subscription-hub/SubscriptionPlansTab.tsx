/**
 * Author: Antigravity Team
 * Date: 2026-12-27
 * Task: End-to-End Platform Subscription Checkout & Billing Flow
 */

'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Tag,
  Loader2,
  AlertCircle,
  Copy,
  Check,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';
import { SubscriptionPlan } from '@/components/finance/billing/types';
import {
  initiatePlatformCheckoutApi,
  ModuleAccessItem,
  PlatformPaymentRecord,
  PlatformSubscriptionRecord,
  TenantPaymentProviderOption,
} from '@/lib/api';
import { AppIcons } from '@/components/ui/icons';
import { useToast, useTranslation } from '@/components/common';

interface SubscriptionPlansTabProps {
  plans: SubscriptionPlan[];
  initialSelectedPlan?: SubscriptionPlan | null;
  initialModuleKey?: string | null;
  currentPlan?: SubscriptionPlan;
  activeSubscription: PlatformSubscriptionRecord | null;
  subscriptions?: PlatformSubscriptionRecord[];
  moduleAccess?: ModuleAccessItem[];
  providers: TenantPaymentProviderOption[];
  billingPeriod: 'monthly' | 'annual';
  onToggleBillingPeriod: (period: 'monthly' | 'annual') => void;
  onCheckoutCompleted: () => Promise<void>;
  onViewInvoices: () => void;
}

export function SubscriptionPlansTab({
  plans,
  initialSelectedPlan = null,
  initialModuleKey = null,
  currentPlan,
  activeSubscription,
  subscriptions = [],
  moduleAccess = [],
  providers,
  billingPeriod,
  onToggleBillingPeriod,
  onCheckoutCompleted,
  onViewInvoices,
}: SubscriptionPlansTabProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(
    initialSelectedPlan ?? null
  );
  const [selectedProviderId, setSelectedProviderId] = useState<number>(providers[0]?.id ?? 0);
  const [promoCode, setPromoCode] = useState('');
  const [scheduleAfterExisting, setScheduleAfterExisting] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [createdPayment, setCreatedPayment] = useState<PlatformPaymentRecord | null>(null);
  const [checkoutMeta, setCheckoutMeta] = useState<{
    change_type?: 'new' | 'renewal' | 'upgrade' | 'downgrade' | 'switch' | null;
    proration_credit?: number;
    scheduled_starts_at?: string | null;
  } | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const lastInitialPlanIdRef = useRef<string | number | null>(initialSelectedPlan?.id ?? null);
  const [openedFromInitialModule, setOpenedFromInitialModule] = useState<boolean>(
    Boolean(initialSelectedPlan && initialModuleKey)
  );
  const [requestedModuleUnavailable, setRequestedModuleUnavailable] = useState(false);

  const hasActiveModuleSub = subscriptions.some((s) => s.plan_type === 'module' && s.status === 'active');

  const activeFamilySub =
    subscriptions.find((s) => s.plan_type === 'family' && s.status === 'active' && Boolean(s.expires_at)) ||
    (activeSubscription?.plan_type === 'family' && activeSubscription.status === 'active' && activeSubscription.expires_at
      ? activeSubscription
      : null);

  useEffect(() => {
    const nextId = initialSelectedPlan?.id ?? null;
    if (initialSelectedPlan && nextId !== lastInitialPlanIdRef.current) {
      lastInitialPlanIdRef.current = nextId;
      setOpenedFromInitialModule(Boolean(initialModuleKey));
      setRequestedModuleUnavailable(false);
      setSelectedPlan(initialSelectedPlan);
      setSelectedProviderId((prev) => prev || (providers[0]?.id ?? 0));
      setPromoCode('');
      setScheduleAfterExisting(initialSelectedPlan.plan_type === 'family' && hasActiveModuleSub);
      setCheckoutError(null);
      setCreatedPayment(null);
      setCheckoutMeta(null);
    } else if (
      openedFromInitialModule &&
      (!initialSelectedPlan || !initialModuleKey)
    ) {
      lastInitialPlanIdRef.current = null;
      if (!createdPayment) {
        setRequestedModuleUnavailable(true);
        setCheckoutError(
          translateText('The requested module is no longer available on this plan. Please select a plan again.')
        );
      }
    }
  }, [initialSelectedPlan, initialModuleKey, openedFromInitialModule, providers, hasActiveModuleSub, createdPayment, translateText]);

  useEffect(() => {
    const isStillValid = providers.some((p) => p.id === selectedProviderId);
    if (!isStillValid) {
      setSelectedProviderId(providers[0]?.id ?? 0);
    }
  }, [providers, selectedProviderId]);

  const openCheckoutForPlan = (plan: SubscriptionPlan) => {
    setOpenedFromInitialModule(false);
    setRequestedModuleUnavailable(false);
    setSelectedPlan(plan);
    setSelectedProviderId(providers[0]?.id ?? 0);
    setPromoCode('');
    setScheduleAfterExisting(plan.plan_type === 'family' && hasActiveModuleSub);
    setCheckoutError(null);
    setCreatedPayment(null);
    setCheckoutMeta(null);
  };

  const hasValidProvider = providers.some((p) => p.id === selectedProviderId);
  const resolvedCheckoutModuleKey =
    selectedPlan?.plan_type === 'module'
      ? openedFromInitialModule
        ? (initialModuleKey && selectedPlan.module_keys?.includes(initialModuleKey) ? initialModuleKey : undefined)
        : (initialModuleKey && selectedPlan.module_keys?.includes(initialModuleKey)
            ? initialModuleKey
            : selectedPlan.module_keys?.[0])
      : undefined;
  const isModuleSelectionValid =
    selectedPlan?.plan_type !== 'module' || (!requestedModuleUnavailable && Boolean(resolvedCheckoutModuleKey));

  const handleConfirmCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    if (!isModuleSelectionValid) {
      setCheckoutError(
        translateText('The requested module is no longer available on this plan. Please select a plan again.')
      );
      return;
    }
    if (!hasValidProvider) {
      setCheckoutError(translateText('No active payment provider is configured. Please contact platform support.'));
      return;
    }

    setSubmitting(true);
    setCheckoutError(null);
    try {
      const res = await initiatePlatformCheckoutApi({
        plan_id: Number(selectedPlan.id),
        provider_account_id: Number(selectedProviderId),
        promo_code: promoCode.trim() || undefined,
        billing_cycle: billingPeriod,
        module_id: resolvedCheckoutModuleKey,
        schedule_after_existing: selectedPlan.plan_type === 'family' && hasActiveModuleSub ? scheduleAfterExisting : undefined,
      });

      if (res?.data?.payment) {
        setCreatedPayment(res.data.payment);
        setCheckoutMeta({
          change_type: res.data.change_type ?? null,
          proration_credit: Number(res.data.proration_credit ?? 0),
          scheduled_starts_at: res.data.scheduled_starts_at ?? null,
        });
        toast.success(translateText('Checkout initiated! Complete payment to activate your plan.'));
        await onCheckoutCompleted();
      } else {
        setCheckoutError(res?.message || translateText('Could not initiate checkout.'));
      }
    } catch (err: any) {
      setCheckoutError(err?.message || translateText('Checkout failed. Please verify your details and try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyRef = (ref: string) => {
    navigator.clipboard.writeText(ref);
    setCopiedRef(true);
    toast.success(translateText('Payment reference copied to clipboard.'));
    setTimeout(() => setCopiedRef(false), 2000);
  };

  // Step 2: Checkout Confirmation / Payment Reference Screen
  if (selectedPlan) {
    const planPrice = billingPeriod === 'monthly' ? selectedPlan.priceMonthly : selectedPlan.priceAnnual;
    const currency = selectedPlan.currency || 'USD';

    // Determine expected Family plan transition for pre-checkout preview
    let familyPreviewType: 'renewal' | 'upgrade' | 'downgrade' | null = null;
    if (selectedPlan.plan_type === 'family' && activeFamilySub && activeFamilySub.expires_at) {
      const expiresAtMs = new Date(activeFamilySub.expires_at).getTime();
      if (!Number.isNaN(expiresAtMs) && expiresAtMs > Date.now()) {
        const samePlan =
          activeFamilySub.plan_id != null && Number(activeFamilySub.plan_id) === Number(selectedPlan.id);
        if (samePlan) {
          familyPreviewType = 'renewal';
        } else {
          const existingMonthlyRate =
            activeFamilySub.billing_cycle === 'annual'
              ? Number(activeFamilySub.agreed_price || 0) / 12
              : Number(activeFamilySub.agreed_price || 0);
          const targetMonthlyRate =
            billingPeriod === 'annual'
              ? Number(selectedPlan.priceAnnual || 0) / 12
              : Number(selectedPlan.priceMonthly || 0);
          if (targetMonthlyRate > existingMonthlyRate) {
            familyPreviewType = 'upgrade';
          } else if (targetMonthlyRate < existingMonthlyRate) {
            familyPreviewType = 'downgrade';
          }
        }
      }
    }

    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedPlan(null);
              setCreatedPayment(null);
              setCheckoutMeta(null);
              setCheckoutError(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{translateText('Back to Plans')}</span>
          </button>
          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
            {translateText('Server-Verified Billing Checkout')}
          </span>
        </div>

        {createdPayment ? (
          <div className="p-6 rounded-3xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/90 dark:border-emerald-500/25 space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-black text-emerald-900 dark:text-emerald-200">
                  {translateText('Checkout Order Created')}
                </h4>
                <p className="text-xs text-emerald-800/90 dark:text-emerald-300/90 mt-0.5">
                  {checkoutMeta?.change_type === 'downgrade' && checkoutMeta?.scheduled_starts_at
                    ? translateText(
                        'Complete the payment below to schedule your downgrade. Your current plan stays active until it expires.'
                      )
                    : translateText(
                        'Complete the payment with your selected provider using the reference below. Your plan activates automatically once verified.'
                      )}
                </p>
              </div>
            </div>

            {checkoutMeta?.change_type === 'upgrade' && Number(checkoutMeta?.proration_credit || 0) > 0 && (
              <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200/90 dark:border-blue-500/25 text-xs text-blue-900 dark:text-blue-200 flex items-center justify-between gap-3">
                <span className="font-bold">
                  {translateText('Proration Credit Applied (Unused Current Plan)')}
                </span>
                <span className="font-black text-emerald-700 dark:text-emerald-300 shrink-0">
                  -{createdPayment.expected_currency} {Number(checkoutMeta.proration_credit).toFixed(2)}
                </span>
              </div>
            )}

            {checkoutMeta?.change_type === 'downgrade' && checkoutMeta?.scheduled_starts_at && (
              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/90 dark:border-amber-500/25 text-xs text-amber-900 dark:text-amber-200">
                <span className="font-black">{translateText('Scheduled Downgrade')}:</span>{' '}
                {translateText('Starts on')}{' '}
                <span className="font-bold">
                  {new Date(checkoutMeta.scheduled_starts_at).toLocaleDateString()}
                </span>
                . {translateText('Your current Family plan remains active until then.')}
              </div>
            )}

            {checkoutMeta?.change_type === 'renewal' && (
              <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/90 dark:border-indigo-500/25 text-xs text-indigo-900 dark:text-indigo-200">
                <span className="font-black">{translateText('Plan Renewal')}:</span>{' '}
                {translateText('Extends your existing subscription expiration date once payment is verified.')}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-white dark:bg-[#111827] border border-emerald-200/80 dark:border-slate-800">
                <p className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                  {translateText('Merchant Reference')}
                </p>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <span className="font-mono text-xs font-black text-slate-900 dark:text-slate-50 truncate">
                    {createdPayment.merchant_reference}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyRef(createdPayment.merchant_reference)}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-brand cursor-pointer shrink-0"
                    title={translateText('Copy reference')}
                  >
                    {copiedRef ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white dark:bg-[#111827] border border-emerald-200/80 dark:border-slate-800">
                <p className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                  {translateText('Amount Due')}
                </p>
                <p className="text-base font-black text-slate-900 dark:text-slate-50 mt-0.5">
                  {createdPayment.expected_currency} {Number(createdPayment.expected_amount).toFixed(2)}
                </p>
                {createdPayment.expires_at && (
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {translateText('Expires')}: {new Date(createdPayment.expires_at).toLocaleString()}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onViewInvoices}
                className="px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold shadow-xs cursor-pointer"
              >
                {translateText('View in Invoices & Receipts')}
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleConfirmCheckout}
            className="p-5 sm:p-6 rounded-3xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 space-y-5"
          >
            {/* Selected Plan Summary */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-slate-800">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-brand dark:text-blue-400">
                  {translateText('Selected Plan')}
                </p>
                <h4 className="text-base font-black text-slate-900 dark:text-slate-50 mt-0.5">
                  {selectedPlan.name}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {translateText('Up to')} {selectedPlan.maxOutlets} {translateText('Store Outlets')} ·{' '}
                  {selectedPlan.maxStaff} {translateText('Staff Accounts')} ·{' '}
                  {selectedPlan.maxRegisters} {translateText('POS Registers')}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xl font-black text-slate-900 dark:text-slate-50">
                  {currency === 'USD' ? '$' : `${currency} `}
                  {planPrice.toFixed(2)}
                </p>
                <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase">
                  {billingPeriod === 'annual' ? translateText('Annual Billing') : translateText('Monthly Billing')}
                </p>
              </div>
            </div>

            {familyPreviewType === 'upgrade' && (
              <div className="p-3.5 rounded-2xl bg-blue-50/80 dark:bg-blue-500/10 border border-blue-200/80 dark:border-blue-500/25 text-xs text-blue-900 dark:text-blue-200 space-y-0.5">
                <p className="font-black">{translateText('Prorated Upgrade')}</p>
                <p className="text-blue-800/90 dark:text-blue-300/90">
                  {translateText(
                    'Unused credit from your active Family plan is automatically deducted by the server. Your upgraded plan runs for 1 full billing cycle upon payment.'
                  )}
                </p>
              </div>
            )}

            {familyPreviewType === 'downgrade' && activeFamilySub?.expires_at && (
              <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/25 text-xs text-amber-900 dark:text-amber-200 space-y-0.5">
                <p className="font-black">{translateText('Scheduled Downgrade')}</p>
                <p className="text-amber-800/90 dark:text-amber-300/90">
                  {translateText('Your current plan stays active until')}{' '}
                  <span className="font-bold">
                    {new Date(activeFamilySub.expires_at).toLocaleDateString()}
                  </span>
                  . {translateText('This plan will start automatically after it expires.')}
                </p>
              </div>
            )}

            {familyPreviewType === 'renewal' && (
              <div className="p-3.5 rounded-2xl bg-indigo-50/80 dark:bg-indigo-500/10 border border-indigo-200/80 dark:border-indigo-500/25 text-xs text-indigo-900 dark:text-indigo-200 space-y-0.5">
                <p className="font-black">{translateText('Same-Plan Renewal')}</p>
                <p className="text-indigo-800/90 dark:text-indigo-300/90">
                  {translateText('Renewing adds another billing cycle to your current expiration date.')}
                </p>
              </div>
            )}

            {/* Billing Cycle Selector (Monthly / Yearly) */}
            <div className="space-y-2">
              <label className="text-xs font-extrabold text-slate-700 dark:text-slate-200 block">
                {translateText('Billing Cycle')}
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onToggleBillingPeriod('monthly')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    billingPeriod === 'monthly'
                      ? 'bg-white dark:bg-[#111827] border-brand ring-2 ring-brand/15 shadow-xs'
                      : 'bg-white/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div>
                    <p className="text-xs font-black text-slate-900 dark:text-slate-50">
                      {translateText('Monthly')}
                    </p>
                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      {currency === 'USD' ? '$' : `${currency} `}
                      {selectedPlan.priceMonthly.toFixed(2)}/{translateText('mo')}
                    </p>
                  </div>
                  {billingPeriod === 'monthly' && (
                    <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleBillingPeriod('annual')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    billingPeriod === 'annual'
                      ? 'bg-white dark:bg-[#111827] border-brand ring-2 ring-brand/15 shadow-xs'
                      : 'bg-white/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-black text-slate-900 dark:text-slate-50">
                        {translateText('Yearly')}
                      </p>
                      {selectedPlan.priceMonthly > 0 &&
                        selectedPlan.priceAnnual < selectedPlan.priceMonthly * 12 && (
                          <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[9px] font-black">
                            {translateText('Save')}
                          </span>
                        )}
                    </div>
                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      {currency === 'USD' ? '$' : `${currency} `}
                      {selectedPlan.priceAnnual.toFixed(2)}/{translateText('yr')}
                    </p>
                  </div>
                  {billingPeriod === 'annual' && (
                    <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />
                  )}
                </button>
              </div>
            </div>

            {checkoutError && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{checkoutError}</span>
              </div>
            )}

            {/* Payment Provider Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-brand" />
                <span>{translateText('Payment Provider')}</span>
              </label>

              {providers.length === 0 ? (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 text-amber-800 dark:text-amber-300 text-xs font-medium">
                  {translateText(
                    'No active platform payment providers are configured yet. Ask your Super Admin to configure a billing provider under Billing & Revenue.'
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {providers.map((prov) => {
                    const isSelected = selectedProviderId === prov.id;
                    return (
                      <button
                        key={prov.id}
                        type="button"
                        onClick={() => setSelectedProviderId(prov.id)}
                        className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'bg-brand/10 dark:bg-brand/15 border-brand text-brand dark:text-blue-300 shadow-xs'
                            : 'bg-white dark:bg-[#111827] border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold truncate">{prov.name}</p>
                          <p className="text-[10px] uppercase font-bold opacity-75">
                            {prov.provider} · {prov.environment}
                          </p>
                        </div>
                        {isSelected && <CheckCircle2 className="w-4 h-4 shrink-0 text-brand dark:text-blue-400" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Optional Promo Code */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-brand" />
                <span>{translateText('Promo Code (Optional)')}</span>
              </label>
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder={translateText('e.g. LAUNCH20')}
                className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs font-mono font-bold uppercase focus:ring-2 focus:ring-brand/20 focus:border-brand outline-none"
              />
            </div>

            {/* Optional Scheduled Family Switch */}
            {selectedPlan.plan_type === 'family' && hasActiveModuleSub && (
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200/80 dark:border-blue-500/25 cursor-pointer">
                <input
                  type="checkbox"
                  checked={scheduleAfterExisting}
                  onChange={(e) => setScheduleAfterExisting(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-brand focus:ring-brand"
                />
                <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">
                  {translateText('Start Family plan at the end of my current paid individual module period to avoid overlapping charges')}
                </span>
              </label>
            )}

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                {translateText('Final price & discounts are verified securely on the server')}
              </span>

              <button
                type="submit"
                disabled={submitting || !hasValidProvider || !isModuleSelectionValid}
                className="px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer disabled:opacity-50 inline-flex items-center gap-2 shrink-0"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{submitting ? translateText('Creating Checkout...') : translateText('Proceed to Payment')}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    );
  }

  // Step 1: Plan Selection Grid
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-black text-slate-900 dark:text-slate-50">
            {translateText('Select Family Plan')}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText('One plan unlocks all business modules. Upgrade anytime as your organization grows.')}
          </p>
        </div>
        <div className="inline-flex items-center bg-slate-100 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-1 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onToggleBillingPeriod('monthly')}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
              billingPeriod === 'monthly'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-2xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {translateText('Monthly')}
          </button>
          <button
            type="button"
            onClick={() => onToggleBillingPeriod('annual')}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
              billingPeriod === 'annual'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-2xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {translateText('Annual (Save 20%)')}
          </button>
        </div>
      </div>

      {plans.length === 0 ? (
        <div className="p-8 rounded-2xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400 font-medium">
          {translateText('No active subscription plans are currently available.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((p) => {
            const isCurrent =
              p.id === currentPlan?.id &&
              (!activeSubscription?.billing_cycle || activeSubscription.billing_cycle === billingPeriod) &&
              activeSubscription?.status === 'active';
            const price = billingPeriod === 'monthly' ? p.priceMonthly : p.priceAnnual;

            return (
              <div
                key={p.id}
                className={`p-5 rounded-2xl border flex flex-col justify-between transition-all ${
                  isCurrent
                    ? 'bg-brand/5 dark:bg-brand/10 border-brand/40 dark:border-brand/50 shadow-sm'
                    : 'bg-white dark:bg-slate-900/50 border-slate-200/80 dark:border-slate-800 shadow-2xs dark:shadow-none'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h5 className="font-black text-sm text-slate-900 dark:text-slate-50 truncate">
                      {p.name}
                    </h5>
                    {isCurrent && (
                      <span className="px-2 py-0.5 rounded-full bg-brand-subtle dark:bg-brand/20 text-brand dark:text-blue-300 border border-brand/20 text-[10px] font-black uppercase shrink-0">
                        {translateText('Current')}
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black text-slate-900 dark:text-slate-50">
                      ${price}
                    </span>
                    <span className="text-xs font-bold text-slate-400 dark:text-slate-500">
                      /{billingPeriod === 'monthly' ? translateText('mo') : translateText('yr')}
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 font-medium pt-2.5 border-t border-slate-100 dark:border-slate-800">
                    <li className="flex items-center gap-1.5">
                      <AppIcons.Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>
                        {translateText('Up to')} {p.maxOutlets} {translateText('Store Outlets')}
                      </span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <AppIcons.Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>
                        {translateText('Up to')} {p.maxStaff} {translateText('Staff Accounts')}
                      </span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <AppIcons.Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>
                        {translateText('Up to')} {p.maxRegisters} {translateText('POS Registers')}
                      </span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <AppIcons.Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>
                        {(p.modulesIncluded?.length || p.module_keys?.length || 0)}{' '}
                        {translateText('Integrated Modules')}
                      </span>
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => openCheckoutForPlan(p)}
                  className={`mt-5 w-full py-2.5 px-4 rounded-xl text-xs font-extrabold transition-all ${
                    isCurrent
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                      : 'bg-brand hover:bg-brand-hover text-white shadow-xs cursor-pointer active:scale-95'
                  }`}
                >
                  {isCurrent ? translateText('Active Plan') : translateText('Switch to Plan')}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Module Access Matrix (Individual Module Plan vs Family Plan) */}
      {moduleAccess.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 flex items-center justify-between">
            <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
              {translateText('Module Access Overview')}
            </h4>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {translateText('14-day renewal grace window')}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200/70 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  <th className="px-4 py-2.5">{translateText('Module')}</th>
                  <th className="px-4 py-2.5">{translateText('Current / Module Plan')}</th>
                  <th className="px-4 py-2.5">{translateText('Family Plan')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {moduleAccess.map((item) => (
                  <tr key={item.module_id} className="text-slate-700 dark:text-slate-200">
                    <td className="px-4 py-2.5 font-bold">{item.name}</td>
                    <td className="px-4 py-2.5">
                      {item.unlocked ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {item.access_source === 'family'
                            ? translateText('Included (Family)')
                            : item.status === 'past_due'
                              ? translateText('Grace Period')
                              : translateText('Purchased')}
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500 font-semibold">
                          {translateText('Locked')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {translateText('Included')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
