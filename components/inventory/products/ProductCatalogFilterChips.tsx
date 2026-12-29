/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React from 'react';
import { X } from 'lucide-react';
import { StockStatusFilter } from './types';
import { useTranslation } from '@/components/common';

interface ProductCatalogFilterChipsProps {
  search: string;
  onClearSearch: () => void;
  selectedCategory: string;
  onClearCategory: () => void;
  stockStatus: StockStatusFilter;
  onClearStockStatus: () => void;
  totalFiltered: number;
  totalProducts: number;
}

export function ProductCatalogFilterChips({
  search,
  onClearSearch,
  selectedCategory,
  onClearCategory,
  stockStatus,
  onClearStockStatus,
  totalFiltered,
  totalProducts,
}: ProductCatalogFilterChipsProps) {
  const { translateText } = useTranslation();
  const hasFilters = search.trim() !== '' || selectedCategory !== 'all' || stockStatus !== 'all';

  if (!hasFilters) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <span className="text-[11px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
        {translateText('Active Filters:')}
      </span>

      {search.trim() && (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-brand dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60 text-[11px] font-bold">
          <span>
            {translateText('Search:')} &quot;{search}&quot;
          </span>
          <button
            type="button"
            onClick={onClearSearch}
            className="hover:text-brand-strong cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </span>
      )}

      {selectedCategory !== 'all' && (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-brand dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60 text-[11px] font-bold">
          <span>
            {translateText('Category:')} {selectedCategory}
          </span>
          <button
            type="button"
            onClick={onClearCategory}
            className="hover:text-brand-strong cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </span>
      )}

      {stockStatus !== 'all' && (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-brand dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60 text-[11px] font-bold">
          <span>
            {translateText('Status:')}{' '}
            {stockStatus === 'in_stock'
              ? translateText('In Stock')
              : stockStatus === 'low_stock'
              ? translateText('Low Stock')
              : translateText('Out of Stock')}
          </span>
          <button
            type="button"
            onClick={onClearStockStatus}
            className="hover:text-brand-strong cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </span>
      )}

      <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 ml-auto">
        {translateText('Showing')} <strong className="text-slate-900 dark:text-slate-100">{totalFiltered}</strong>{' '}
        {translateText('of')} {totalProducts} {translateText('items')}
      </span>
    </div>
  );
}
