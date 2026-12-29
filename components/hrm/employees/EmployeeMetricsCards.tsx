/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Briefcase, CheckCircle2, DollarSign } from 'lucide-react';
import { useTranslation } from '@/components/common';

interface EmployeeMetricsCardsProps {
  totalEmployees: number;
  activeStaff: number;
  totalPayroll: number;
}

export const EmployeeMetricsCards: React.FC<EmployeeMetricsCardsProps> = ({
  totalEmployees,
  activeStaff,
  totalPayroll,
}) => {
  const { translateText } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  const cards = [
    {
      label: translateText('Total Staff Count'),
      value: totalEmployees,
      icon: Briefcase,
      glow: 'bg-blue-500/10',
      badge: 'from-blue-600 to-indigo-500 shadow-blue-500/25',
      valueColor: 'text-slate-900 dark:text-slate-100',
    },
    {
      label: translateText('Active Staff Members'),
      value: activeStaff,
      icon: CheckCircle2,
      glow: 'bg-emerald-500/10',
      badge: 'from-emerald-500 to-teal-500 shadow-emerald-500/25',
      valueColor: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: translateText('Monthly Payroll Budget'),
      value: `$${totalPayroll.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      icon: DollarSign,
      glow: 'bg-rose-500/10',
      badge: 'from-rose-500 to-pink-500 shadow-rose-500/25',
      valueColor: 'text-indigo-600 dark:text-indigo-400',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
      {cards.map((c, idx) => {
        const IconComp = c.icon;
        return (
          <motion.div
            key={idx}
            whileHover={prefersReducedMotion ? undefined : { y: -3 }}
            className="group relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-shadow flex items-center justify-between gap-2.5"
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full ${c.glow} blur-xl opacity-70 group-hover:opacity-100 group-hover:scale-125 transition-all duration-300`}
            />
            <div className="min-w-0 relative z-10">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                {c.label}
              </p>
              <h4 className={`text-lg font-black tabular-nums leading-snug ${c.valueColor}`}>
                {c.value}
              </h4>
            </div>
            <div
              className={`relative z-10 w-8 h-8 rounded-xl bg-gradient-to-br ${c.badge} text-white shadow-sm flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3`}
            >
              <IconComp className="w-4 h-4" />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};
