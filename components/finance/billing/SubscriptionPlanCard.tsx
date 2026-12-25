/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Billing Plan Card to match unique.md with Dark Mode & EN/KM
 */

'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, CheckCircle2, Edit, Power, Trash2 } from 'lucide-react';
import { SubscriptionPlan } from './types';
import { useTranslation } from '@/components/common';

interface SubscriptionPlanCardProps {
  plan: SubscriptionPlan;
  billingPeriod: 'monthly' | 'annual';
  onEdit: (plan: SubscriptionPlan) => void;
  onToggleActive: (plan: SubscriptionPlan) => void;
  onDelete: (plan: SubscriptionPlan) => void;
}

export function SubscriptionPlanCard({
  plan,
  billingPeriod,
  onEdit,
  onToggleActive,
  onDelete,
}: SubscriptionPlanCardProps) {
  const { translateText } = useTranslation();
  const price = billingPeriod === 'monthly' ? plan.priceMonthly : plan.priceAnnual;
  const cadence = billingPeriod === 'monthly' ? translateText('/month') : translateText('/year');
  const isActive = plan.is_active !== false;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
      className={`p-5 rounded-2xl border transition-shadow flex flex-col justify-between relative shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] ${
        !isActive
          ? 'border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#111827]/60 opacity-75'
          : plan.popular
            ? 'border-blue-500/60 dark:border-blue-400/50 bg-white dark:bg-[#111827] ring-2 ring-blue-500/15 dark:ring-blue-400/15'
            : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827]'
      }`}
    >
      {plan.popular && isActive && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[10px] font-black uppercase tracking-wider shadow-xs flex items-center gap-1 whitespace-nowrap">
          <Sparkles className="w-3 h-3" />
          <span>{translateText('Most Popular')}</span>
        </span>
      )}

      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-black text-base text-slate-900 dark:text-slate-50">
                {translateText(plan.name)}
              </h3>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {isActive ? translateText('Active') : translateText('Archived')}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              {plan.activeTenantsCount} {translateText('subscribed organizations')} ·{' '}
              <code className="text-slate-600 dark:text-slate-300 font-mono">{plan.tier_code}</code>
            </p>
          </div>
        </div>

        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-black text-slate-900 dark:text-slate-50 font-mono tabular-nums">
            ${Number(price ?? 0).toLocaleString()}
          </span>
          <span className="text-xs text-slate-400 dark:text-slate-500 font-bold">{cadence}</span>
        </div>

        <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80 space-y-1.5 text-xs">
          <p className="font-extrabold text-slate-400 dark:text-slate-500 uppercase text-[10px] tracking-wider">
            {translateText('Resource Quotas')}
          </p>
          <div className="flex justify-between text-slate-600 dark:text-slate-300">
            <span>{translateText('Store Outlets:')}</span>
            <strong className="text-slate-900 dark:text-slate-50 font-mono">{plan.maxOutlets}</strong>
          </div>
          <div className="flex justify-between text-slate-600 dark:text-slate-300">
            <span>{translateText('Register Terminals:')}</span>
            <strong className="text-slate-900 dark:text-slate-50 font-mono">{plan.maxRegisters}</strong>
          </div>
          <div className="flex justify-between text-slate-600 dark:text-slate-300">
            <span>{translateText('Staff Accounts:')}</span>
            <strong className="text-slate-900 dark:text-slate-50 font-mono">{plan.maxStaff}</strong>
          </div>
        </div>

        <div className="space-y-1.5 text-xs">
          <p className="font-extrabold text-slate-400 dark:text-slate-500 uppercase text-[10px] tracking-wider">
            {translateText('Included Services')}
          </p>
          {plan.module_keys && plan.module_keys.length > 0 && (
            <div className="flex flex-wrap gap-1 pb-1">
              {plan.module_keys.map((key) => (
                <span
                  key={key}
                  className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-bold"
                >
                  {key}
                </span>
              ))}
            </div>
          )}
          {plan.modulesIncluded.map((mod) => (
            <div key={mod} className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span className="font-medium leading-snug">{translateText(mod)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-4 mt-5 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onEdit(plan)}
          className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-blue-600/20 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all"
        >
          <Edit className="w-3.5 h-3.5" />
          <span>{translateText('Edit Plan')}</span>
        </button>
        <button
          type="button"
          onClick={() => onToggleActive(plan)}
          title={isActive ? translateText('Archive Plan') : translateText('Activate Plan')}
          className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
        >
          <Power className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(plan)}
          title={translateText('Delete Plan')}
          className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
}
