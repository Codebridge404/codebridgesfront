/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React from 'react';
import { Boxes, CheckCircle2, AlertTriangle } from 'lucide-react';
import { ProductStats, StockStatusFilter } from './types';
import { useTranslation } from '@/components/common';

interface ProductCatalogStatsProps {
  stats: ProductStats;
  currentStatus: StockStatusFilter;
  onSelectStatus: (status: StockStatusFilter) => void;
}

export function ProductCatalogStats({
  stats,
  currentStatus,
  onSelectStatus,
}: ProductCatalogStatsProps) {
  const { translateText } = useTranslation();
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
      {/* Total SKUs */}
      <button
        type="button"
        onClick={() => onSelectStatus('all')}
        className={`px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
          currentStatus === 'all'
            ? 'bg-blue-50 dark:bg-blue-950/50 border-brand/40 ring-2 ring-brand/20 shadow-2xs'
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Boxes
            className={`w-3.5 h-3.5 shrink-0 ${
              currentStatus === 'all' ? 'text-brand' : 'text-slate-400 dark:text-slate-500'
            }`}
          />
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 truncate">
            {translateText('Total SKUs')}
          </span>
        </div>
        <span className="text-xs font-black text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded font-mono border border-slate-200 dark:border-slate-700 shrink-0">
          {stats.total}
        </span>
      </button>

      {/* In Stock */}
      <button
        type="button"
        onClick={() => onSelectStatus('in_stock')}
        className={`px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
          currentStatus === 'in_stock'
            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 ring-2 ring-emerald-500/20 shadow-2xs'
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 truncate">
            {translateText('In Stock')}
          </span>
        </div>
        <span className="text-xs font-black text-emerald-800 dark:text-emerald-200 bg-emerald-100/80 dark:bg-emerald-900/50 px-1.5 py-0.5 rounded font-mono border border-emerald-200/60 dark:border-emerald-800/60 shrink-0">
          {stats.inStock}
        </span>
      </button>

      {/* Low Stock Warning */}
      <button
        type="button"
        onClick={() => onSelectStatus('low_stock')}
        className={`px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
          currentStatus === 'low_stock'
            ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 ring-2 ring-amber-500/20 shadow-2xs'
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 truncate">
            {translateText('Low Stock')}
          </span>
        </div>
        <span className="text-xs font-black text-amber-800 dark:text-amber-200 bg-amber-100/80 dark:bg-amber-900/50 px-1.5 py-0.5 rounded font-mono border border-amber-200/60 dark:border-amber-800/60 shrink-0">
          {stats.lowStock}
        </span>
      </button>

      {/* Out of Stock */}
      <button
        type="button"
        onClick={() => onSelectStatus('out_of_stock')}
        className={`px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
          currentStatus === 'out_of_stock'
            ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700 ring-2 ring-rose-500/20 shadow-2xs'
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
          <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300 truncate">
            {translateText('Out of Stock')}
          </span>
        </div>
        <span className="text-xs font-black text-rose-800 dark:text-rose-200 bg-rose-100/80 dark:bg-rose-900/50 px-1.5 py-0.5 rounded font-mono border border-rose-200/60 dark:border-rose-800/60 shrink-0">
          {stats.outOfStock}
        </span>
      </button>
    </div>
  );
}
