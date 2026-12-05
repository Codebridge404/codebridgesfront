/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Super Admin Subscription Plan Card with Management Actions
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
      whileHover={{ y: -3 }}
      className={`p-6 rounded-3xl border-2 transition-all flex flex-col justify-between relative shadow-sm ${
        !isActive
          ? 'border-slate-200 bg-slate-50/70 opacity-75'
          : plan.popular
            ? 'border-brand bg-white ring-2 ring-brand/15'
            : 'border-slate-200/90 bg-white hover:border-slate-300'
      }`}
    >
      {plan.popular && isActive && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-brand text-white text-[10px] font-black uppercase tracking-wider shadow-xs flex items-center gap-1 whitespace-nowrap">
          <Sparkles className="w-3 h-3" />
          <span>{translateText('Most Popular')}</span>
        </span>
      )}

      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-black text-base text-slate-900">{translateText(plan.name)}</h3>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                  isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {isActive ? translateText('Active') : translateText('Archived')}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 font-semibold">
              {plan.activeTenantsCount} {translateText('subscribed organizations')} • <code className="text-slate-600">{plan.tier_code}</code>
            </p>
          </div>
        </div>

        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-black text-slate-900 font-mono">${price}</span>
          <span className="text-xs text-slate-400 font-bold">{cadence}</span>
        </div>

        <hr className="border-slate-100" />

        <div className="space-y-1.5 text-xs">
          <p className="font-black text-slate-900 uppercase text-[10px] tracking-wider">
            {translateText('Resource Quotas')}
          </p>
          <div className="flex justify-between text-slate-600">
            <span>{translateText('Store Outlets:')}</span>
            <strong className="text-slate-900">{plan.maxOutlets}</strong>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>{translateText('Register Terminals:')}</span>
            <strong className="text-slate-900">{plan.maxRegisters}</strong>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>{translateText('Staff Accounts:')}</span>
            <strong className="text-slate-900">{plan.maxStaff}</strong>
          </div>
        </div>

        <hr className="border-slate-100" />

        <div className="space-y-1.5 text-xs">
          <p className="font-black text-slate-900 uppercase text-[10px] tracking-wider">
            {translateText('Included Services')}
          </p>
          {plan.module_keys && plan.module_keys.length > 0 && (
            <div className="flex flex-wrap gap-1 pb-1">
              {plan.module_keys.map((key) => (
                <span
                  key={key}
                  className="px-2 py-0.5 rounded-md bg-brand-subtle text-brand text-[10px] font-bold"
                >
                  {key}
                </span>
              ))}
            </div>
          )}
          {plan.modulesIncluded.map((mod) => (
            <div key={mod} className="flex items-start gap-2 text-slate-700">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span className="font-medium leading-snug">{translateText(mod)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-4 mt-5 border-t border-slate-100 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onEdit(plan)}
          className="flex-1 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-xs shadow-md shadow-brand/20 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all"
        >
          <Edit className="w-3.5 h-3.5" />
          <span>{translateText('Edit Plan')}</span>
        </button>
        <button
          type="button"
          onClick={() => onToggleActive(plan)}
          title={isActive ? translateText('Archive Plan') : translateText('Activate Plan')}
          className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
        >
          <Power className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(plan)}
          title={translateText('Delete Plan')}
          className="p-2.5 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
}
