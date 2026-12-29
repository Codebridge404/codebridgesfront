/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Truck, RotateCcw, Handshake, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
import {
  getInventoryAsnsApi,
  createInventoryAsnApi,
  getInventoryRtvsApi,
  createInventoryRtvApi,
  getConsignmentSettlementsApi,
  createConsignmentSettlementApi,
} from '@/lib/api/inventorySuite';

export function InventorySupplierSuitePanel() {
  const { translateText } = useTranslation();
  const [tab, setTab] = useState<'asn' | 'rtv' | 'vmi'>('asn');
  const [asns, setAsns] = useState<Array<{ id: number; asn_number: string; purchase_order_id: number; carrier?: string; tracking_number?: string; status: string }>>([]);
  const [rtvs, setRtvs] = useState<Array<{ id: number; rtv_number: string; supplier_name: string; reason: string; total_amount: number; status: string }>>([]);
  const [vmis, setVmis] = useState<Array<{ id: number; supplier_name: string; period: string; units_sold: number; payout_amount: number; status: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [asnF, setAsnF] = useState({ purchase_order_id: '', carrier: '', tracking_number: '', expected_arrival: '' });
  const [rtvF, setRtvF] = useState({ supplier_name: '', reason: '', total_amount: '' });
  const [vmiF, setVmiF] = useState({ supplier_name: '', period: new Date().toISOString().slice(0, 7), units_sold: '', payout_amount: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [a, r, v] = await Promise.all([getInventoryAsnsApi(), getInventoryRtvsApi(), getConsignmentSettlementsApi()]);
      setAsns(Array.isArray(a?.data) ? a.data : []);
      setRtvs(Array.isArray(r?.data) ? r.data : []);
      setVmis(Array.isArray(v?.data) ? v.data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load supplier records.'));
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-4 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <button type="button" onClick={() => setTab('asn')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${tab === 'asn' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}><Truck className="w-3.5 h-3.5" />{translateText('Advance Shipping Notices (ASN)')}</button>
        <button type="button" onClick={() => setTab('rtv')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${tab === 'rtv' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}><RotateCcw className="w-3.5 h-3.5" />{translateText('Return to Vendor (RTV)')}</button>
        <button type="button" onClick={() => setTab('vmi')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${tab === 'vmi' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}><Handshake className="w-3.5 h-3.5" />{translateText('Consignment Settlements')}</button>
      </div>
      {error && <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">{error}</div>}
      {notice && <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">{notice}</div>}
      {loading && <div className="py-4 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400 dark:text-slate-500" /></div>}

      {!loading && tab === 'asn' && (
        <div className="space-y-3">
          <form onSubmit={async (e) => { e.preventDefault(); setError(null); try { await createInventoryAsnApi({ purchase_order_id: Number(asnF.purchase_order_id), carrier: asnF.carrier || undefined, tracking_number: asnF.tracking_number || undefined, expected_arrival: asnF.expected_arrival || undefined }); setNotice(translateText('ASN recorded.')); await loadData(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to create ASN.')); } }} className="grid grid-cols-2 md:grid-cols-5 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <input required type="number" min={1} placeholder={translateText('PO ID')} value={asnF.purchase_order_id} onChange={(e) => setAsnF({ ...asnF, purchase_order_id: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input placeholder={translateText('Carrier')} value={asnF.carrier} onChange={(e) => setAsnF({ ...asnF, carrier: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input placeholder={translateText('Tracking #')} value={asnF.tracking_number} onChange={(e) => setAsnF({ ...asnF, tracking_number: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input type="date" value={asnF.expected_arrival} onChange={(e) => setAsnF({ ...asnF, expected_arrival: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer">{translateText('Add ASN')}</button>
          </form>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"><tr><th className="px-3 py-2 text-left">{translateText('ASN')}</th><th className="px-3 py-2 text-left">{translateText('PO')}</th><th className="px-3 py-2 text-left">{translateText('Tracking #')}</th><th className="px-3 py-2 text-left">{translateText('Status')}</th></tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">{asns.map((a) => <tr key={a.id}><td className="px-3 py-1.5 font-mono font-bold">{a.asn_number}</td><td className="px-3 py-1.5 font-mono">#{a.purchase_order_id}</td><td className="px-3 py-1.5">{a.tracking_number || '-'}</td><td className="px-3 py-1.5 capitalize">{a.status ? translateText(String(a.status).replace(/_/g, ' ')) : '—'}</td></tr>)}</tbody>
          </table>
        </div>
      )}

      {!loading && tab === 'rtv' && (
        <div className="space-y-3">
          <form onSubmit={async (e) => { e.preventDefault(); setError(null); try { await createInventoryRtvApi({ supplier_name: rtvF.supplier_name, reason: rtvF.reason, total_amount: Number(rtvF.total_amount) }); setNotice(translateText('RTV created.')); await loadData(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to create RTV.')); } }} className="grid grid-cols-1 md:grid-cols-4 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <input required placeholder={translateText('Supplier Name')} value={rtvF.supplier_name} onChange={(e) => setRtvF({ ...rtvF, supplier_name: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input required placeholder={translateText('Reason')} value={rtvF.reason} onChange={(e) => setRtvF({ ...rtvF, reason: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input required type="number" min={0} step="0.01" placeholder={translateText('Amount')} value={rtvF.total_amount} onChange={(e) => setRtvF({ ...rtvF, total_amount: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer">{translateText('Issue RTV')}</button>
          </form>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"><tr><th className="px-3 py-2 text-left">{translateText('RTV')}</th><th className="px-3 py-2 text-left">{translateText('Supplier')}</th><th className="px-3 py-2 text-right">{translateText('Amount')}</th><th className="px-3 py-2 text-left">{translateText('Status')}</th></tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">{rtvs.map((r) => <tr key={r.id}><td className="px-3 py-1.5 font-mono font-bold">{r.rtv_number}</td><td className="px-3 py-1.5">{r.supplier_name}</td><td className="px-3 py-1.5 text-right font-mono">${Number(r.total_amount).toFixed(2)}</td><td className="px-3 py-1.5 capitalize">{r.status ? translateText(String(r.status).replace(/_/g, ' ')) : '—'}</td></tr>)}</tbody>
          </table>
        </div>
      )}

      {!loading && tab === 'vmi' && (
        <div className="space-y-3">
          <form onSubmit={async (e) => { e.preventDefault(); setError(null); try { await createConsignmentSettlementApi({ supplier_name: vmiF.supplier_name, period: vmiF.period, units_sold: Number(vmiF.units_sold), payout_amount: Number(vmiF.payout_amount) }); setNotice(translateText('Settlement recorded.')); await loadData(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to create settlement.')); } }} className="grid grid-cols-2 md:grid-cols-5 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <input required placeholder={translateText('Supplier Name')} value={vmiF.supplier_name} onChange={(e) => setVmiF({ ...vmiF, supplier_name: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input required type="month" value={vmiF.period} onChange={(e) => setVmiF({ ...vmiF, period: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input required type="number" min={0} step="0.01" placeholder={translateText('Units Sold')} value={vmiF.units_sold} onChange={(e) => setVmiF({ ...vmiF, units_sold: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input required type="number" min={0} step="0.01" placeholder={translateText('Payout')} value={vmiF.payout_amount} onChange={(e) => setVmiF({ ...vmiF, payout_amount: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer">{translateText('Record Payout')}</button>
          </form>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"><tr><th className="px-3 py-2 text-left">{translateText('Supplier')}</th><th className="px-3 py-2 text-left">{translateText('Period')}</th><th className="px-3 py-2 text-right">{translateText('Units Sold')}</th><th className="px-3 py-2 text-right">{translateText('Payout')}</th></tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">{vmis.map((v) => <tr key={v.id}><td className="px-3 py-1.5">{v.supplier_name}</td><td className="px-3 py-1.5 font-mono">{v.period}</td><td className="px-3 py-1.5 text-right font-mono">{v.units_sold}</td><td className="px-3 py-1.5 text-right font-mono font-bold">${Number(v.payout_amount).toFixed(2)}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
