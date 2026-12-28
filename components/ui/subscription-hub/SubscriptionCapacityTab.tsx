/**
 * Author: Antigravity Team
 * Date: 2026-12-27
 * Task: End-to-End Platform Subscription Checkout & Billing Flow
 */

'use client';

import React from 'react';
import { Clock, AlertTriangle, CheckCircle2, Layers } from 'lucide-react';
import { SubscriptionPlan } from '@/components/finance/billing/types';
import { PlatformSubscriptionRecord, PlatformPaymentRecord, TenantBillingUsage } from '@/lib/api';
import { AppIcons } from '@/components/ui/icons';
import { useTranslation } from '@/components/common';

interface SubscriptionCapacityTabProps {
  currentPlan?: SubscriptionPlan;
  subscription: PlatformSubscriptionRecord | null;
  usage: TenantBillingUsage | null;
  pendingPayment: PlatformPaymentRecord | null;
  onNavigateToPlans: () => void;
  onNavigateToInvoices: () => void;
}

export function SubscriptionCapacityTab({
  currentPlan,
  subscription,
  usage,
  pendingPayment,
  onNavigateToPlans,
  onNavigateToInvoices,
}: SubscriptionCapacityTabProps) {
  const { translateText } = useTranslation();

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
  const priceDisplay =
    subscription?.agreed_price !== undefined && subscription?.agreed_price !== null
      ? Number(subscription.agreed_price)
      : currentPlan?.priceMonthly ?? null;
  const currency = subscription?.currency || currentPlan?.currency || 'USD';
  const billingCycle = subscription?.billing_cycle || 'monthly';

  const daysRemaining = subscription?.expires_at
    ? Math.ceil((new Date(subscription.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  const statusBadgeClass =
    subStatus === 'active'
      ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/25'
      : subStatus === 'pending' || subStatus === 'trial'
      ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/25'
      : 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/25';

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
              {subStatus === 'active' ? (
                <CheckCircle2 className="w-3 h-3" />
              ) : (
                <AlertTriangle className="w-3 h-3" />
              )}
              {translateText(subStatus.replace('_', ' '))}
            </span>
          </div>
          <h4 className="text-lg font-black text-slate-900 dark:text-slate-50">
            {currentPlan?.name || subscription?.plan_name || translateText('Standard Workspace')}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {subscription?.expires_at ? (
              daysRemaining !== null && daysRemaining >= 0 ? (
                <>
                  {translateText('Current cycle ends on')}{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {new Date(subscription.expires_at).toLocaleDateString()}
                  </strong>{' '}
                  ({daysRemaining} {translateText('days remaining')})
                </>
              ) : (
                <>
                  {translateText('Expired on')}{' '}
                  <strong className="text-rose-600 dark:text-rose-400">
                    {new Date(subscription.expires_at).toLocaleDateString()}
                  </strong>
                </>
              )
            ) : (
              translateText('No active billing cycle date recorded yet. Choose a plan to activate.')
            )}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {priceDisplay !== null && (
            <div className="text-right">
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
          <button
            type="button"
            onClick={onNavigateToPlans}
            className="px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer active:scale-95"
          >
            {translateText('Change Plan')}
          </button>
        </div>
      </div>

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
    </div>
  );
}
