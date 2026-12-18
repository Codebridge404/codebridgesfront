/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Organization-12 - Cross-Branch Staff Transfer Panel
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ArrowRightLeft, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
import { getUsersApi, getOutletsApi } from '@/lib/api';
import { getStaffTransfersApi, transferStaffToOutletApi } from '@/lib/api/organizationSuite';

export function OrgStaffTransferPanel() {
  const { translateText } = useTranslation();
  const [staff, setStaff] = useState<Array<{ id: number; name: string; role?: string }>>([]);
  const [outlets, setOutlets] = useState<Array<{ id: number; name: string }>>([]);
  const [history, setHistory] = useState<Array<{ id: number; user_id: number; from_outlet_id?: number; to_outlet_id: number; effective_date: string }>>([]);
  const [form, setForm] = useState({ user_id: '', to_outlet_id: '', effective_date: new Date().toISOString().slice(0, 10), retain_role: true, notes: '' });
  const [newRole, setNewRole] = useState('employee');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [uRes, oRes, hRes] = await Promise.allSettled([getUsersApi('all', undefined, 'staff'), getOutletsApi(), getStaffTransfersApi()]);
      if (uRes.status === 'fulfilled') setStaff(Array.isArray(uRes.value?.data ?? uRes.value) ? (uRes.value?.data ?? uRes.value) : []);
      if (oRes.status === 'fulfilled') setOutlets(Array.isArray(oRes.value?.data ?? oRes.value) ? (oRes.value?.data ?? oRes.value) : []);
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
      setNotice(translateText('Staff member transferred successfully.'));
      setForm({ ...form, notes: '' });
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Transfer failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
      <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2"><ArrowRightLeft className="w-4 h-4 text-brand" />{translateText('Cross-Branch Staff Transfer')}</h3>
      {error && <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}
      {notice && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">{notice}</div>}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-2 p-3 rounded-2xl bg-slate-50 border">
        <select required value={form.user_id} onChange={(e) => setForm({ ...form, user_id: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white">
          <option value="">{translateText('Select Staff')}</option>
          {staff.map((u) => <option key={u.id} value={u.id}>{u.name} ({translateText(u.role || 'Staff')})</option>)}
        </select>
        <select required value={form.to_outlet_id} onChange={(e) => setForm({ ...form, to_outlet_id: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white">
          <option value="">{translateText('Target Branch')}</option>
          {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        <input required type="date" value={form.effective_date} onChange={(e) => setForm({ ...form, effective_date: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white" />
        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 px-2"><input type="checkbox" checked={form.retain_role} onChange={(e) => setForm({ ...form, retain_role: e.target.checked })} />{translateText('Retain Role')}</label>
        {!form.retain_role && (
          <select value={newRole} onChange={(e) => setNewRole(e.target.value)} className="px-2 py-1.5 text-xs border rounded-xl bg-white">
            <option value="employee">{translateText('Employee')}</option>
            <option value="cashier">{translateText('Cashier')}</option>
            <option value="inventory_clerk">{translateText('Inventory Clerk')}</option>
            <option value="accountant">{translateText('Accountant')}</option>
            <option value="supervisor">{translateText('Supervisor')}</option>
            <option value="meeting_organizer">{translateText('Meeting Organizer')}</option>
          </select>
        )}
        <button type="submit" disabled={submitting} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white disabled:opacity-50">{translateText('Transfer Staff')}</button>
      </form>
      {loading ? <div className="py-4 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" /></div> : (
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b"><tr><th className="px-3 py-2 text-left">{translateText('Staff ID')}</th><th className="px-3 py-2 text-left">{translateText('From')}</th><th className="px-3 py-2 text-left">{translateText('To')}</th><th className="px-3 py-2 text-left">{translateText('Effective Date')}</th></tr></thead>
          <tbody className="divide-y">{history.slice(0, 20).map((h) => <tr key={h.id}><td className="px-3 py-1.5 font-mono">#{h.user_id}</td><td className="px-3 py-1.5 font-mono">{h.from_outlet_id ? `#${h.from_outlet_id}` : '-'}</td><td className="px-3 py-1.5 font-mono font-bold">#{h.to_outlet_id}</td><td className="px-3 py-1.5">{h.effective_date}</td></tr>)}</tbody>
        </table>
      )}
    </div>
  );
}
