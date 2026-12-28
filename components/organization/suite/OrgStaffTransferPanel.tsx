/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ArrowRightLeft, Loader2 } from 'lucide-react';
import { useToast, useTranslation } from '@/components/common';
import { getUsersApi, getOutletsApi } from '@/lib/api';
import { getStaffTransfersApi, transferStaffToOutletApi } from '@/lib/api/organizationSuite';

export function OrgStaffTransferPanel() {
  const toast = useToast();
  const { translateText } = useTranslation();
  const [staff, setStaff] = useState<Array<{ id: number; name: string; role?: string }>>([]);
  const [outlets, setOutlets] = useState<Array<{ id: number; name: string }>>([]);
  const [history, setHistory] = useState<
    Array<{ id: number; user_id: number; from_outlet_id?: number; to_outlet_id: number; effective_date: string }>
  >([]);
  const [form, setForm] = useState({
    user_id: '',
    to_outlet_id: '',
    effective_date: new Date().toISOString().slice(0, 10),
    retain_role: true,
    notes: '',
  });
  const [newRole, setNewRole] = useState('employee');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [uRes, oRes, hRes] = await Promise.allSettled([
        getUsersApi('all', undefined, 'staff'),
        getOutletsApi(),
        getStaffTransfersApi(),
      ]);
      if (uRes.status === 'fulfilled')
        setStaff(Array.isArray(uRes.value?.data ?? uRes.value) ? (uRes.value?.data ?? uRes.value) : []);
      if (oRes.status === 'fulfilled')
        setOutlets(Array.isArray(oRes.value?.data ?? oRes.value) ? (oRes.value?.data ?? oRes.value) : []);
      if (hRes.status === 'fulfilled') setHistory(Array.isArray(hRes.value?.data) ? hRes.value.data : []);
      if (uRes.status === 'rejected' || oRes.status === 'rejected' || hRes.status === 'rejected') {
        setError(translateText('Failed to load some staff transfer data.'));
      }
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      await transferStaffToOutletApi(Number(form.to_outlet_id), {
        user_id: Number(form.user_id),
        effective_date: form.effective_date,
        retain_role: form.retain_role,
        new_role: !form.retain_role && newRole ? newRole : undefined,
        notes: form.notes || undefined,
      });
      const msg = translateText('Staff member transferred successfully.');
      setNotice(msg);
      toast.success(msg);
      setForm({ ...form, notes: '' });
      await load();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Transfer failed.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const controlClass =
    'px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/20 dark:focus:ring-brand/30 focus:border-brand transition-colors';

  return (
    <div className="bg-white dark:bg-[#111827] p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-brand dark:text-blue-400 flex items-center justify-center shrink-0">
          <ArrowRightLeft className="w-4 h-4" />
        </div>
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
          {translateText('Cross-Branch Staff Transfer')}
        </h3>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
          {notice}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 md:grid-cols-5 gap-2.5 p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800"
      >
        <select
          required
          value={form.user_id}
          onChange={(e) => setForm({ ...form, user_id: e.target.value })}
          className={controlClass}
        >
          <option value="" className="bg-white dark:bg-slate-900">
            {translateText('Select Staff')}
          </option>
          {staff.map((u) => (
            <option key={u.id} value={u.id} className="bg-white dark:bg-slate-900">
              {u.name} ({translateText(u.role || 'Staff')})
            </option>
          ))}
        </select>

        <select
          required
          value={form.to_outlet_id}
          onChange={(e) => setForm({ ...form, to_outlet_id: e.target.value })}
          className={controlClass}
        >
          <option value="" className="bg-white dark:bg-slate-900">
            {translateText('Target Branch')}
          </option>
          {outlets.map((o) => (
            <option key={o.id} value={o.id} className="bg-white dark:bg-slate-900">
              {o.name}
            </option>
          ))}
        </select>

        <input
          required
          type="date"
          value={form.effective_date}
          onChange={(e) => setForm({ ...form, effective_date: e.target.value })}
          className={controlClass}
        />

        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 px-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={form.retain_role}
            onChange={(e) => setForm({ ...form, retain_role: e.target.checked })}
            className="rounded accent-brand w-3.5 h-3.5 cursor-pointer"
          />
          {translateText('Retain Role')}
        </label>

        {!form.retain_role && (
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            className={controlClass}
          >
            <option value="employee" className="bg-white dark:bg-slate-900">
              {translateText('Employee')}
            </option>
            <option value="cashier" className="bg-white dark:bg-slate-900">
              {translateText('Cashier')}
            </option>
            <option value="inventory_clerk" className="bg-white dark:bg-slate-900">
              {translateText('Inventory Clerk')}
            </option>
            <option value="accountant" className="bg-white dark:bg-slate-900">
              {translateText('Accountant')}
            </option>
            <option value="supervisor" className="bg-white dark:bg-slate-900">
              {translateText('Supervisor')}
            </option>
            <option value="meeting_organizer" className="bg-white dark:bg-slate-900">
              {translateText('Meeting Organizer')}
            </option>
          </select>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white active:scale-[0.98] transition-all disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {translateText('Transfer Staff')}
        </button>
      </form>

      {loading ? (
        <div className="py-6 text-center">
          <Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400 dark:text-slate-500" />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full text-xs">
            <thead className="bg-slate-50/70 dark:bg-slate-900/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-3.5 py-2.5 text-left">{translateText('Staff ID')}</th>
                <th className="px-3.5 py-2.5 text-left">{translateText('From')}</th>
                <th className="px-3.5 py-2.5 text-left">{translateText('To')}</th>
                <th className="px-3.5 py-2.5 text-left">{translateText('Effective Date')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-200">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400 dark:text-slate-500 font-medium">
                    {translateText('No staff transfers recorded yet.')}
                  </td>
                </tr>
              ) : (
                history.slice(0, 20).map((h) => (
                  <tr
                    key={h.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-3.5 py-2 font-mono font-semibold text-slate-900 dark:text-slate-100">
                      #{h.user_id}
                    </td>
                    <td className="px-3.5 py-2 font-mono text-slate-500 dark:text-slate-400">
                      {h.from_outlet_id ? `#${h.from_outlet_id}` : '-'}
                    </td>
                    <td className="px-3.5 py-2 font-mono font-bold text-slate-900 dark:text-slate-100">
                      #{h.to_outlet_id}
                    </td>
                    <td className="px-3.5 py-2 text-slate-600 dark:text-slate-300 tabular-nums">
                      {h.effective_date}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
