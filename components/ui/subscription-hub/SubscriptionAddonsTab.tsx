'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Loader2,
  Minus,
  Monitor,
  Plus,
  Store,
  Users,
} from 'lucide-react';
import {
  AddonPreviewResponse,
  cancelBillingAddonApi,
  checkoutBillingAddonsApi,
  getActiveBillingAddonsApi,
  getBillingAddonsApi,
  PlatformPaymentRecord,
  PlatformSubscriptionRecord,
  previewBillingAddonsApi,
  SubscriptionAddonRecord,
  TenantPaymentProviderOption,
  TenantSubscriptionAddonRecord,
} from '@/lib/api';
import { useToast, useTranslation } from '@/components/common';

interface SubscriptionAddonsTabProps {
  activeSubscription: PlatformSubscriptionRecord | null;
  providers: TenantPaymentProviderOption[];
  onCheckoutCompleted: () => Promise<void>;
  onViewInvoices: () => void;
}

export function SubscriptionAddonsTab({
  activeSubscription,
  providers,
  onCheckoutCompleted,
  onViewInvoices,
}: SubscriptionAddonsTabProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [catalog, setCatalog] = useState<SubscriptionAddonRecord[]>([]);
  const [activeAddons, setActiveAddons] = useState<TenantSubscriptionAddonRecord[]>([]);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [preview, setPreview] = useState<AddonPreviewResponse | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [selectedProviderId, setSelectedProviderId] = useState<number>(providers[0]?.id ?? 0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdPayment, setCreatedPayment] = useState<PlatformPaymentRecord | null>(null);

  const billingCycle: 'monthly' | 'annual' =
    activeSubscription?.billing_cycle === 'annual' ? 'annual' : 'monthly';

  const loadAddons = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, actRes] = await Promise.allSettled([
        getBillingAddonsApi(),
        getActiveBillingAddonsApi(),
      ]);
      if (catRes.status === 'fulfilled' && Array.isArray(catRes.value?.data)) {
        setCatalog(catRes.value.data);
      }
      if (actRes.status === 'fulfilled' && Array.isArray(actRes.value?.data)) {
        setActiveAddons(actRes.value.data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAddons();
  }, [loadAddons]);

  useEffect(() => {
    if (!providers.some((p) => p.id === selectedProviderId)) {
      setSelectedProviderId(providers[0]?.id ?? 0);
    }
  }, [providers, selectedProviderId]);

  const selectedItems = useMemo(
    () =>
      Object.entries(quantities)
        .filter(([, qty]) => qty > 0)
        .map(([addonId, quantity]) => ({ addon_id: Number(addonId), quantity })),
    [quantities]
  );

  useEffect(() => {
    if (selectedItems.length === 0) {
      setPreview(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setPreviewLoading(true);
    setError(null);
    previewBillingAddonsApi(selectedItems)
      .then((res) => {
        if (!cancelled && res?.data) {
          setPreview(res.data);
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          setPreview(null);
          setError(err?.message || translateText('Unable to calculate add-on pricing.'));
        }
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedItems, translateText]);

  const updateQty = (addonId: number, delta: number) => {
    setQuantities((prev) => ({
      ...prev,
      [addonId]: Math.max(0, (prev[addonId] || 0) + delta),
    }));
  };

  const handleCheckout = async () => {
    if (selectedItems.length === 0) return;
    if (!providers.some((p) => p.id === selectedProviderId)) {
      setError(translateText('Please select an active payment provider.'));
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await checkoutBillingAddonsApi({
        provider_account_id: selectedProviderId,
        items: selectedItems,
      });
      if (res?.data?.payment) {
        setCreatedPayment(res.data.payment);
        setQuantities({});
        toast.success(
          res.message || translateText('Add-on checkout created! Complete payment to activate limits.')
        );
        await loadAddons();
        await onCheckoutCompleted();
      }
    } catch (err: any) {
      setError(err?.message || translateText('Unable to initiate add-on checkout.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelAddon = async (uuid: string) => {
    try {
      const res = await cancelBillingAddonApi(uuid);
      toast.success(res?.message || translateText('Add-on scheduled for cancellation.'));
      await loadAddons();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to cancel add-on.'));
    }
  };

  const iconForType = (type: string) => {
    if (type === 'outlet') return Store;
    if (type === 'staff') return Users;
    return Monitor;
  };

  if (loading) {
    return (
      <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>{translateText('Loading add-on catalog...')}</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h4 className="text-sm font-black text-slate-900 dark:text-slate-50">
          {translateText('Purchase Additional Resources')}
        </h4>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {translateText(
            'Add extra Store Outlets, Staff Members, or POS Registers without upgrading your entire plan.'
          )}
        </p>
      </div>

      {createdPayment && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-black text-emerald-900 dark:text-emerald-200">
                {translateText('Add-on Payment Order Created')}
              </p>
              <p className="text-emerald-800/90 dark:text-emerald-300/90 font-mono">
                {createdPayment.merchant_reference} · {createdPayment.expected_currency}{' '}
                {Number(createdPayment.expected_amount).toFixed(2)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onViewInvoices}
            className="px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-extrabold cursor-pointer shrink-0"
          >
            {translateText('View in Invoices & Receipts')}
          </button>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Catalog Selector */}
      <div className="space-y-2.5">
        {catalog.map((addon) => {
          const Icon = iconForType(addon.resource_type);
          const qty = quantities[addon.id] || 0;
          const unitPrice =
            billingCycle === 'annual' ? Number(addon.annual_price) : Number(addon.monthly_price);
          return (
            <div
              key={addon.uuid}
              className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-brand/10 text-brand dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-black text-slate-900 dark:text-slate-50">{addon.name}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    +{addon.units_per_quantity} {addon.resource_type} · ${unitPrice.toFixed(2)}/
                    {billingCycle === 'annual' ? translateText('year') : translateText('month')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="inline-flex items-center gap-2 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1">
                  <button
                    type="button"
                    aria-label={`Decrease ${addon.name}`}
                    onClick={() => updateQty(addon.id, -1)}
                    disabled={qty === 0}
                    className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center text-xs font-black tabular-nums">{qty}</span>
                  <button
                    type="button"
                    aria-label={`Increase ${addon.name}`}
                    onClick={() => updateQty(addon.id, 1)}
                    className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="w-20 text-right text-xs font-black text-slate-900 dark:text-slate-50 tabular-nums">
                  ${(qty * unitPrice).toFixed(2)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Server-Calculated Billing Summary */}
      {selectedItems.length > 0 && (
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 space-y-4">
          {previewLoading ? (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{translateText('Calculating server-verified proration...')}</span>
            </div>
          ) : preview ? (
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>{translateText('Amount Due Now (Prorated for Remaining Period)')}</span>
                <span className="font-black text-slate-900 dark:text-slate-50">
                  {preview.currency} {Number(preview.amount_due_now).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>{translateText('Next Renewal Total (Plan + Add-ons)')}</span>
                <span className="font-bold">
                  {preview.currency} {Number(preview.next_renewal_total).toFixed(2)}
                </span>
              </div>
            </div>
          ) : null}

          {providers.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-brand" />
                <span>{translateText('Payment Provider')}</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {providers.map((prov) => (
                  <button
                    key={prov.id}
                    type="button"
                    onClick={() => setSelectedProviderId(prov.id)}
                    className={`p-2.5 rounded-xl border text-left text-xs font-bold cursor-pointer ${
                      selectedProviderId === prov.id
                        ? 'bg-brand/10 border-brand text-brand dark:text-blue-300'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {prov.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleCheckout}
              disabled={submitting || !preview || providers.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{translateText('Continue to Payment')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Active / Pending Purchased Add-ons */}
      {activeAddons.length > 0 && (
        <div className="space-y-2">
          <h5 className="text-xs font-black uppercase tracking-wider text-slate-500">
            {translateText('Your Active & Pending Add-ons')}
          </h5>
          {activeAddons.map((item) => (
            <div
              key={item.uuid}
              className="p-3 rounded-xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
            >
              <div>
                <p className="font-bold text-slate-900 dark:text-slate-100">
                  {item.addon?.name || 'Resource Add-on'} × {item.quantity}
                </p>
                <p className="text-[11px] text-slate-500">
                  {item.cancel_at_period_end
                    ? translateText('Cancellation Scheduled')
                    : translateText(item.status)}{' '}
                  {item.expires_at && `· ${translateText('Expires')} ${new Date(item.expires_at).toLocaleDateString()}`}
                </p>
              </div>
              {item.status === 'active' && !item.cancel_at_period_end && (
                <button
                  type="button"
                  onClick={() => handleCancelAddon(item.uuid)}
                  className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[11px] font-bold cursor-pointer"
                >
                  {translateText('Cancel Add-on')}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
