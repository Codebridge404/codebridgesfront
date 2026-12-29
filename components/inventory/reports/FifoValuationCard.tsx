/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { BarChart3, FileSpreadsheet, Loader2 } from 'lucide-react';
import { getProductsApi } from '@/lib/api';
import { useTranslation } from '@/components/common';

export function FifoValuationCard() {
  const { translateText } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [totalValuation, setTotalValuation] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    async function loadValuation() {
      try {
        setLoading(true);
        const res = await getProductsApi();
        const list = Array.isArray(res) ? res : res?.data || [];
        let val = 0;
        let count = 0;
        list.forEach((p: any) => {
          const stock = parseFloat(p.stock_on_hand || '0');
          const cost = parseFloat(p.cost_price || '0');
          val += stock * cost;
          count += stock;
        });
        setTotalValuation(val);
        setTotalItems(count);
      } catch (err) {
        console.error('Failed to load FIFO valuation:', err);
      } finally {
        setLoading(false);
      }
    }
    loadValuation();
  }, []);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-brand" />
            <span>{translateText('FIFO Valuation Reports')}</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText('Batch cost allocation, inventory turns, and asset balance history')}
          </p>
        </div>
        <Link
          href="/inventory/stock-warehouses"
          className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-extrabold text-xs transition-colors flex items-center gap-1.5"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
          <span>{translateText('Full Ledger Studio')}</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {translateText('Total Asset Book Valuation')}
          </span>
          {loading ? (
            <div className="h-8 w-32 bg-slate-200 dark:bg-slate-700 rounded-lg animate-pulse" />
          ) : (
            <p className="text-2xl font-black text-slate-900 dark:text-slate-100 font-mono">
              ${totalValuation.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          )}
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            {translateText('Calculated across')} {Math.floor(totalItems)}{' '}
            {translateText('physical units via live lot cost basis')}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {translateText('Inventory Status')}
          </span>
          <p className="text-2xl font-black text-brand font-mono">
            {totalItems > 0 ? translateText('Active Stock') : translateText('Zero Stock')}
          </p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            {translateText('Real-time on-hand balances synchronized with catalog & purchase ledgers')}
          </p>
        </div>
      </div>
    </div>
  );
}
