/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { AlertOctagon, AlertTriangle, XCircle } from 'lucide-react';
import { useTranslation } from '@/components/common';

interface ExpiredMetricsCardsProps {
  expiredCount: number;
  expiringSoonCount: number;
  totalWastageValuation: number;
}

export const ExpiredMetricsCards: React.FC<ExpiredMetricsCardsProps> = ({
  expiredCount,
  expiringSoonCount,
  totalWastageValuation,
}) => {
  const { translateText } = useTranslation();
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <motion.div
        whileHover={{ y: -3 }}
        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
        className="relative overflow-hidden px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full bg-rose-500/15 blur-xl"
        />
        <div className="relative">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {translateText('Expired Inventory Units')}
          </p>
          <h4 className="text-lg font-black tabular-nums text-rose-600 dark:text-rose-400">{expiredCount}</h4>
        </div>
        <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center shadow-sm">
          <AlertOctagon className="w-4 h-4" />
        </div>
      </motion.div>

      <motion.div
        whileHover={{ y: -3 }}
        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
        className="relative overflow-hidden px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full bg-amber-500/15 blur-xl"
        />
        <div className="relative">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {translateText('Expiring Soon (< 30 Days)')}
          </p>
          <h4 className="text-lg font-black tabular-nums text-amber-600 dark:text-amber-400">{expiringSoonCount}</h4>
        </div>
        <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-sm">
          <AlertTriangle className="w-4 h-4" />
        </div>
      </motion.div>

      <motion.div
        whileHover={{ y: -3 }}
        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
        className="relative overflow-hidden px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full bg-slate-500/15 blur-xl"
        />
        <div className="relative">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {translateText('Potential Valuation Loss')}
          </p>
          <h4 className="text-lg font-black tabular-nums text-slate-900 dark:text-slate-100">
            ${totalWastageValuation.toFixed(2)}
          </h4>
        </div>
        <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-slate-600 to-slate-800 text-white flex items-center justify-center shadow-sm">
          <XCircle className="w-4 h-4" />
        </div>
      </motion.div>
    </div>
  );
};
