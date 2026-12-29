/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ClipboardList, ShieldAlert, Layers, ScanBarcode, Check, X, Loader2 } from 'lucide-react';
import { useToast, useTranslation } from '@/components/common';
import { getAuthUser } from '@/lib/api/client';
import {
  getPickingWavesApi,
  createPickingWaveApi,
  updatePutAwayApi,
  getQcInspectionsApi,
  createQcInspectionApi,
  decideQcInspectionApi,
  getInventoryBomsApi,
  createInventoryBomApi,
  assembleInventoryBomApi,
  submitInventoryOfflineSyncApi,
} from '@/lib/api/inventorySuite';

const OFFLINE_SCAN_QUEUE_PREFIX = 'inventory_offline_scan_queue';

function getOfflineScanQueueKey(): string {
  if (typeof window === 'undefined') return `${OFFLINE_SCAN_QUEUE_PREFIX}_anon`;
  try {
    const user = getAuthUser();
    const tenantId = user?.tenant_id || user?.tenant?.id || window.localStorage.getItem('active_tenant_id');
    return `${OFFLINE_SCAN_QUEUE_PREFIX}_${tenantId || 'anon'}`;
  } catch {
    return `${OFFLINE_SCAN_QUEUE_PREFIX}_anon`;
  }
}

export function InventoryFulfillmentView() {
  const toast = useToast();
  const { translateText } = useTranslation();
  const [tab, setTab] = useState<'waves' | 'qc' | 'bom' | 'scanner'>('waves');
  const [waves, setWaves] = useState<Array<{ id: number; wave_number: string; wave_type: string; warehouse_id: number; status: string }>>([]);
  const [qcs, setQcs] = useState<Array<{ id: number; product_id: number; quantity: number; sample_size: number; defect_count: number; status: string }>>([]);
  const [boms, setBoms] = useState<Array<{ id: number; product_id: number; name: string; items?: Array<{ component_product_id: number; quantity_required: number }> }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [wForm, setWForm] = useState({ warehouse_id: '1', wave_type: 'pick', product_id: '', target_qty: '1' });
  const [qForm, setQForm] = useState({ product_id: '', quantity: '1', sample_size: '1' });
  const [bForm, setBForm] = useState({ product_id: '', name: '', component_product_id: '', quantity_required: '1' });
  const [assembleTarget, setAssembleTarget] = useState<{ id: number; name: string } | null>(null);
  const [assembleForm, setAssembleForm] = useState({ outlet_id: '1', quantity: '1' });
  const [assembling, setAssembling] = useState(false);
  const [scanCode, setScanCode] = useState('');
  const [offlineQueue, setOfflineQueue] = useState<Array<{ idempotency_key: string; action: string; payload: { barcode: string } }>>([]);
  const [syncing, setSyncing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [wRes, qRes, bRes] = await Promise.all([getPickingWavesApi(), getQcInspectionsApi(), getInventoryBomsApi()]);
      setWaves(Array.isArray(wRes?.data) ? wRes.data : []);
      setQcs(Array.isArray(qRes?.data) ? qRes.data : []);
      setBoms(Array.isArray(bRes?.data) ? bRes.data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load fulfillment workspace.'));
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(getOfflineScanQueueKey());
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        setOfflineQueue(parsed);
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  const persistOfflineQueue = (
    next: Array<{ idempotency_key: string; action: string; payload: { barcode: string } }>
  ) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(getOfflineScanQueueKey(), JSON.stringify(next));
    } catch {
      // Ignore storage write errors
    }
  };

  const handleQueueScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanCode.trim()) return;
    setOfflineQueue((prev) => {
      const next = [
        ...prev,
        {
          idempotency_key: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          action: 'scan',
          payload: { barcode: scanCode.trim() },
        },
      ];
      persistOfflineQueue(next);
      return next;
    });
    setScanCode('');
  };

  const handleSyncOffline = async () => {
    if (syncing || offlineQueue.length === 0) return;
    const batch = offlineQueue;
    const syncedKeys = new Set(batch.map((item) => item.idempotency_key));
    setSyncing(true);
    setError(null);
    try {
      await submitInventoryOfflineSyncApi(batch);
      setNotice(`${translateText('Synced offline scan events')}: ${batch.length}`);
      setOfflineQueue((prev) => {
        const next = prev.filter((item) => !syncedKeys.has(item.idempotency_key));
        persistOfflineQueue(next);
        return next;
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Offline sync failed.'));
    } finally {
      setSyncing(false);
    }
  };

  const handleAssembleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assembleTarget) return;
    const outletId = Number(assembleForm.outlet_id.trim());
    if (!Number.isInteger(outletId) || outletId < 1) {
      toast.error(translateText('Please enter a valid outlet ID (integer >= 1).'));
      return;
    }
    const qty = Number(assembleForm.quantity.trim());
    if (!Number.isFinite(qty) || qty <= 0) {
      toast.error(translateText('Please enter a valid quantity greater than 0.'));
      return;
    }
    setError(null);
    setAssembling(true);
    try {
      await assembleInventoryBomApi(assembleTarget.id, { outlet_id: outletId, quantity: qty });
      toast.success(translateText('Kit assembled.'));
      setNotice(translateText('Kit assembled.'));
      setAssembleTarget(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Assembly failed.');
      toast.error(msg);
      setError(msg);
    } finally {
      setAssembling(false);
    }
  };

  return (
    <div className="space-y-4 w-full font-sans text-slate-900 dark:text-slate-100 pb-6">
      {/* Executive Header */}
      <div className="relative overflow-hidden bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center gap-3">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 w-56 h-56 rounded-full bg-blue-500/10 dark:bg-blue-500/5 blur-3xl"
        />
        <div className="relative w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200/80 dark:border-blue-800/60 text-brand flex items-center justify-center">
          <ClipboardList className="w-5 h-5" />
        </div>
        <div className="relative">
          <h1 className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
            {translateText('Fulfillment, Picking Waves & QC')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText('Manage picking waves, quality control inspection gates, BOM kitting, and barcode sync')}
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-4">
        <div className="flex flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <button type="button" onClick={() => setTab('waves')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${tab === 'waves' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}><ClipboardList className="w-3.5 h-3.5" />{translateText('Picking & Put-Away Waves')}</button>
          <button type="button" onClick={() => setTab('qc')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${tab === 'qc' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}><ShieldAlert className="w-3.5 h-3.5" />{translateText('QC Inspection Gate')}</button>
          <button type="button" onClick={() => setTab('bom')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${tab === 'bom' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}><Layers className="w-3.5 h-3.5" />{translateText('BOM & Kitting')}</button>
          <button type="button" onClick={() => setTab('scanner')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${tab === 'scanner' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}><ScanBarcode className="w-3.5 h-3.5" />{translateText('Barcode Scanner & Sync')}</button>
        </div>

        {error && <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">{error}</div>}
        {notice && <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">{notice}</div>}
        {loading && <div className="py-6 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400 dark:text-slate-500" /></div>}

        {!loading && tab === 'waves' && (
          <div className="space-y-3">
            <form onSubmit={async (e) => { e.preventDefault(); setError(null); try { await createPickingWaveApi({ warehouse_id: Number(wForm.warehouse_id), wave_type: wForm.wave_type, items: [{ product_id: Number(wForm.product_id), target_qty: Number(wForm.target_qty) }] }); setNotice(translateText('Wave created.')); await loadData(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to create wave.')); } }} className="grid grid-cols-2 md:grid-cols-5 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <input required type="number" min={1} placeholder={translateText('Warehouse ID')} value={wForm.warehouse_id} onChange={(e) => setWForm({ ...wForm, warehouse_id: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
              <select value={wForm.wave_type} onChange={(e) => setWForm({ ...wForm, wave_type: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"><option value="pick">{translateText('Pick')}</option><option value="put_away">{translateText('Put-Away')}</option></select>
              <input required type="number" min={1} placeholder={translateText('Product ID')} value={wForm.product_id} onChange={(e) => setWForm({ ...wForm, product_id: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
              <input required type="number" min={0.01} step="0.01" placeholder={translateText('Qty')} value={wForm.target_qty} onChange={(e) => setWForm({ ...wForm, target_qty: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
              <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer">{translateText('Create Wave')}</button>
            </form>
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"><tr><th className="px-3 py-2 text-left">{translateText('Wave')}</th><th className="px-3 py-2 text-left">{translateText('Type')}</th><th className="px-3 py-2 text-left">{translateText('Status')}</th><th className="px-3 py-2 text-right">{translateText('Actions')}</th></tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {waves.map((w) => (
                  <tr key={w.id}><td className="px-3 py-2 font-mono font-bold text-slate-900 dark:text-slate-100">{w.wave_number}</td><td className="px-3 py-2 uppercase">{w.wave_type ? translateText(w.wave_type === 'put_away' ? 'Put-Away' : w.wave_type === 'pick' ? 'Pick' : String(w.wave_type).replace(/_/g, ' ')) : '—'}</td><td className="px-3 py-2 capitalize">{w.status ? translateText(String(w.status).replace(/_/g, ' ')) : '—'}</td><td className="px-3 py-2 text-right">{w.status !== 'completed' && w.status !== 'cancelled' && <button type="button" onClick={async () => { setError(null); try { await updatePutAwayApi(w.id, 'completed'); await loadData(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to complete wave.')); } }} className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold cursor-pointer">{translateText('Complete')}</button>}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && tab === 'qc' && (
          <div className="space-y-3">
            <form onSubmit={async (e) => { e.preventDefault(); setError(null); try { await createQcInspectionApi({ product_id: Number(qForm.product_id), quantity: Number(qForm.quantity), sample_size: Number(qForm.sample_size) }); setNotice(translateText('QC inspection created.')); await loadData(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to create QC inspection.')); } }} className="grid grid-cols-2 md:grid-cols-4 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <input required type="number" min={1} placeholder={translateText('Product ID')} value={qForm.product_id} onChange={(e) => setQForm({ ...qForm, product_id: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
              <input required type="number" min={0.01} step="0.01" placeholder={translateText('Qty')} value={qForm.quantity} onChange={(e) => setQForm({ ...qForm, quantity: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
              <input required type="number" min={1} placeholder={translateText('Sample Size')} value={qForm.sample_size} onChange={(e) => setQForm({ ...qForm, sample_size: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
              <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer">{translateText('Hold for QC')}</button>
            </form>
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"><tr><th className="px-3 py-2 text-left">{translateText('Product ID')}</th><th className="px-3 py-2 text-right">{translateText('Qty')}</th><th className="px-3 py-2 text-left">{translateText('Status')}</th><th className="px-3 py-2 text-right">{translateText('Actions')}</th></tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {qcs.map((q) => (
                  <tr key={q.id}><td className="px-3 py-2 font-mono font-bold text-slate-900 dark:text-slate-100">#{q.product_id}</td><td className="px-3 py-2 text-right font-mono">{q.quantity}</td><td className="px-3 py-2 capitalize">{q.status ? translateText(String(q.status).replace(/_/g, ' ')) : '—'}</td><td className="px-3 py-2 text-right space-x-1">{q.status === 'pending_qc' && (<><button type="button" onClick={async () => { setError(null); try { await decideQcInspectionApi(q.id, { status: 'passed' }); await loadData(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to update QC inspection.')); } }} className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold inline-flex items-center gap-1 cursor-pointer"><Check className="w-3 h-3" />{translateText('Release')}</button><button type="button" onClick={async () => { setError(null); try { await decideQcInspectionApi(q.id, { status: 'quarantined' }); await loadData(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to update QC inspection.')); } }} className="px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 font-bold inline-flex items-center gap-1 cursor-pointer"><X className="w-3 h-3" />{translateText('Quarantine')}</button></>)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && tab === 'bom' && (
          <div className="space-y-3">
            <form onSubmit={async (e) => { e.preventDefault(); setError(null); try { await createInventoryBomApi({ product_id: Number(bForm.product_id), name: bForm.name, items: [{ component_product_id: Number(bForm.component_product_id), quantity_required: Number(bForm.quantity_required) }] }); setNotice(translateText('BOM recipe saved.')); await loadData(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to save BOM.')); } }} className="grid grid-cols-2 md:grid-cols-5 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <input required type="number" min={1} placeholder={translateText('Kit Product ID')} value={bForm.product_id} onChange={(e) => setBForm({ ...bForm, product_id: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
              <input required placeholder={translateText('Kit Name')} value={bForm.name} onChange={(e) => setBForm({ ...bForm, name: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
              <input required type="number" min={1} placeholder={translateText('Component ID')} value={bForm.component_product_id} onChange={(e) => setBForm({ ...bForm, component_product_id: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
              <input required type="number" min={0.01} step="0.01" placeholder={translateText('Qty Needed')} value={bForm.quantity_required} onChange={(e) => setBForm({ ...bForm, quantity_required: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
              <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer">{translateText('Save BOM')}</button>
            </form>

            {assembleTarget && (
              <form onSubmit={handleAssembleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-2 p-3 rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/60 items-center">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                  {translateText('Assemble')}: {assembleTarget.name}
                </span>
                <input required type="number" min={1} placeholder={translateText('Outlet ID')} value={assembleForm.outlet_id} onChange={(e) => setAssembleForm({ ...assembleForm, outlet_id: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
                <input required type="number" min={0.01} step="0.01" placeholder={translateText('Quantity')} value={assembleForm.quantity} onChange={(e) => setAssembleForm({ ...assembleForm, quantity: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
                <div className="flex items-center gap-1.5 justify-end">
                  <button type="button" onClick={() => setAssembleTarget(null)} className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer">{translateText('Cancel')}</button>
                  <button type="submit" disabled={assembling} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer disabled:opacity-50">{translateText('Confirm')}</button>
                </div>
              </form>
            )}

            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"><tr><th className="px-3 py-2 text-left">{translateText('Kit Name')}</th><th className="px-3 py-2 text-left">{translateText('Product ID')}</th><th className="px-3 py-2 text-right">{translateText('Actions')}</th></tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {boms.map((b) => (
                  <tr key={b.id}><td className="px-3 py-2 font-semibold text-slate-900 dark:text-slate-100">{b.name}</td><td className="px-3 py-2 font-mono">#{b.product_id}</td><td className="px-3 py-2 text-right"><button type="button" onClick={() => { setAssembleTarget({ id: b.id, name: b.name }); setAssembleForm({ outlet_id: '1', quantity: '1' }); }} className="px-2.5 py-1 rounded-lg bg-brand hover:bg-brand-hover text-white font-bold cursor-pointer">{translateText('Assemble')}</button></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'scanner' && (
          <div className="space-y-3 max-w-xl">
            <form onSubmit={handleQueueScan} className="flex gap-2">
              <input placeholder={translateText('Scan or enter barcode...')} value={scanCode} onChange={(e) => setScanCode(e.target.value)} className="flex-1 px-3 py-1.5 text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100" />
              <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 dark:bg-slate-700 text-white cursor-pointer">{translateText('Queue Scan')}</button>
              <button type="button" disabled={syncing || offlineQueue.length === 0} onClick={handleSyncOffline} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white disabled:opacity-40 cursor-pointer">{syncing ? translateText('Syncing...') : translateText('Sync')} ({offlineQueue.length})</button>
            </form>
            <ul className="text-xs font-mono space-y-1">
              {offlineQueue.map((q) => <li key={q.idempotency_key} className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">{q.payload.barcode}</li>)}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
