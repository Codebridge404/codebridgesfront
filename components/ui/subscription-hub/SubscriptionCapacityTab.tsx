/**
 * Author: Antigravity Team
 * Date: 2026-12-27
 * Task: End-to-End Platform Subscription Checkout & Billing Flow
 */

'use client';

import React, { useState } from 'react';
import { Clock, AlertTriangle, CheckCircle2, Layers, RotateCcw, XCircle, Loader2 } from 'lucide-react';
import { SubscriptionPlan } from '@/components/finance/billing/types';
import {
  PlatformSubscriptionRecord,
  PlatformPaymentRecord,
  TenantBillingUsage,
  resumePlatformSubscriptionApi,
} from '@/lib/api';
import { AppIcons } from '@/components/ui/icons';
import { useToast, useTranslation } from '@/components/common';
import { CancelSubscriptionModal } from './CancelSubscriptionModal';

interface SubscriptionCapacityTabProps {
  currentPlan?: SubscriptionPlan;
  subscription: PlatformSubscriptionRecord | null;
  subscriptions?: PlatformSubscriptionRecord[];
  usage: TenantBillingUsage | null;
  pendingPayment: PlatformPaymentRecord | null;
  onNavigateToPlans: () => void;
  onNavigateToAddons?: () => void;
  onNavigateToInvoices: () => void;
  onSubscriptionUpdated?: () => Promise<void>;
}

export function SubscriptionCapacityTab({
  currentPlan,
  subscription,
  subscriptions = [],
  usage,
  pendingPayment,
  onNavigateToPlans,
  onNavigateToAddons,
  onNavigateToInvoices,
  onSubscriptionUpdated,
}: SubscriptionCapacityTabProps) {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [cancelTarget, setCancelTarget] = useState<{
    sub: PlatformSubscriptionRecord;
    name: string;
  } | null>(null);
  const [resumingUuid, setResumingUuid] = useState<string | null>(null);

  const outletsUsed = usage?.outlets_used ?? 0;
  const maxOutlets = Math.max(1, usage?.max_outlets ?? currentPlan?.maxOutlets ?? 1);
  const staffUsed = usage?.staff_used ?? 0;
  const maxStaff = Math.max(1, usage?.max_staff ?? currentPlan?.maxStaff ?? 1);
  const maxRegisters = usage?.max_registers ?? currentPlan?.maxRegisters ?? 1;
  const enabledModulesCount = usage?.enabled_modules_count ?? 0;

  const outletPct = Math.min(100, Math.round((outletsUsed / maxOutlets) * 100));
  const staffPct = Math.min(100, Math.round((staffUsed / maxStaff) * 100));
  const avgUsagePct = Math.round((outletPct + staffPct) / 2);

  const subStatus = (subscription?.status || 'active').toLowerCase();
  const isCancelScheduled = subStatus === 'active' && Boolean(subscription?.cancel_at_period_end);
  const isCancelled = subStatus === 'cancelled';
  const canCancelPrimary =
    subscription !== null &&
    Boolean(subscription.uuid) &&
    (subscription.available_actions?.can_cancel ??
      (subStatus === 'active' &&
        !isCancelScheduled &&
        Boolean(subscription.expires_at) &&
        new Date(subscription.expires_at!).getTime() > Date.now()));
  const canResumePrimary =
    subscription !== null &&
    Boolean(subscription.uuid) &&
    (subscription.available_actions?.can_resume ?? isCancelScheduled);

  const handleResumeSubscription = async (target: PlatformSubscriptionRecord) => {
    if (!target.uuid) return;
    setResumingUuid(target.uuid);
    try {
      const res = await resumePlatformSubscriptionApi(target.uuid);
      toast.success(
        res?.message || translateText('Subscription cancellation reversed. Your plan will remain active.')
      );
      if (onSubscriptionUpdated) {
        await onSubscriptionUpdated();
      }
    } catch (err: any) {
      toast.error(err?.message || translateText('Unable to undo cancellation right now.'));
    } finally {
      setResumingUuid(null);
    }
  };

  const independentModuleSubs = subscriptions.filter(
    (s) => s.plan_type === 'module' && s.status === 'active' && s.id !== subscription?.id
  );

  const priceDisplay =
    subscription?.agreed_price !== undefined && subscription?.agreed_price !== null
      ? Number(subscription.agreed_price)
      : currentPlan?.priceMonthly ?? null;
  const currency = subscription?.currency || currentPlan?.currency || 'USD';
  const billingCycle = subscription?.billing_cycle || 'monthly';

  const daysRemaining = subscription?.expires_at
    ? Math.ceil((new Date(subscription.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  const formattedExpiryDate = subscription?.expires_at
    ? new Date(subscription.expires_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  const statusBadgeClass = isCancelScheduled
    ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/25'
    : subStatus === 'active'
    ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/25'
    : subStatus === 'pending' || subStatus === 'trial'
    ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/25'
    : 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/25';

  const statusLabel = isCancelScheduled
    ? translateText('Cancellation Scheduled')
    : isCancelled
    ? translateText('Cancelled')
    : translateText(subStatus.replace('_', ' '));

  return (
    <div className="space-y-5">
      {/* Pending Checkout Alert Banner */}
      {pendingPayment && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/90 dark:border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-xs font-extrabold text-amber-900 dark:text-amber-200">
                {translateText('Pending Payment Awaiting Confirmation')}
              </p>
              <p className="text-[11px] text-amber-800 dark:text-amber-300/90 font-medium">
                {translateText('Reference')}:{' '}
                <span className="font-mono font-bold">{pendingPayment.merchant_reference}</span> ·{' '}
                {pendingPayment.expected_currency} {Number(pendingPayment.expected_amount).toFixed(2)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onNavigateToInvoices}
            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            {translateText('View Payment')}
          </button>
        </div>
      )}

      {/* Active Plan Overview Card */}
      <div className="relative overflow-hidden p-5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-black uppercase tracking-wider text-brand dark:text-blue-400">
              {translateText('Current Workspace Tier')}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${statusBadgeClass}`}
            >
              {isCancelScheduled ? (
                <Clock className="w-3 h-3" />
              ) : isCancelled ? (
                <XCircle className="w-3 h-3" />
              ) : subStatus === 'active' ? (
                <CheckCircle2 className="w-3 h-3" />
              ) : (
                <AlertTriangle className="w-3 h-3" />
              )}
              {statusLabel}
            </span>
          </div>
          <h4 className="text-lg font-black text-slate-900 dark:text-slate-50">
            {currentPlan?.name || subscription?.plan_name || translateText('Standard Workspace')}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {isCancelled ? (
              <span className="text-rose-600 dark:text-rose-400 font-semibold">
                {translateText('Your subscription has ended.')}
              </span>
            ) : isCancelScheduled && formattedExpiryDate ? (
              <span className="text-amber-700 dark:text-amber-300 font-semibold">
                {translateText('Access ends on')}{' '}
                <strong className="font-black">{formattedExpiryDate}</strong>.
              </span>
            ) : subscription?.expires_at ? (
              daysRemaining !== null && daysRemaining >= 0 ? (
                <>
                  {translateText('Current cycle ends on')}{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {formattedExpiryDate}
                  </strong>{' '}
                  ({daysRemaining} {translateText('days remaining')})
                </>
              ) : (
                <>
                  {translateText('Expired on')}{' '}
                  <strong className="text-rose-600 dark:text-rose-400">
                    {formattedExpiryDate}
                  </strong>
                </>
              )
            ) : (
              translateText('No active billing cycle date recorded yet. Choose a plan to activate.')
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          {priceDisplay !== null && !isCancelled && (
            <div className="text-right mr-1">
              <span className="text-xl font-black text-slate-900 dark:text-slate-50">
                {currency === 'USD' ? '$' : `${currency} `}
                {priceDisplay.toFixed(2)}
              </span>
              <span className="text-xs font-bold text-slate-400 dark:text-slate-500">
                {' '}
                / {billingCycle === 'annual' ? translateText('year') : translateText('month')}
              </span>
            </div>
          )}

          {isCancelled ? (
            <>
              <button
                type="button"
                onClick={onNavigateToPlans}
                className="px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer active:scale-95"
              >
                {translateText('Resubscribe')}
              </button>
              <button
                type="button"
                onClick={onNavigateToInvoices}
                className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold transition-all cursor-pointer"
              >
                {translateText('View Receipts')}
              </button>
            </>
          ) : canResumePrimary && subscription ? (
            <button
              type="button"
              onClick={() => handleResumeSubscription(subscription)}
              disabled={resumingUuid === subscription.uuid}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer disabled:opacity-60"
            >
              {resumingUuid === subscription.uuid ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5" />
              )}
              <span>{translateText('Undo Cancellation')}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onNavigateToPlans}
                className="px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer active:scale-95"
              >
                {translateText('Upgrade Plan')}
              </button>
              {onNavigateToAddons && (
                <button
                  type="button"
                  onClick={onNavigateToAddons}
                  className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-brand/30 dark:border-blue-500/30 hover:bg-brand-subtle dark:hover:bg-blue-500/10 text-brand dark:text-blue-400 text-xs font-extrabold transition-all cursor-pointer active:scale-95"
                >
                  + {translateText('Purchase Add-ons')}
                </button>
              )}
              {canCancelPrimary && subscription && (
                <button
                  type="button"
                  onClick={() =>
                    setCancelTarget({
                      sub: subscription,
                      name: currentPlan?.name || subscription.plan_name || translateText('Subscription'),
                    })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-extrabold transition-all cursor-pointer"
                >
                  {translateText('Cancel Plan')}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Independent Active Module Subscriptions */}
      {independentModuleSubs.length > 0 && (
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 space-y-3">
          <h4 className="text-xs font-black text-slate-900 dark:text-slate-50">
            {translateText('Active Individual Module Subscriptions')}
          </h4>
          <div className="space-y-2">
            {independentModuleSubs.map((modSub) => {
              const modCancelScheduled = Boolean(modSub.cancel_at_period_end);
              const modExpiry = modSub.expires_at
                ? new Date(modSub.expires_at).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })
                : null;
              return (
                <div
                  key={modSub.uuid || modSub.id}
                  className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-slate-900 dark:text-slate-50">
                        {modSub.plan_name || modSub.module_ids?.join(', ') || translateText('Module Plan')}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase border ${
                          modCancelScheduled
                            ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/25'
                            : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/25'
                        }`}
                      >
                        {modCancelScheduled
                          ? translateText('Cancellation Scheduled')
                          : translateText('Active')}
                      </span>
                    </div>
                    {modExpiry && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {modCancelScheduled ? translateText('Access ends on') : translateText('Expires on')}{' '}
                        <span className="font-bold">{modExpiry}</span>
                      </p>
                    )}
                  </div>
                  <div className="shrink-0">
                    {modCancelScheduled ? (
                      <button
                        type="button"
                        onClick={() => handleResumeSubscription(modSub)}
                        disabled={resumingUuid === modSub.uuid}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-extrabold cursor-pointer disabled:opacity-60"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{translateText('Undo Cancellation')}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setCancelTarget({
                            sub: modSub,
                            name: modSub.plan_name || modSub.module_ids?.join(', ') || translateText('Module Plan'),
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[11px] font-extrabold cursor-pointer"
                      >
                        {translateText('Cancel Plan')}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Live Multi-Tenant Capacity & Quotas */}
      <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-black text-slate-900 dark:text-slate-50">
              {translateText('Workspace Resource Allocation')}
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              {translateText('Live tenant quota consumption synced from your workspace database')}
            </p>
          </div>
          <span className="text-xs font-extrabold text-brand dark:text-blue-400 shrink-0">
            {avgUsagePct}% {translateText('Capacity Used')}
          </span>
        </div>

        {/* Live Progress Bars */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Branches / Outlets */}
          <div className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-cyan-100 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 flex items-center justify-center shrink-0">
                <AppIcons.Outlets className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase">
                  {translateText('Branches & Outlets')}
                </p>
                <p className="text-xs font-black text-slate-900 dark:text-slate-50">
                  {outletsUsed} {translateText('of')} {maxOutlets} {translateText('Active')}
                </p>
              </div>
            </div>
            <div className="h-1.5 w-full bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-cyan-500 transition-all"
                style={{ width: `${outletPct}%` }}
              />
            </div>
          </div>

          {/* Staff Seats */}
          <div className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                <AppIcons.Staff className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase">
                  {translateText('Team Members')}
                </p>
                <p className="text-xs font-black text-slate-900 dark:text-slate-50">
                  {staffUsed} {translateText('of')} {maxStaff} {translateText('Seats')}
                </p>
              </div>
            </div>
            <div className="h-1.5 w-full bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-500 transition-all"
                style={{ width: `${staffPct}%` }}
              />
            </div>
          </div>

          {/* Registers & Active Modules */}
          <div className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-brand-subtle dark:bg-brand/15 text-brand dark:text-blue-400 flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase">
                  {translateText('Modules & Terminals')}
                </p>
                <p className="text-xs font-black text-slate-900 dark:text-slate-50">
                  {enabledModulesCount} {translateText('Modules')} · {maxRegisters}{' '}
                  {translateText('Registers')}
                </p>
              </div>
            </div>
            <div className="h-1.5 w-full bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full rounded-full bg-brand w-full opacity-75" />
            </div>
          </div>
        </div>
      </div>

      {cancelTarget && (
        <CancelSubscriptionModal
          subscription={cancelTarget.sub}
          planDisplayName={cancelTarget.name}
          onClose={() => setCancelTarget(null)}
          onCancelled={async () => {
            if (onSubscriptionUpdated) {
              await onSubscriptionUpdated();
            }
          }}
        />
      )}
    </div>
  );
}
