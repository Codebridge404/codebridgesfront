/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign SalesReportTab to match unique.md with Dark Mode & EN/KM
 */

'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { DollarSign, Package, TrendingUp, Percent } from 'lucide-react';
import { useTranslation } from '@/components/common';

interface SalesReportTabProps {
  salesData: any;
}

export function SalesReportTab({ salesData }: SalesReportTabProps) {
  const { translateText } = useTranslation();
  if (!salesData) return null;

  const kpis = [
    {
      label: translateText('Total Revenue'),
      value: `$${Number(salesData.summary?.total_revenue ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      sub: translateText('Gross sales volume'),
      icon: DollarSign,
      gradient: 'from-blue-600 to-indigo-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.22),transparent_65%)]',
      pill: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
    },
    {
      label: translateText('Estimated COGS'),
      value: `$${Number(salesData.summary?.cogs ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      sub: translateText('Cost of goods sold'),
      icon: Package,
      gradient: 'from-amber-500 to-orange-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.22),transparent_65%)]',
      pill: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
    },
    {
      label: translateText('Gross Profit'),
      value: `$${Number(salesData.summary?.gross_profit ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      sub: translateText('Net profit generated'),
      icon: TrendingUp,
      gradient: 'from-emerald-500 to-teal-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_65%)]',
      pill: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    },
    {
      label: translateText('Profit Margin'),
      value: `${salesData.summary?.gross_margin_pct ?? 0}%`,
      sub: translateText('Average net margin %'),
      icon: Percent,
      gradient: 'from-violet-500 to-purple-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.22),transparent_65%)]',
      pill: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
    },
  ];

  const topProducts = Array.isArray(salesData.top_products) ? salesData.top_products : [];

  return (
    <div className="space-y-3">
      {/* 4 Sleek Compact KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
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
                  <div className="mt-0.5 flex items-baseline gap-2 flex-wrap">
                    <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 font-mono tabular-nums tracking-tight leading-none">
                      {card.value}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold truncate ${card.pill}`}>
                      {card.sub}
                    </span>
                  </div>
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

      {/* Top Selling Products Table */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-50">
            {translateText('Top 10 Selling Products')}
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/90 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 text-[10px] uppercase font-extrabold tracking-wider border-b border-slate-200/80 dark:border-slate-800">
                <th className="py-3 px-4">{translateText('Product Name')}</th>
                <th className="py-3 px-4 text-center">{translateText('Units Sold')}</th>
                <th className="py-3 px-4 text-right">{translateText('Revenue Generated ($)')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {topProducts.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-10 text-center text-slate-400 dark:text-slate-500 font-semibold">
                    {translateText('No product sales recorded yet.')}
                  </td>
                </tr>
              ) : (
                topProducts.map((tp: any, idx: number) => (
                  <tr
                    key={idx}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/45 transition-colors"
                  >
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-50">
                      {tp.product_name}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                      {Number(tp.total_quantity).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                      ${Number(tp.total_revenue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
