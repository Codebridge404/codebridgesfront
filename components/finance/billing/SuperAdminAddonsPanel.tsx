'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Plus, Power, RefreshCw } from 'lucide-react';
import {
  createSuperAdminAddonApi,
  getSuperAdminAddonsApi,
  SubscriptionAddonRecord,
  toggleSuperAdminAddonStatusApi,
} from '@/lib/api/billing';
import { useTranslation } from '@/components/common';

interface SuperAdminAddonsPanelProps {
  onToast?: (message: string, type?: 'success' | 'error') => void;
}

export function SuperAdminAddonsPanel({ onToast }: SuperAdminAddonsPanelProps) {
  const { translateText } = useTranslation();
  const onToastRef = useRef(onToast);
  useEffect(() => {
    onToastRef.current = onToast;
  }, [onToast]);
  const [addons, setAddons] = useState<SubscriptionAddonRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: '',
    code: '',
    resource_type: 'outlet' as 'outlet' | 'staff' | 'register',
    units_per_quantity: '1',
    monthly_price: '5',
    annual_price: '50',
  });

  const loadAddons = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getSuperAdminAddonsApi();
      setAddons(Array.isArray(res?.data) ? res.data : []);
    } catch (err: any) {
      onToastRef.current?.(err?.message || translateText('Failed to load add-ons.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    loadAddons();
  }, [loadAddons]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await createSuperAdminAddonApi({
        name: form.name.trim(),
        code: form.code.trim(),
        resource_type: form.resource_type,
        units_per_quantity: Number(form.units_per_quantity) || 1,
        monthly_price: Number(form.monthly_price) || 0,
        annual_price: Number(form.annual_price) || 0,
        currency: 'USD',
      });
      onToast?.(res?.message || translateText('Add-on created.'), 'success');
      setForm({
        name: '',
        code: '',
        resource_type: 'outlet',
        units_per_quantity: '1',
        monthly_price: '5',
        annual_price: '50',
      });
      await loadAddons();
    } catch (err: any) {
      onToast?.(err?.message || translateText('Failed to create add-on.'), 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleToggle = async (addon: SubscriptionAddonRecord) => {
    try {
      await toggleSuperAdminAddonStatusApi(addon.uuid, !addon.is_active);
      onToast?.(translateText('Add-on status updated.'), 'success');
      await loadAddons();
    } catch (err: any) {
      onToast?.(err?.message || translateText('Failed to update status.'), 'error');
    }
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleCreate}
        className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-end"
      >
        <div className="sm:col-span-2">
          <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
            {translateText('Add-on Name')}
          </label>
          <input
            type="text"
            required
            placeholder="Extra Store Outlet"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
          />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
            {translateText('Code')}
          </label>
          <input
            type="text"
            required
            placeholder="addon_outlet_pack"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono"
          />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
            {translateText('Resource')}
          </label>
          <select
            value={form.resource_type}
            onChange={(e) =>
              setForm({ ...form, resource_type: e.target.value as 'outlet' | 'staff' | 'register' })
            }
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
          >
            <option value="outlet">Store Outlet</option>
            <option value="staff">Staff Member</option>
            <option value="register">POS Register</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">$/Mo</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.monthly_price}
              onChange={(e) => setForm({ ...form, monthly_price: e.target.value })}
              className="w-full px-2 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">$/Yr</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.annual_price}
              onChange={(e) => setForm({ ...form, annual_price: e.target.value })}
              className="w-full px-2 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={creating}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
        >
          {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{translateText('Add')}</span>
        </button>
      </form>

      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-black text-slate-900 dark:text-slate-50">
            {translateText('Subscription Add-on Pricing Catalog')}
          </h3>
          <button
            type="button"
            onClick={loadAddons}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-800 text-[10px] font-extrabold uppercase text-slate-500">
            <tr>
              <th className="p-3.5">{translateText('Add-on')}</th>
              <th className="p-3.5">{translateText('Resource')}</th>
              <th className="p-3.5">{translateText('Monthly')}</th>
              <th className="p-3.5">{translateText('Annual')}</th>
              <th className="p-3.5">{translateText('Status')}</th>
              <th className="p-3.5 text-right">{translateText('Action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {addons.map((a) => (
              <tr key={a.uuid}>
                <td className="p-3.5 font-bold">
                  {a.name} <span className="font-mono text-[10px] text-slate-400">({a.code})</span>
                </td>
                <td className="p-3.5 uppercase font-bold text-[10px]">
                  +{a.units_per_quantity} {a.resource_type}
                </td>
                <td className="p-3.5 font-black">${Number(a.monthly_price).toFixed(2)}</td>
                <td className="p-3.5 font-black">${Number(a.annual_price).toFixed(2)}</td>
                <td className="p-3.5">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                      a.is_active
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {a.is_active ? translateText('Active') : translateText('Disabled')}
                  </span>
                </td>
                <td className="p-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => handleToggle(a)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    title={translateText('Toggle Active')}
                  >
                    <Power className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
