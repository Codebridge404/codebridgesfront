/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign ShiftReportTab to match unique.md with Dark Mode & EN/KM
 */

'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Clock, Wallet, Scale } from 'lucide-react';
import { useTranslation } from '@/components/common';

interface ShiftReportTabProps {
  shiftData: any;
}

export function ShiftReportTab({ shiftData }: ShiftReportTabProps) {
  const { translateText } = useTranslation();
  if (!shiftData) return null;

  const kpis = [
    {
      label: translateText('Total Shifts Recorded'),
      value: Number(shiftData.summary?.total_shifts ?? 0).toLocaleString(),
      icon: Clock,
      gradient: 'from-blue-600 to-indigo-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.22),transparent_65%)]',
    },
    {
      label: translateText('Opening Float Total'),
      value: `$${Number(shiftData.summary?.total_opening_float ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: Wallet,
      gradient: 'from-emerald-500 to-teal-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_65%)]',
    },
    {
      label: translateText('Net Cash Drawer Variance'),
      value: `$${Number(shiftData.summary?.net_variance ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: Scale,
      gradient: 'from-amber-500 to-orange-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.22),transparent_65%)]',
    },
  ];

  const shifts = Array.isArray(shiftData.shifts) ? shiftData.shifts : [];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {kpis.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: idx * 0.04 }}
              whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
              className="group relative overflow-hidden px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] transition-shadow select-none"
            >
              <div className={`pointer-events-none absolute inset-0 ${card.glow}`} />
              <div className="relative flex items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                    {card.label}
                  </span>
                  <p className="mt-0.5 text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 font-mono tabular-nums tracking-tight leading-none">
                    {card.value}
                  </p>
                </div>
                <div
                  className={`w-8 h-8 rounded-xl bg-gradient-to-br ${card.gradient} text-white flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-50">
            {translateText('Recent Cashier Shifts Log')}
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/90 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 text-[10px] uppercase font-extrabold tracking-wider border-b border-slate-200/80 dark:border-slate-800">
                <th className="py-3 px-4">{translateText('Shift ID')}</th>
                <th className="py-3 px-4">{translateText('Float ($)')}</th>
                <th className="py-3 px-4">{translateText('Expected Cash ($)')}</th>
                <th className="py-3 px-4">{translateText('Actual Cash ($)')}</th>
                <th className="py-3 px-4">{translateText('Variance ($)')}</th>
                <th className="py-3 px-4">{translateText('Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {shifts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400 dark:text-slate-500 font-semibold">
                    {translateText('No cashier shift records found.')}
                  </td>
                </tr>
              ) : (
                shifts.map((sh: any) => (
                  <tr
                    key={sh.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/45 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-slate-50">
                      {typeof sh.id === 'string' ? `${sh.id.substring(0, 8)}...` : sh.id}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-700 dark:text-slate-300">
                      ${Number(sh.opening_float || 0).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-700 dark:text-slate-300">
                      ${Number(sh.expected_cash || 0).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-700 dark:text-slate-300">
                      ${Number(sh.actual_cash || 0).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-amber-600 dark:text-amber-400">
                      ${Number(sh.variance || 0).toFixed(2)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                        {translateText(sh.status)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
