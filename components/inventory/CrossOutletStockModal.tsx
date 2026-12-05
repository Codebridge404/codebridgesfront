/**
 * Author: Antigravity Team
 * Date: 2026-12-05
 * Task: Nearby / Cross-Outlet Inventory Stock Lookup Modal
 */

'use client';

import React, { useState } from 'react';
import { X, Search, Store, Loader2 } from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';
import { getCrossOutletStockApi } from '@/lib/api';

interface CrossOutletStockModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CrossOutletStockModal({ isOpen, onClose }: CrossOutletStockModalProps) {
  const { translateText } = useTranslation();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any | null>(null);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    try {
      setLoading(true);
      setError(null);
      const res = await getCrossOutletStockApi({ search: query.trim() });
      setResult(res?.data ?? null);
    } catch (err: any) {
      setResult(null);
      setError(err?.message || translateText('Product not found.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs font-sans">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Store className="w-5 h-5 text-brand" />
              <h3 className="text-base font-black text-slate-900">
                {translateText('Check Stock Across Nearby Outlets')}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSearch} className="flex gap-2 text-xs">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={translateText('Search product name, SKU, or barcode...')}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{translateText('Search')}</span>
            </button>
          </form>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {error}
            </div>
          )}

          {result && (
            <div className="space-y-3">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-black text-slate-900">{result.product?.name}</div>
                  <div className="text-[11px] text-slate-500 font-semibold">
                    SKU: {result.product?.sku || '—'} • Barcode: {result.product?.barcode || '—'}
                  </div>
                </div>
                <div className="flex gap-3 font-bold">
                  <span className="text-slate-600">
                    {translateText('Total On Hand')}: <strong className="text-slate-900">{result.company_totals?.on_hand ?? 0}</strong>
                  </span>
                  <span className="text-emerald-700">
                    {translateText('Available')}: <strong>{result.company_totals?.available ?? 0}</strong>
                  </span>
                </div>
              </div>

              <div className="max-h-64 overflow-y-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-black text-slate-500">
                      <th className="px-3 py-2.5">{translateText('Outlet')}</th>
                      <th className="px-3 py-2.5 text-right">{translateText('On Hand')}</th>
                      <th className="px-3 py-2.5 text-right">{translateText('Reserved')}</th>
                      <th className="px-3 py-2.5 text-right">{translateText('Available')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(result.branches || []).map((b: any) => (
                      <tr key={b.outlet_id} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-slate-900">{b.outlet_name}</div>
                          <div className="text-[10px] text-slate-500">{b.outlet_code || b.address || ''}</div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-slate-700">{b.on_hand}</td>
                        <td className="px-3 py-2.5 text-right font-semibold text-amber-600">{b.reserved}</td>
                        <td className="px-3 py-2.5 text-right font-black text-emerald-700">{b.available}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </Portal>
  );
}
