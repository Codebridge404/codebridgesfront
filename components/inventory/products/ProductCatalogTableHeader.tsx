/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React from 'react';
import { useTranslation } from '@/components/common';

export function ProductCatalogTableHeader() {
  const { translateText } = useTranslation();
  return (
    <thead className="sticky top-0 z-40 bg-slate-50 dark:bg-slate-800/95 border-b border-slate-200 dark:border-slate-700 select-none text-[11px]">
      <tr>
        {/* Pinned Column 1: Product & SKU */}
        <th className="sticky left-0 top-0 z-50 bg-slate-50 dark:bg-slate-800/95 px-3 py-3 text-left font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider w-[190px] min-w-[190px] max-w-[190px]">
          <span>{translateText('Product & SKU')}</span>
        </th>

        {/* Pinned Column 2: Category */}
        <th className="sticky left-[190px] top-0 z-50 bg-slate-50 dark:bg-slate-800/95 px-3 py-3 text-left font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider w-[120px] min-w-[120px] max-w-[120px]">
          <span>{translateText('Category')}</span>
        </th>

        {/* Pinned Column 3: Actions (stay with after category) */}
        <th className="sticky left-[310px] top-0 z-50 bg-slate-50 dark:bg-slate-800/95 px-2 py-3 text-center font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider w-[155px] min-w-[155px] max-w-[155px] border-r border-slate-200 dark:border-slate-700 shadow-[4px_0_8px_-2px_rgba(0,0,0,0.04)]">
          <span>{translateText('Actions')}</span>
        </th>

        {/* Scrollable Column 4: Quantity (Stock) */}
        <th className="sticky top-0 z-40 bg-slate-50 dark:bg-slate-800/95 px-3.5 py-3 text-left font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider w-[150px] min-w-[150px]">
          <span>{translateText('Quantity (Stock)')}</span>
        </th>

        {/* Scrollable Column 5: Selling Price */}
        <th className="sticky top-0 z-40 bg-slate-50 dark:bg-slate-800/95 px-3.5 py-3 text-left font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider w-[120px] min-w-[120px]">
          <span>{translateText('Selling Price')}</span>
        </th>

        {/* Scrollable Column 6: Cost Price */}
        <th className="sticky top-0 z-40 bg-slate-50 dark:bg-slate-800/95 px-3.5 py-3 text-left font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider w-[120px] min-w-[120px]">
          <span>{translateText('Cost Price')}</span>
        </th>

        {/* Scrollable Column 7: Gross Margin */}
        <th className="sticky top-0 z-40 bg-slate-50 dark:bg-slate-800/95 px-3.5 py-3 text-left font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider w-[130px] min-w-[130px]">
          <span>{translateText('Margin ($/%)')}</span>
        </th>

        {/* Scrollable Column 8: Min Buffer Threshold */}
        <th className="sticky top-0 z-40 bg-slate-50 dark:bg-slate-800/95 px-3.5 py-3 text-left font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider w-[120px] min-w-[120px]">
          <span>{translateText('Min Buffer')}</span>
        </th>

        {/* Scrollable Column 9: Total Valuation */}
        <th className="sticky top-0 z-40 bg-slate-50 dark:bg-slate-800/95 px-3.5 py-3 text-left font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider w-[130px] min-w-[130px]">
          <span>{translateText('Valuation')}</span>
        </th>

        {/* Scrollable Column 10: Barcode */}
        <th className="sticky top-0 z-40 bg-slate-50 dark:bg-slate-800/95 px-3.5 py-3 text-left font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider w-[140px] min-w-[140px]">
          <span>{translateText('Barcode')}</span>
        </th>

        {/* Scrollable Column 11: Description */}
        <th className="sticky top-0 z-40 bg-slate-50 dark:bg-slate-800/95 px-3.5 py-3 text-left font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider w-[180px] min-w-[180px]">
          <span>{translateText('Description')}</span>
        </th>

        {/* Scrollable Column 12: Active Status */}
        <th className="sticky top-0 z-40 bg-slate-50 dark:bg-slate-800/95 px-3.5 py-3 text-left font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider w-[120px] min-w-[120px]">
          <span>{translateText('Status')}</span>
        </th>
      </tr>
    </thead>
  );
}
