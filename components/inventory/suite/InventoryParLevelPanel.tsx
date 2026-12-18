/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Inventory-Phase-4 - Branch Par-Level Matrix & Auto-Replenishment (#39)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Scale, Sparkles, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
import { getParLevelsApi, saveParLevelApi, autoBalanceParLevelsApi } from '@/lib/api/inventorySuite';

export function InventoryParLevelPanel() {
  const { translateText } = useTranslation();
  const [pars, setPars] = useState<Array<{ id: number; outlet_id: number; product_id: number; min_qty: number; max_qty: number }>>([]);
  const [suggestions, setSuggestions] = useState<Array<{ outlet_id: number; product_id: number; current_qty: number; recommended_transfer_qty: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ outlet_id: '1', product_id: '', min_qty: '5', max_qty: '25' });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getParLevelsApi();
      setPars(Array.isArray(res?.data) ? res.data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load par levels.'));
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await saveParLevelApi({ outlet_id: Number(form.outlet_id), product_id: Number(form.product_id), min_qty: Number(form.min_qty), max_qty: Number(form.max_qty) });
      setForm({ ...form, product_id: '' });
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to save par level.'));
    }
  };

  const handleAutoBalance = async () => {
    setError(null);
    try {
      const res = await autoBalanceParLevelsApi();
      setSuggestions(Array.isArray(res?.data) ? res.data : []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Auto-balance failed.'));
    }
  };

  return (
    <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2"><Scale className="w-4 h-4 text-brand" />{translateText('Par-Level Matrix & Auto-Replenishment')}</h3>
        <button type="button" onClick={handleAutoBalance} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" />{translateText('Auto-Balance Branches')}</button>
      </div>
      {error && <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}
      <form onSubmit={handleSave} className="grid grid-cols-2 md:grid-cols-5 gap-2 p-3 rounded-2xl bg-slate-50 border">
        <input required type="number" min={1} placeholder={translateText('Outlet ID')} value={form.outlet_id} onChange={(e) => setForm({ ...form, outlet_id: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white" />
        <input required type="number" min={1} placeholder={translateText('Product ID')} value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white" />
        <input required type="number" min={0} placeholder={translateText('Min Qty')} value={form.min_qty} onChange={(e) => setForm({ ...form, min_qty: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white" />
        <input required type="number" min={0} placeholder={translateText('Max Qty')} value={form.max_qty} onChange={(e) => setForm({ ...form, max_qty: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white" />
        <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white">{translateText('Save Par')}</button>
      </form>
      {loading ? <div className="py-4 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" /></div> : (
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b"><tr><th className="px-3 py-2 text-left">{translateText('Outlet ID')}</th><th className="px-3 py-2 text-left">{translateText('Product ID')}</th><th className="px-3 py-2 text-right">{translateText('Min Qty')}</th><th className="px-3 py-2 text-right">{translateText('Max Qty')}</th></tr></thead>
          <tbody className="divide-y">{pars.map((p) => <tr key={p.id}><td className="px-3 py-1.5 font-mono">#{p.outlet_id}</td><td className="px-3 py-1.5 font-mono">#{p.product_id}</td><td className="px-3 py-1.5 text-right font-mono">{p.min_qty}</td><td className="px-3 py-1.5 text-right font-mono">{p.max_qty}</td></tr>)}</tbody>
        </table>
      )}
      {suggestions.length > 0 && (
        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs space-y-1">
          <p className="font-bold text-amber-800">{translateText('Recommended Transfers')}:</p>
          {suggestions.map((s, i) => <p key={i} className="font-mono">{translateText('Outlet')} #{s.outlet_id} • {translateText('Product')} #{s.product_id}: {s.current_qty} → +{s.recommended_transfer_qty}</p>)}
        </div>
      )}
    </div>
  );
}
