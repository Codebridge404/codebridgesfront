/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign TaxReportTab to match unique.md with Dark Mode & EN/KM
 */

'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Receipt, Coins, Landmark, FileSpreadsheet } from 'lucide-react';
import { useTranslation } from '@/components/common';

interface TaxReportTabProps {
  taxData: any;
}

export function TaxReportTab({ taxData }: TaxReportTabProps) {
  const { translateText } = useTranslation();
  if (!taxData) return null;

  const kpis = [
    {
      label: translateText('Taxable Sales (USD)'),
      value: `$${Number(taxData.taxable_sales_usd ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: Receipt,
      gradient: 'from-blue-600 to-indigo-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.22),transparent_65%)]',
    },
    {
      label: translateText('10% VAT Collected (USD)'),
      value: `$${Number(taxData.vat_collected_usd ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: Landmark,
      gradient: 'from-violet-500 to-purple-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.22),transparent_65%)]',
    },
    {
      label: translateText('Grand Total (KHR Equivalent)'),
      value: `៛${Number(taxData.grand_total_khr ?? 0).toLocaleString()}`,
      icon: Coins,
      gradient: 'from-emerald-500 to-teal-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_65%)]',
    },
  ];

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

      <div className="p-5 bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-50">
            {translateText('Official Tax Settlement Summary')}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
          <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
            <p className="text-[11px] font-sans font-semibold text-slate-500 dark:text-slate-400">
              {translateText('VAT Rate Applied:')}
            </p>
            <p className="font-black text-base text-slate-900 dark:text-slate-50 mt-1">
              {taxData.vat_rate ?? translateText('N/A')}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
            <p className="text-[11px] font-sans font-semibold text-slate-500 dark:text-slate-400">
              {translateText('Exchange Rate Benchmark:')}
            </p>
            <p className="font-black text-base text-slate-900 dark:text-slate-50 mt-1">
              {taxData.exchange_rate ?? translateText('N/A')}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200/70 dark:border-blue-500/25">
            <p className="text-[11px] font-sans font-semibold text-blue-700 dark:text-blue-300">
              {translateText('VAT Payable KHR:')}
            </p>
            <p className="font-black text-base text-blue-700 dark:text-blue-300 mt-1">
              ៛{Number(taxData.vat_collected_khr ?? 0).toLocaleString()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
