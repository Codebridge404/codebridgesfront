/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { TrendingUp, Download, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
import {
  getInventoryAbcApi,
  getInventoryForecastApi,
  getInventoryShrinkageApi,
  downloadInventoryFileApi,
} from '@/lib/api/inventorySuite';

export function InventoryAnalyticsSuitePanel() {
  const { translateText } = useTranslation();
  const [tab, setTab] = useState<'abc' | 'forecast' | 'shrinkage'>('abc');
  const [abc, setAbc] = useState<Array<{ id: number; sku: string; name: string; revenue_90d: number; abc_class: string; is_dead_stock: boolean }>>([]);
  const [forecast, setForecast] = useState<Array<{ id: number; sku: string; name: string; daily_velocity: number; available_stock: number; days_until_stockout: number | null; suggested_reorder_qty: number }>>([]);
  const [shrinkage, setShrinkage] = useState<Array<{ reason: string; sku: string; name: string; units_lost: number; value_lost: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (tab === 'abc') setAbc((await getInventoryAbcApi())?.data?.items || []);
      if (tab === 'forecast') setForecast((await getInventoryForecastApi(30))?.data?.items || []);
      if (tab === 'shrinkage') setShrinkage((await getInventoryShrinkageApi())?.data?.rows || []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load analytics.'));
    } finally {
      setLoading(false);
    }
  }, [tab, translateText]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleExportShrinkage = async () => {
    setError(null);
    try {
      await downloadInventoryFileApi('/inventory/shrinkage-analytics?format=csv', 'inventory-shrinkage-claim.csv');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('CSV export failed.'));
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-4 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setTab('abc')} className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${tab === 'abc' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>{translateText('ABC Pareto & Dead Stock')}</button>
          <button type="button" onClick={() => setTab('forecast')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${tab === 'forecast' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}><TrendingUp className="w-3.5 h-3.5" />{translateText('Demand Forecast')}</button>
          <button type="button" onClick={() => setTab('shrinkage')} className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${tab === 'shrinkage' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>{translateText('Shrinkage & Loss Prevention')}</button>
        </div>
        {tab === 'shrinkage' && (
          <button type="button" onClick={handleExportShrinkage} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 cursor-pointer">
            <Download className="w-3.5 h-3.5" />{translateText('Export Claim CSV')}
          </button>
        )}
      </div>

      {error && <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">{error}</div>}
      {loading && <div className="py-8 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto text-brand" /></div>}

      {!loading && tab === 'abc' && (
        <div className="overflow-x-auto max-h-80">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"><tr><th className="px-3 py-2 text-left">{translateText('SKU')}</th><th className="px-3 py-2 text-left">{translateText('Product')}</th><th className="px-3 py-2 text-right">{translateText('90d Revenue')}</th><th className="px-3 py-2 text-center">{translateText('Class')}</th><th className="px-3 py-2 text-left">{translateText('Status')}</th></tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {abc.slice(0, 50).map((r) => (
                <tr key={r.id}><td className="px-3 py-1.5 font-mono">{r.sku}</td><td className="px-3 py-1.5 font-medium">{r.name}</td><td className="px-3 py-1.5 text-right font-mono">${Number(r.revenue_90d).toFixed(2)}</td><td className="px-3 py-1.5 text-center font-bold">{translateText(String(r.abc_class))}</td><td className="px-3 py-1.5">{r.is_dead_stock ? <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300">{translateText('Dead Stock')}</span> : <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{translateText('Active')}</span>}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && tab === 'forecast' && (
        <div className="overflow-x-auto max-h-80">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"><tr><th className="px-3 py-2 text-left">{translateText('SKU')}</th><th className="px-3 py-2 text-left">{translateText('Product')}</th><th className="px-3 py-2 text-right">{translateText('Daily Velocity')}</th><th className="px-3 py-2 text-right">{translateText('Available')}</th><th className="px-3 py-2 text-right">{translateText('Days Left')}</th><th className="px-3 py-2 text-right">{translateText('Suggested Reorder')}</th></tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {forecast.slice(0, 50).map((r) => (
                <tr key={r.id}><td className="px-3 py-1.5 font-mono">{r.sku}</td><td className="px-3 py-1.5 font-medium">{r.name}</td><td className="px-3 py-1.5 text-right font-mono">{r.daily_velocity}</td><td className="px-3 py-1.5 text-right font-mono">{r.available_stock}</td><td className="px-3 py-1.5 text-right font-mono">{r.days_until_stockout ?? '-'}</td><td className="px-3 py-1.5 text-right font-mono font-bold text-brand">{r.suggested_reorder_qty}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && tab === 'shrinkage' && (
        <table className="w-full text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"><tr><th className="px-3 py-2 text-left">{translateText('Reason')}</th><th className="px-3 py-2 text-left">{translateText('SKU')}</th><th className="px-3 py-2 text-left">{translateText('Product')}</th><th className="px-3 py-2 text-right">{translateText('Units Lost')}</th><th className="px-3 py-2 text-right">{translateText('Value Lost')}</th></tr></thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {shrinkage.length === 0 ? <tr><td colSpan={5} className="py-6 text-center text-slate-400 dark:text-slate-500">{translateText('No shrinkage events recorded.')}</td></tr> : shrinkage.map((r, i) => (
              <tr key={`${r.sku}-${r.reason}-${i}`}><td className="px-3 py-1.5 capitalize font-semibold">{r.reason ? translateText(String(r.reason).replace(/_/g, ' ')) : '—'}</td><td className="px-3 py-1.5 font-mono">{r.sku}</td><td className="px-3 py-1.5">{r.name}</td><td className="px-3 py-1.5 text-right font-mono">{r.units_lost}</td><td className="px-3 py-1.5 text-right font-mono text-rose-700 dark:text-rose-400 font-bold">${Number(r.value_lost).toFixed(2)}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
