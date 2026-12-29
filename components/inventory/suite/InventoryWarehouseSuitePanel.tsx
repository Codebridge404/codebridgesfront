/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { MapPin, Sliders, Plus, Trash2, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
import {
  getInventoryLocationsApi,
  createInventoryLocationApi,
  deleteInventoryLocationApi,
  getChannelBuffersApi,
  saveChannelBufferApi,
} from '@/lib/api/inventorySuite';

export function InventoryWarehouseSuitePanel() {
  const { translateText } = useTranslation();
  const [tab, setTab] = useState<'locations' | 'buffers'>('locations');
  const [locations, setLocations] = useState<Array<{ id: number; warehouse_id: number; code: string; zone: string; aisle: string; rack: string; bin: string; capacity: number }>>([]);
  const [buffers, setBuffers] = useState<Array<{ id: number; product_id: number; pos_pct: number; ecommerce_pct: number; safety_stock_units: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [locForm, setLocForm] = useState({ warehouse_id: '1', zone: 'A', aisle: '01', rack: 'R1', bin: 'B1', capacity: '100' });
  const [bufForm, setBufForm] = useState({ product_id: '', pos_pct: 70, safety_stock_units: '5' });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [lRes, bRes] = await Promise.all([getInventoryLocationsApi(), getChannelBuffersApi()]);
      setLocations(Array.isArray(lRes?.data) ? lRes.data : []);
      setBuffers(Array.isArray(bRes?.data) ? bRes.data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load warehouse settings.'));
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleAddLoc = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createInventoryLocationApi({
        ...locForm,
        warehouse_id: Number(locForm.warehouse_id),
        capacity: Number(locForm.capacity || 0),
      });
      setNotice(translateText('Sub-location added.'));
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to add sub-location.'));
    }
  };

  const handleDeleteLoc = async (id: number) => {
    setError(null);
    try {
      await deleteInventoryLocationApi(id);
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to delete sub-location.'));
    }
  };

  const handleSaveBuffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await saveChannelBufferApi({
        product_id: Number(bufForm.product_id),
        pos_pct: Number(bufForm.pos_pct),
        safety_stock_units: Number(bufForm.safety_stock_units || 0),
      });
      setBufForm({ ...bufForm, product_id: '' });
      setNotice(translateText('Channel buffer saved.'));
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to save channel buffer.'));
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-4 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <button type="button" onClick={() => setTab('locations')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${tab === 'locations' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>
          <MapPin className="w-3.5 h-3.5" />{translateText('Warehouse Sub-Locations')}
        </button>
        <button type="button" onClick={() => setTab('buffers')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${tab === 'buffers' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>
          <Sliders className="w-3.5 h-3.5" />{translateText('Omnichannel Safety Buffers')}
        </button>
      </div>

      {error && <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">{error}</div>}
      {notice && <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">{notice}</div>}

      {tab === 'locations' ? (
        <>
          <form onSubmit={handleAddLoc} className="grid grid-cols-2 md:grid-cols-7 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <input required type="number" min={1} placeholder={translateText('Warehouse ID')} value={locForm.warehouse_id} onChange={(e) => setLocForm({ ...locForm, warehouse_id: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input required placeholder={translateText('Zone')} value={locForm.zone} onChange={(e) => setLocForm({ ...locForm, zone: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input required placeholder={translateText('Aisle')} value={locForm.aisle} onChange={(e) => setLocForm({ ...locForm, aisle: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input required placeholder={translateText('Rack')} value={locForm.rack} onChange={(e) => setLocForm({ ...locForm, rack: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input required placeholder={translateText('Bin')} value={locForm.bin} onChange={(e) => setLocForm({ ...locForm, bin: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input type="number" min={0} placeholder={translateText('Capacity')} value={locForm.capacity} onChange={(e) => setLocForm({ ...locForm, capacity: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white flex items-center justify-center gap-1 cursor-pointer"><Plus className="w-3.5 h-3.5" />{translateText('Add Bin')}</button>
          </form>
          {loading ? <div className="py-6 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400 dark:text-slate-500" /></div> : (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {locations.map((l) => (
                <div key={l.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-start justify-between">
                  <div>
                    <p className="font-mono font-bold text-xs text-slate-900 dark:text-slate-100">{l.code}</p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">WH #{l.warehouse_id} • {translateText('Cap')}: {l.capacity}</p>
                  </div>
                  <button type="button" onClick={() => handleDeleteLoc(l.id)} className="text-rose-500 hover:text-rose-700 dark:hover:text-rose-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
              {locations.length === 0 && <p className="col-span-full py-6 text-center text-xs text-slate-400 dark:text-slate-500">{translateText('No sub-locations configured yet.')}</p>}
            </div>
          )}
        </>
      ) : (
        <>
          <form onSubmit={handleSaveBuffer} className="grid grid-cols-1 md:grid-cols-4 gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 items-center">
            <input required type="number" min={1} placeholder={translateText('Product ID')} value={bufForm.product_id} onChange={(e) => setBufForm({ ...bufForm, product_id: e.target.value })} className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <div className="text-xs">
              <div className="flex justify-between font-bold text-slate-600 dark:text-slate-300 mb-1">
                <span>POS: {bufForm.pos_pct}%</span>
                <span>{translateText('Online')}: {100 - bufForm.pos_pct}%</span>
              </div>
              <input type="range" min={0} max={100} value={bufForm.pos_pct} onChange={(e) => setBufForm({ ...bufForm, pos_pct: Number(e.target.value) })} className="w-full" />
            </div>
            <input type="number" min={0} placeholder={translateText('Safety Stock Units')} value={bufForm.safety_stock_units} onChange={(e) => setBufForm({ ...bufForm, safety_stock_units: e.target.value })} className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer">{translateText('Save Allocation')}</button>
          </form>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"><tr><th className="px-3 py-2 text-left">{translateText('Product ID')}</th><th className="px-3 py-2 text-right">POS %</th><th className="px-3 py-2 text-right">{translateText('Online')} %</th><th className="px-3 py-2 text-right">{translateText('Safety Stock')}</th></tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {buffers.map((b) => (
                  <tr key={b.id}><td className="px-3 py-2 font-mono font-bold">#{b.product_id}</td><td className="px-3 py-2 text-right font-mono">{b.pos_pct}%</td><td className="px-3 py-2 text-right font-mono">{b.ecommerce_pct}%</td><td className="px-3 py-2 text-right font-mono">{b.safety_stock_units}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
