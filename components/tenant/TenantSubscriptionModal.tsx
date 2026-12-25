/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Add TenantSubscriptionModal wired to PUT /super-admin/tenants/{id}/subscription
 */

'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CreditCard,
  X,
  Building2,
  Loader2,
  AlertCircle,
  Crown,
  Store,
  User,
} from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation, useToast } from '@/components/common';
import { apiFetch } from '@/lib/api';
import { Tenant } from './types';

interface TenantSubscriptionModalProps {
  tenant: Tenant | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated: () => Promise<void> | void;
}

const PLAN_PRESETS = [
  {
    tier: 'free_personal' as const,
    plan_name: 'Personal Solopreneur Free',
    price: 0,
    icon: User,
  },
  {
    tier: 'business_runner' as const,
    plan_name: 'Business Runner Pro',
    price: 49,
    icon: Store,
  },
  {
    tier: 'enterprise_org' as const,
    plan_name: 'Enterprise Organization',
    price: 199,
    icon: Crown,
  },
];

const INPUT_CLASS =
  'w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40';

export function TenantSubscriptionModal({
  tenant,
  isOpen,
  onClose,
  onUpdated,
}: TenantSubscriptionModalProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [clientTier, setClientTier] = useState<string>('business_runner');
  const [planName, setPlanName] = useState<string>('Business Runner Pro');
  const [price, setPrice] = useState<string>('49');
  const [currency, setCurrency] = useState<string>('USD');
  const [billingCycle, setBillingCycle] = useState<string>('monthly');
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !tenant) return;
    const preset =
      PLAN_PRESETS.find((p) => p.tier === tenant.client_tier) || PLAN_PRESETS[1];
    setClientTier(tenant.client_tier || 'business_runner');
    setPlanName(tenant.subscription?.plan_name || preset.plan_name);
    setPrice(
      tenant.subscription?.price !== undefined && tenant.subscription?.price !== null
        ? String(tenant.subscription.price)
        : String(preset.price)
    );
    setCurrency(tenant.currency || 'USD');
    const rawCycle = tenant.subscription?.billing_cycle || 'monthly';
    setBillingCycle(
      ['monthly', 'quarterly', 'yearly', 'annual'].includes(rawCycle)
        ? rawCycle
        : 'monthly'
    );
    setExpiresAt(
      tenant.subscription?.expires_at
        ? new Date(tenant.subscription.expires_at).toISOString().slice(0, 10)
        : ''
    );
    setNotes('');
    setError('');
    setSubmitting(false);
  }, [isOpen, tenant]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, submitting, onClose]);

  const handleClose = () => {
    if (submitting) return;
    onClose();
  };

  const handleSelectPreset = (preset: (typeof PLAN_PRESETS)[number]) => {
    setClientTier(preset.tier);
    setPlanName(preset.plan_name);
    setPrice(String(preset.price));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant || submitting) return;

    const numericPrice = Number(price);
    if (!planName.trim()) {
      setError(translateText('Plan name is required.'));
      return;
    }
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      setError(translateText('Please enter a valid non-negative price.'));
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const payload: Record<string, unknown> = {
        plan_name: planName.trim(),
        price: numericPrice,
        currency: currency.trim().toUpperCase() || 'USD',
        billing_cycle: billingCycle,
        client_tier: clientTier,
      };
      if (expiresAt) payload.expires_at = expiresAt;
      if (notes.trim()) payload.notes = notes.trim();

      const res = await apiFetch(`/super-admin/tenants/${tenant.id}/subscription`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      toast.success(
        res?.message || translateText('Tenant subscription updated successfully.')
      );
      await onUpdated();
      onClose();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to update tenant subscription.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Portal>
      <AnimatePresence>
        {isOpen && tenant && (
          <div
            onClick={handleClose}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] font-sans"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#0F172A] rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-800 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
            >
              {/* Header */}
              <div className="relative overflow-hidden px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-center justify-between gap-3 shrink-0">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(79,70,229,0.08),transparent_60%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.16),transparent_65%)]" />
                <div className="relative flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center shadow-sm shadow-indigo-600/25 shrink-0">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-black text-slate-900 dark:text-slate-50 text-sm sm:text-base truncate">
                      {translateText('Manage Tenant Subscription')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
                      {tenant.name} · {tenant.company_code}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={submitting}
                  aria-label={translateText('Close modal')}
                  className="relative p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs overflow-y-auto flex-1">
                {/* Current Subscription Summary */}
                <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#111827] border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-slate-50 truncate">
                        {tenant.subscription?.plan_name || translateText('Standard Tier')}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {tenant.subscription
                          ? `$${Number(tenant.subscription.price ?? 0).toLocaleString()}/${tenant.subscription.billing_cycle}`
                          : translateText('No active plan record')}
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 shrink-0">
                    {translateText(tenant.status)}
                  </span>
                </div>

                {/* Quick Plan Presets */}
                <div className="space-y-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-200">
                    {translateText('Quick Plan Tier')}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {PLAN_PRESETS.map((preset) => {
                      const PIcon = preset.icon;
                      const active = clientTier === preset.tier;
                      return (
                        <button
                          key={preset.tier}
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                            active
                              ? 'bg-blue-50/80 dark:bg-blue-500/15 border-blue-500/50 ring-1 ring-blue-500/30'
                              : 'bg-slate-50/60 dark:bg-[#111827] border-slate-200/80 dark:border-slate-800 hover:bg-slate-100/80 dark:hover:bg-slate-800/70'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <PIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            <span className="font-mono font-extrabold text-slate-900 dark:text-slate-50">
                              ${preset.price}
                            </span>
                          </div>
                          <div className="font-bold text-[11px] text-slate-800 dark:text-slate-100 leading-tight">
                            {translateText(preset.plan_name)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Plan Name + Billing Cycle */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {translateText('Plan Name')} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={planName}
                      onChange={(e) => setPlanName(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {translateText('Billing Cycle')}
                    </label>
                    <select
                      value={billingCycle}
                      onChange={(e) => setBillingCycle(e.target.value)}
                      className={`${INPUT_CLASS} cursor-pointer`}
                    >
                      <option value="monthly">{translateText('Monthly')}</option>
                      <option value="quarterly">{translateText('Quarterly')}</option>
                      <option value="yearly">{translateText('Yearly')}</option>
                    </select>
                  </div>
                </div>

                {/* Price + Currency + Expiration */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {translateText('Price')} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {translateText('Currency')}
                    </label>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className={`${INPUT_CLASS} cursor-pointer`}
                    >
                      <option value="USD">USD</option>
                      <option value="KHR">KHR</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {translateText('Expires At')}
                    </label>
                    <input
                      type="date"
                      value={expiresAt}
                      onChange={(e) => setExpiresAt(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                    {translateText('Billing Notes')}
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={translateText('Optional invoice reference or discount memo...')}
                    className={`${INPUT_CLASS} resize-none`}
                  />
                </div>

                {error && (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-semibold flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Footer */}
                <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={submitting}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {translateText('Cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold shadow-sm shadow-blue-600/25 transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CreditCard className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {submitting
                        ? translateText('Updating...')
                        : translateText('Save Subscription')}
                    </span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
