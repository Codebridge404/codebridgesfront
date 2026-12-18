/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Financial-Phase-4 - Bilingual SaaS & Meeting Cost Allocations (#16, #17)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Layers, Plus, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
import {
  getFinanceCostAllocationsApi,
  createFinanceCostAllocationApi,
  type FinanceCostAllocation,
} from '@/lib/api/finance';

export function FinanceCostAllocationsView() {
  const { translateText } = useTranslation();
  const [rows, setRows] = useState<FinanceCostAllocation[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [form, setForm] = useState({
    source_module: 'subscription',
    department_name: 'Operations',
    description: '',
    amount: '',
    incurred_date: new Date().toISOString().slice(0, 10),
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getFinanceCostAllocationsApi(filter || undefined);
      setRows(Array.isArray(res?.data) ? res.data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load cost allocations.'));
    } finally {
      setLoading(false);
    }
  }, [filter, translateText]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createFinanceCostAllocationApi({ ...form, amount: Number(form.amount) });
      setForm({ ...form, description: '', amount: '' });
      setNotice(translateText('Cost allocation posted to GL.'));
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to post cost allocation.'));
    }
  };

  return (
    <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <Layers className="w-4 h-4 text-brand" />
          {translateText('SaaS & Meeting Cost Allocations')}
        </h3>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="px-2.5 py-1 text-xs border rounded-xl bg-white">
          <option value="">{translateText('All Sources')}</option>
          <option value="subscription">{translateText('SaaS Subscriptions')}</option>
          <option value="meetings">{translateText('Meetings & Facilities')}</option>
          <option value="other">{translateText('Other')}</option>
        </select>
      </div>

      {error && <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}
      {notice && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">{notice}</div>}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-6 gap-2 p-3 rounded-2xl bg-slate-50 border">
        <select value={form.source_module} onChange={(e) => setForm({ ...form, source_module: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white">
          <option value="subscription">{translateText('SaaS Subscriptions')}</option>
          <option value="meetings">{translateText('Meetings & Facilities')}</option>
          <option value="other">{translateText('Other')}</option>
        </select>
        <input required placeholder={translateText('Department')} value={form.department_name} onChange={(e) => setForm({ ...form, department_name: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white" />
        <input required placeholder={translateText('Description')} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white" />
        <input required type="number" step="0.01" min={0.01} placeholder={translateText('Amount')} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white" />
        <input required type="date" value={form.incurred_date} onChange={(e) => setForm({ ...form, incurred_date: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white" />
        <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white flex items-center justify-center gap-1"><Plus className="w-3.5 h-3.5" />{translateText('Allocate')}</button>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="px-3 py-2 text-left">{translateText('Date')}</th>
              <th className="px-3 py-2 text-left">{translateText('Source')}</th>
              <th className="px-3 py-2 text-left">{translateText('Department')}</th>
              <th className="px-3 py-2 text-left">{translateText('Description')}</th>
              <th className="px-3 py-2 text-right">{translateText('Amount')}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={5} className="py-8 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" /></td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={5} className="py-8 text-center text-slate-400">{translateText('No cost allocations recorded yet.')}</td></tr>
            ) : rows.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-2 text-slate-600">{r.incurred_date}</td>
                <td className="px-3 py-2 capitalize font-semibold">{translateText(r.source_module)}</td>
                <td className="px-3 py-2">{r.department_name}</td>
                <td className="px-3 py-2">{r.description}</td>
                <td className="px-3 py-2 text-right font-mono font-bold">${Number(r.amount).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
