'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Building2, CheckCircle2, Monitor } from 'lucide-react';
import { useTranslation } from '@/components/common';

interface StoreMetricsCardsProps {
  totalStores: number;
  activeStores: number;
  totalRegisters: number;
  maxStores?: number | null;
  maxRegisters?: number | null;
}

export const StoreMetricsCards: React.FC<StoreMetricsCardsProps> = ({
  totalStores,
  activeStores,
  totalRegisters,
  maxStores = null,
  maxRegisters = null,
}) => {
  const { translateText } = useTranslation();
  const isStoreLimitReached = maxStores !== null && maxStores > 0 && totalStores >= maxStores;
  const isRegisterLimitReached = maxRegisters !== null && totalRegisters >= maxRegisters;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <motion.div
        whileHover={{ scale: 1.02 }}
        className={`p-4 rounded-2xl bg-transparent border flex items-center justify-between ${
          isStoreLimitReached
            ? 'border-amber-300 dark:border-amber-500/40 bg-amber-50/40 dark:bg-amber-500/5'
            : 'border-slate-300/80 dark:border-slate-800'
        }`}
      >
        <div>
          <div className="flex items-baseline gap-2">
            <h4 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tabular-nums">
              {maxStores !== null ? `${totalStores} / ${maxStores}` : totalStores}
            </h4>
            {isStoreLimitReached && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold uppercase">
                {translateText('Limit Reached')}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText('Total Store Outlets')}
          </p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-slate-200/50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center font-bold border border-slate-300/60 dark:border-slate-700">
          <Building2 className="w-5 h-5" />
        </div>
      </motion.div>

      <motion.div
        whileHover={{ scale: 1.02 }}
        className="p-4 rounded-2xl bg-transparent border border-slate-300/80 dark:border-slate-800 flex items-center justify-between"
      >
        <div>
          <h4 className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {activeStores}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText('Active & Trading')}
          </p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold border border-emerald-200/60 dark:border-emerald-500/30">
          <CheckCircle2 className="w-5 h-5" />
        </div>
      </motion.div>

      <motion.div
        whileHover={{ scale: 1.02 }}
        className={`p-4 rounded-2xl bg-transparent border flex items-center justify-between ${
          isRegisterLimitReached && maxRegisters !== null && maxRegisters > 0
            ? 'border-amber-300 dark:border-amber-500/40 bg-amber-50/40 dark:bg-amber-500/5'
            : 'border-slate-300/80 dark:border-slate-800'
        }`}
      >
        <div>
          <h4 className="text-xl font-extrabold text-brand dark:text-blue-400 tabular-nums">
            {maxRegisters !== null ? `${totalRegisters} / ${maxRegisters}` : totalRegisters}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText('POS Registers Deployed')}
          </p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-brand-subtle dark:bg-brand/15 text-brand dark:text-blue-400 flex items-center justify-center font-bold border border-brand/20 dark:border-brand/30">
          <Monitor className="w-5 h-5" />
        </div>
      </motion.div>
    </div>
  );
};
