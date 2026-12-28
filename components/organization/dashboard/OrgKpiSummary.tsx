/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useEffect, useState } from 'react';
import { animate, motion, useReducedMotion } from 'framer-motion';
import { Building2, Users, Layers, ShieldCheck } from 'lucide-react';
import { useTranslation } from '@/components/common';

interface OrgKpiSummaryProps {
  outletsCount: number;
  staffCount: number;
  activeModulesCount: number;
  planName?: string;
  loading?: boolean;
}

function AnimatedNumber({ value }: { value: number }) {
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, value, {
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, prefersReducedMotion]);

  return <>{display.toLocaleString()}</>;
}

export function OrgKpiSummary({
  outletsCount,
  staffCount,
  activeModulesCount,
  planName = 'Enterprise Tier',
  loading = false,
}: OrgKpiSummaryProps) {
  const { translateText } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="bg-white dark:bg-[#111827] px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_8px_rgba(15,23,42,0.03)] animate-pulse flex items-center justify-between gap-2.5"
          >
            <div className="space-y-1.5 flex-1">
              <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded w-24" />
              <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded w-14" />
              <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded w-28" />
            </div>
            <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0" />
          </div>
        ))}
      </div>
    );
  }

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
    'relative overflow-hidden bg-white dark:bg-[#111827] px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-[0_12px_26px_-10px_rgba(37,99,235,0.16)] dark:hover:shadow-[0_12px_26px_-10px_rgba(37,99,235,0.28)] transition-shadow flex items-center justify-between gap-2.5 select-none group cursor-default';

  const cards = [
    {
      label: translateText('Store Outlets & Hubs'),
      numericValue: outletsCount,
      sub: `${outletsCount} ${translateText(
        outletsCount === 1 ? 'registered location' : 'registered locations'
      )}`,
      icon: Building2,
      glow: 'bg-amber-500/12 dark:bg-amber-500/20',
      badge: 'bg-gradient-to-br from-amber-500 to-orange-500 shadow-amber-500/25',
    },
    {
      label: translateText('Assigned Workspace Staff'),
      numericValue: staffCount,
      sub: `${staffCount} ${translateText(
        staffCount === 1 ? 'active team member' : 'active team members'
      )}`,
      icon: Users,
      glow: 'bg-brand/10 dark:bg-brand/20',
      badge: 'bg-gradient-to-br from-brand to-blue-500 shadow-brand/25',
    },
    {
      label: translateText('Subscribed Service Suites'),
      numericValue: activeModulesCount,
      sub: `${activeModulesCount} ${translateText('suites operating')}`,
      icon: Layers,
      glow: 'bg-emerald-500/10 dark:bg-emerald-500/20',
      badge: 'bg-gradient-to-br from-emerald-500 to-teal-500 shadow-emerald-500/25',
    },
    {
      label: translateText('Tenant Workspace Tier'),
      textValue: translateText(planName),
      sub: translateText('Dedicated quota allocated'),
      icon: ShieldCheck,
      glow: 'bg-indigo-500/10 dark:bg-indigo-500/20',
      badge: 'bg-gradient-to-br from-indigo-500 to-violet-500 shadow-indigo-500/25',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <motion.div key={card.label} {...cardMotion(idx)} className={cardClass}>
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full blur-xl opacity-70 group-hover:opacity-100 group-hover:scale-125 transition-all duration-300 ${card.glow}`}
            />
            <div className="min-w-0 relative z-10">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                {card.label}
              </p>
              <div className="leading-snug">
                {card.textValue !== undefined ? (
                  <p className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-slate-50 truncate">
                    {card.textValue}
                  </p>
                ) : (
                  <p className="text-lg font-black tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
                    <AnimatedNumber value={card.numericValue ?? 0} />
                  </p>
                )}
              </div>
              <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate tabular-nums">
                {card.sub}
              </p>
            </div>
            <div
              className={`relative z-10 w-8 h-8 rounded-xl text-white shadow-sm flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3 ${card.badge}`}
            >
              <Icon className="w-4 h-4" />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
