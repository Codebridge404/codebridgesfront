/**
 * Author: Antigravity Team
 * Date: 2026-12-24
 * Task: UX-KPI-CARD-STANDARD - Compact KPI cards with soft semantic color accents, animated counters & spring transitions
 */

'use client';

import React, { useEffect, useState } from 'react';
import { animate, motion, useReducedMotion } from 'framer-motion';
import {
  Building2,
  DollarSign,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { DashboardStats } from './useSuperAdminDashboard';
import { useTranslation } from '@/components/common';

interface PlatformKpiCardsProps {
  stats: DashboardStats;
  isLoading?: boolean;
}

function AnimatedNumber({
  value,
  prefix = '',
}: {
  value: number;
  prefix?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, value, {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, prefersReducedMotion]);

  return (
    <>
      {prefix}
      {display.toLocaleString()}
    </>
  );
}

export function PlatformKpiCards({ stats, isLoading = false }: PlatformKpiCardsProps) {
  const { translateText } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="bg-white px-3.5 py-2.5 rounded-2xl border border-slate-200/80 shadow-[0_2px_8px_rgba(15,23,42,0.03)] animate-pulse flex items-center justify-between gap-2"
          >
            <div className="space-y-1.5 flex-1">
              <div className="h-2.5 bg-slate-100 rounded w-20" />
              <div className="h-5 bg-slate-100 rounded w-16" />
              <div className="h-2.5 bg-slate-100 rounded w-28" />
            </div>
            <div className="w-8 h-8 bg-slate-100 rounded-xl shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  const totalDenominator = Math.max(stats.totalOrgs, 1);
  const compliancePct = Math.round(((stats.totalOrgs - stats.suspendedOrgs) / totalDenominator) * 100);

  const cardMotion = (index: number) => ({
    initial: prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.98 },
    animate: { opacity: 1, y: 0, scale: 1 },
    whileHover: prefersReducedMotion ? undefined : { y: -3 },
    whileTap: prefersReducedMotion ? undefined : { scale: 0.99 },
    transition: {
      type: 'spring' as const,
      stiffness: 360,
      damping: 26,
      delay: prefersReducedMotion ? 0 : index * 0.05,
    },
  });

  const cardClass =
    'relative overflow-hidden bg-white px-3.5 py-2.5 rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-[0_12px_26px_-10px_rgba(37,99,235,0.16)] transition-shadow flex items-center justify-between gap-2.5 select-none group cursor-default';

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
      {/* 1. Total Organizations — Royal Sapphire */}
      <motion.div {...cardMotion(0)} className={cardClass}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-brand via-blue-400 to-sky-400"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full bg-brand/10 blur-xl opacity-70 group-hover:opacity-100 group-hover:scale-125 transition-all duration-300"
        />
        <div className="min-w-0 relative z-10">
          <p className="text-[11px] font-bold text-slate-500 truncate">
            {translateText('Total Organizations')}
          </p>
          <div className="flex items-baseline gap-1.5 leading-snug">
            <span className="text-lg font-black tracking-tight text-slate-900 tabular-nums">
              <AnimatedNumber value={stats.totalOrgs} />
            </span>
            {stats.orgsDeltaPct !== null && (
              <span
                className={`text-[10px] font-extrabold inline-flex items-center tabular-nums ${
                  stats.orgsDeltaPct >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {stats.orgsDeltaPct >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {stats.orgsDeltaPct >= 0 ? `+${stats.orgsDeltaPct}%` : `${stats.orgsDeltaPct}%`}
              </span>
            )}
          </div>
          <p className="text-[10px] font-semibold text-slate-500 truncate tabular-nums">
            <span className="text-emerald-600 font-bold">{stats.activeOrgs}</span> {translateText('Active')} ·{' '}
            <span className="text-amber-600 font-bold">{stats.trialOrgs}</span> {translateText('Trials')} ·{' '}
            {stats.suspendedOrgs} {translateText('Suspended')}
          </p>
        </div>
        <div className="relative z-10 w-8 h-8 rounded-xl bg-gradient-to-br from-brand to-blue-500 text-white shadow-sm shadow-brand/25 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3">
          <Building2 className="w-4 h-4" />
        </div>
      </motion.div>

      {/* 2. Monthly Recurring Revenue (MRR) — Emerald Teal */}
      <motion.div {...cardMotion(1)} className={cardClass}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full bg-emerald-500/10 blur-xl opacity-70 group-hover:opacity-100 group-hover:scale-125 transition-all duration-300"
        />
        <div className="min-w-0 relative z-10">
          <p className="text-[11px] font-bold text-slate-500 truncate">
            {translateText('Monthly Recurring (MRR)')}
          </p>
          <div className="flex items-baseline gap-1.5 leading-snug">
            <span className="text-lg font-black tracking-tight text-slate-900 tabular-nums">
              <AnimatedNumber value={stats.mrr} prefix="$" />
            </span>
            {stats.mrrDeltaPct !== null && (
              <span
                className={`text-[10px] font-extrabold inline-flex items-center tabular-nums ${
                  stats.mrrDeltaPct >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {stats.mrrDeltaPct >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {stats.mrrDeltaPct >= 0 ? `+${stats.mrrDeltaPct}%` : `${stats.mrrDeltaPct}%`}
              </span>
            )}
          </div>
          <p className="text-[10px] font-semibold text-slate-500 truncate tabular-nums">
            ARR: <strong className="text-emerald-700 font-mono">${stats.arr.toLocaleString()}</strong>
          </p>
        </div>
        <div className="relative z-10 w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm shadow-emerald-500/25 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3">
          <DollarSign className="w-4 h-4" />
        </div>
      </motion.div>

      {/* 3. New Signups Velocity — Indigo Violet */}
      <motion.div {...cardMotion(2)} className={cardClass}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-400"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full bg-indigo-500/10 blur-xl opacity-70 group-hover:opacity-100 group-hover:scale-125 transition-all duration-300"
        />
        <div className="min-w-0 relative z-10">
          <p className="text-[11px] font-bold text-slate-500 truncate">
            {translateText('Signups Velocity')}
          </p>
          <div className="flex items-baseline gap-1.5 leading-snug">
            <span className="text-lg font-black tracking-tight text-slate-900 tabular-nums">
              <AnimatedNumber value={stats.signupsMonth} prefix="+" />
            </span>
            <span className="text-[10px] font-bold text-indigo-600 truncate">
              {translateText('This Month')}
            </span>
          </div>
          <p className="text-[10px] font-semibold text-slate-500 truncate tabular-nums">
            {translateText('Today')}: <strong className="text-indigo-700 font-mono">+{stats.signupsToday}</strong> ·{' '}
            {translateText('Last 7 Days')}: <strong className="text-slate-800 font-mono">+{stats.signupsWeek}</strong>
          </p>
        </div>
        <div className="relative z-10 w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-sm shadow-indigo-500/25 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3">
          <Sparkles className="w-4 h-4" />
        </div>
      </motion.div>

      {/* 4. Platform Compliance & Controls — Amber/Rose or Emerald/Sky */}
      <motion.div {...cardMotion(3)} className={cardClass}>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-[2.5px] ${
            stats.attentionCount > 0
              ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500'
              : 'bg-gradient-to-r from-sky-500 via-cyan-400 to-emerald-400'
          }`}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full blur-xl opacity-70 group-hover:opacity-100 group-hover:scale-125 transition-all duration-300 ${
            stats.attentionCount > 0 ? 'bg-amber-500/12' : 'bg-sky-500/10'
          }`}
        />
        <div className="min-w-0 relative z-10">
          <p className="text-[11px] font-bold text-slate-500 truncate">
            {translateText('Platform Controls')}
          </p>
          <div className="flex items-baseline gap-1.5 leading-snug">
            <span className="text-lg font-black tracking-tight text-slate-900 tabular-nums">
              <AnimatedNumber value={stats.attentionCount} />
            </span>
            <span className="text-[10px] font-bold text-slate-500 truncate">
              {translateText('Suspended Orgs')}
            </span>
          </div>
          <p
            className={`text-[10px] font-semibold truncate tabular-nums ${
              stats.attentionCount > 0 ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'
            }`}
          >
            {stats.attentionCount > 0
              ? `${stats.attentionCount} ${translateText('Action Required')}`
              : translateText('All Orgs Compliant')}
            {stats.totalOrgs > 0 ? ` · ${compliancePct}%` : ''}
          </p>
        </div>
        <div
          className={`relative z-10 w-8 h-8 rounded-xl text-white shadow-sm flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3 ${
            stats.attentionCount > 0
              ? 'bg-gradient-to-br from-amber-500 to-rose-500 shadow-amber-500/25'
              : 'bg-gradient-to-br from-sky-500 to-emerald-500 shadow-sky-500/25'
          }`}
        >
          {stats.attentionCount > 0 ? (
            <AlertTriangle className="w-4 h-4" />
          ) : (
            <CheckCircle2 className="w-4 h-4" />
          )}
        </div>
      </motion.div>
    </div>
  );
}
