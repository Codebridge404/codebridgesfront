/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Send } from 'lucide-react';
import { useTranslation } from '@/components/common';
import { getCatalogPushesApi, pushCatalogBranchesApi } from '@/lib/api/inventorySuite';

export function InventoryCatalogPushPanel() {
  const { translateText } = useTranslation();
  const [pushes, setPushes] = useState<Array<{ id: number; product_id: number; outlet_ids: string; price_override?: number; status: string }>>([]);
  const [form, setForm] = useState({ product_id: '', outlet_ids: '1', price_override: '' });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await getCatalogPushesApi();
      setPushes(Array.isArray(res?.data) ? res.data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load catalog push history.'));
    }
  }, [translateText]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handlePush = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const ids = form.outlet_ids.split(',').map((s) => Number(s.trim())).filter((n) => Number.isInteger(n) && n > 0);
    if (ids.length === 0) {
      setError(translateText('Please enter at least one valid integer outlet ID.'));
      return;
    }
    try {
      await pushCatalogBranchesApi({
        product_id: Number(form.product_id),
        outlet_ids: ids,
        price_override: form.price_override ? Number(form.price_override) : undefined,
      });
      setNotice(translateText('Catalog update pushed to selected branches.'));
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Catalog push failed.'));
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-3 text-slate-900 dark:text-slate-100">
      <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2"><Send className="w-4 h-4 text-brand" />{translateText('Branch Catalog Push & Price Override')}</h3>
      {error && <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">{error}</div>}
      {notice && <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">{notice}</div>}
      <form onSubmit={handlePush} className="grid grid-cols-1 md:grid-cols-4 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
        <input required type="number" min={1} placeholder={translateText('Product ID')} value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
        <input required placeholder={translateText('Outlet IDs (e.g. 1,2)')} value={form.outlet_ids} onChange={(e) => setForm({ ...form, outlet_ids: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
        <input type="number" min={0} step="0.01" placeholder={translateText('Price Override')} value={form.price_override} onChange={(e) => setForm({ ...form, price_override: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
        <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer">{translateText('Push to Branches')}</button>
      </form>
      <table className="w-full text-xs">
        <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"><tr><th className="px-3 py-2 text-left">{translateText('Product ID')}</th><th className="px-3 py-2 text-left">{translateText('Outlets')}</th><th className="px-3 py-2 text-right">{translateText('Price Override')}</th><th className="px-3 py-2 text-left">{translateText('Status')}</th></tr></thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">{pushes.map((p) => { let parsed = String(p.outlet_ids); try { const arr = JSON.parse(String(p.outlet_ids)); if (Array.isArray(arr)) parsed = arr.join(', '); } catch {} return <tr key={p.id}><td className="px-3 py-1.5 font-mono">#{p.product_id}</td><td className="px-3 py-1.5 font-mono">{parsed}</td><td className="px-3 py-1.5 text-right font-mono">{p.price_override != null ? `$${Number(p.price_override).toFixed(2)}` : '-'}</td><td className="px-3 py-1.5 capitalize">{translateText(String(p.status).replace(/_/g, ' '))}</td></tr>; })}</tbody>
      </table>
    </div>
  );
}
