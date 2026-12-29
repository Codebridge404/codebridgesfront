/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { CheckSquare, Ship, Coins, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
import {
  getThreeWayMatchesApi,
  createThreeWayMatchApi,
  getLandedCostsApi,
  createLandedCostApi,
  getPoFxQuoteApi,
} from '@/lib/api/inventorySuite';

export function InventoryProcurementSuitePanel() {
  const { translateText } = useTranslation();
  const [tab, setTab] = useState<'match' | 'landed' | 'fx'>('match');
  const [matches, setMatches] = useState<Array<{ id: number; purchase_order_id: number; po_qty: number; grn_qty: number; po_amount: number; invoice_amount: number; variance_amount: number; status: string }>>([]);
  const [landed, setLanded] = useState<Array<{ id: number; purchase_order_id: number; freight_amount: number; customs_amount: number; shipping_amount: number; total_landed_cost: number; allocation_method: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [mForm, setMForm] = useState({ purchase_order_id: '', po_qty: '', grn_qty: '', po_amount: '', invoice_amount: '' });
  const [lForm, setLForm] = useState({ purchase_order_id: '', freight_amount: '0', customs_amount: '0', shipping_amount: '0', allocation_method: 'value' });
  const [fx, setFx] = useState({ amount: '100', currency: 'USD' as 'USD' | 'KHR', result: null as null | { rate_khr: number; amount_usd: number; amount_khr: number } });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [mRes, lRes] = await Promise.all([getThreeWayMatchesApi(), getLandedCostsApi()]);
      setMatches(Array.isArray(mRes?.data) ? mRes.data : []);
      setLanded(Array.isArray(lRes?.data) ? lRes.data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load procurement tools.'));
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createThreeWayMatchApi({
        purchase_order_id: Number(mForm.purchase_order_id),
        po_qty: Number(mForm.po_qty),
        grn_qty: Number(mForm.grn_qty),
        po_amount: Number(mForm.po_amount),
        invoice_amount: Number(mForm.invoice_amount),
      });
      setNotice(translateText('3-way match recorded.'));
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to run 3-way match.'));
    }
  };

  const handleLanded = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createLandedCostApi({
        purchase_order_id: Number(lForm.purchase_order_id),
        freight_amount: Number(lForm.freight_amount || 0),
        customs_amount: Number(lForm.customs_amount || 0),
        shipping_amount: Number(lForm.shipping_amount || 0),
        allocation_method: lForm.allocation_method,
      });
      setNotice(translateText('Landed cost allocated.'));
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to allocate landed cost.'));
    }
  };

  const handleFxQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await getPoFxQuoteApi(Number(fx.amount || 0), fx.currency);
      setFx((prev) => ({ ...prev, result: res?.data ?? null }));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to fetch FX quote.'));
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-4 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <button type="button" onClick={() => setTab('match')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${tab === 'match' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}><CheckSquare className="w-3.5 h-3.5" />{translateText('3-Way Invoice Match')}</button>
        <button type="button" onClick={() => setTab('landed')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${tab === 'landed' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}><Ship className="w-3.5 h-3.5" />{translateText('Landed Cost Calculator')}</button>
        <button type="button" onClick={() => setTab('fx')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${tab === 'fx' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}><Coins className="w-3.5 h-3.5" />{translateText('Dual-Currency PO FX')}</button>
      </div>

      {error && <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">{error}</div>}
      {notice && <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">{notice}</div>}

      {tab === 'match' && (
        <>
          <form onSubmit={handleMatch} className="grid grid-cols-2 md:grid-cols-6 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <input required type="number" min={1} placeholder={translateText('PO ID')} value={mForm.purchase_order_id} onChange={(e) => setMForm({ ...mForm, purchase_order_id: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input required type="number" min={0.01} step="0.01" placeholder={translateText('PO Qty')} value={mForm.po_qty} onChange={(e) => setMForm({ ...mForm, po_qty: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input required type="number" min={0} step="0.01" placeholder={translateText('GRN Qty')} value={mForm.grn_qty} onChange={(e) => setMForm({ ...mForm, grn_qty: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input required type="number" min={0} step="0.01" placeholder={translateText('PO Amount')} value={mForm.po_amount} onChange={(e) => setMForm({ ...mForm, po_amount: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input required type="number" min={0} step="0.01" placeholder={translateText('Invoice Amount')} value={mForm.invoice_amount} onChange={(e) => setMForm({ ...mForm, invoice_amount: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer">{translateText('Verify Match')}</button>
          </form>
          {loading ? <div className="py-6 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400 dark:text-slate-500" /></div> : (
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"><tr><th className="px-3 py-2 text-left">{translateText('PO')}</th><th className="px-3 py-2 text-right">{translateText('PO Qty')}</th><th className="px-3 py-2 text-right">{translateText('GRN Qty')}</th><th className="px-3 py-2 text-right">{translateText('Variance')}</th><th className="px-3 py-2 text-left">{translateText('Status')}</th></tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {matches.map((m) => (
                  <tr key={m.id}><td className="px-3 py-2 font-mono font-bold">#{m.purchase_order_id}</td><td className="px-3 py-2 text-right font-mono">{m.po_qty}</td><td className="px-3 py-2 text-right font-mono">{m.grn_qty}</td><td className="px-3 py-2 text-right font-mono">${Number(m.variance_amount).toFixed(2)}</td><td className="px-3 py-2"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${m.status === 'matched' ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300' : m.status === 'rejected' ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300' : 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'}`}>{translateText(m.status === 'matched' ? 'Matched' : m.status === 'rejected' ? 'Rejected' : 'Variance')}</span></td></tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}

      {tab === 'landed' && (
        <>
          <form onSubmit={handleLanded} className="grid grid-cols-2 md:grid-cols-6 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <input required type="number" min={1} placeholder={translateText('PO ID')} value={lForm.purchase_order_id} onChange={(e) => setLForm({ ...lForm, purchase_order_id: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input type="number" min={0} step="0.01" placeholder={translateText('Freight')} value={lForm.freight_amount} onChange={(e) => setLForm({ ...lForm, freight_amount: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input type="number" min={0} step="0.01" placeholder={translateText('Customs')} value={lForm.customs_amount} onChange={(e) => setLForm({ ...lForm, customs_amount: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <input type="number" min={0} step="0.01" placeholder={translateText('Shipping')} value={lForm.shipping_amount} onChange={(e) => setLForm({ ...lForm, shipping_amount: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100" />
            <select value={lForm.allocation_method} onChange={(e) => setLForm({ ...lForm, allocation_method: e.target.value })} className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"><option value="value">{translateText('By Value')}</option><option value="quantity">{translateText('By Quantity')}</option></select>
            <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer">{translateText('Allocate')}</button>
          </form>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"><tr><th className="px-3 py-2 text-left">{translateText('PO')}</th><th className="px-3 py-2 text-right">{translateText('Freight')}</th><th className="px-3 py-2 text-right">{translateText('Customs')}</th><th className="px-3 py-2 text-right">{translateText('Total Landed')}</th><th className="px-3 py-2 text-left">{translateText('Method')}</th></tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {landed.map((l) => (
                <tr key={l.id}><td className="px-3 py-2 font-mono font-bold">#{l.purchase_order_id}</td><td className="px-3 py-2 text-right font-mono">${Number(l.freight_amount).toFixed(2)}</td><td className="px-3 py-2 text-right font-mono">${Number(l.customs_amount).toFixed(2)}</td><td className="px-3 py-2 text-right font-mono font-bold">${Number(l.total_landed_cost).toFixed(2)}</td><td className="px-3 py-2 capitalize">{translateText(l.allocation_method === 'quantity' ? 'By Quantity' : l.allocation_method === 'value' ? 'By Value' : String(l.allocation_method).replace(/_/g, ' '))}</td></tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {tab === 'fx' && (
        <div className="space-y-3 max-w-xl">
          <form onSubmit={handleFxQuote} className="flex gap-2">
            <input type="number" min={0} step="0.01" value={fx.amount} onChange={(e) => setFx({ ...fx, amount: e.target.value })} className="flex-1 px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono" />
            <select value={fx.currency} onChange={(e) => setFx({ ...fx, currency: e.target.value as 'USD' | 'KHR' })} className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"><option value="USD">USD</option><option value="KHR">KHR</option></select>
            <button type="submit" className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer">{translateText('Convert')}</button>
          </form>
          {fx.result && (
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs font-mono space-y-1">
              <p>{translateText('NBC Rate')}: 1 USD = {fx.result.rate_khr.toLocaleString()} KHR</p>
              <p className="font-bold">USD: ${fx.result.amount_usd.toFixed(2)} | KHR: {fx.result.amount_khr.toLocaleString()} ៛</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
