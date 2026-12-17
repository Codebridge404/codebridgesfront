/**
 * Author: Antigravity Team
 * Date: 2026-12-17
 * Task: HRM-Phase-5 - Employee Self-Service (ESS) Portal View (#17)
 */

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { UserCheck, Calendar, Printer, Plus, X } from 'lucide-react';
import {
  getHrmLeaveTypesApi,
  getHrmMyLeaveBalanceApi,
  getHrmMyLeavesApi,
  getHrmMyPayslipsApi,
  getHrmMyProfileApi,
  openAuthenticatedBlobUrl,
  submitHrmMyLeaveApi,
} from '@/lib/api/hrm';
import { useToast, useTranslation } from '@/components/common';

export function HrmEssPortalView() {
  const toast = useToast();
  const { translateText } = useTranslation();
  const [profile, setProfile] = useState<any>(null);
  const [balances, setBalances] = useState<any[]>([]);
  const [payslips, setPayslips] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [types, setTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    leave_type_id: '',
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    reason: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, bRes, sRes, lRes, tRes] = await Promise.allSettled([
        getHrmMyProfileApi(),
        getHrmMyLeaveBalanceApi(),
        getHrmMyPayslipsApi(),
        getHrmMyLeavesApi(),
        getHrmLeaveTypesApi(),
      ]);
      if (pRes.status === 'fulfilled') setProfile(pRes.value?.data || null);
      if (bRes.status === 'fulfilled') setBalances(Array.isArray(bRes.value?.data) ? bRes.value.data : []);
      if (sRes.status === 'fulfilled') setPayslips(Array.isArray(sRes.value?.data) ? sRes.value.data : []);
      if (lRes.status === 'fulfilled') setLeaves(Array.isArray(lRes.value?.data) ? lRes.value.data : []);
      if (tRes.status === 'fulfilled') {
        const list = Array.isArray(tRes.value?.data) ? tRes.value.data : [];
        setTypes(list);
        if (list.length > 0 && !form.leave_type_id) setForm((f) => ({ ...f, leave_type_id: String(list[0].id) }));
      }
    } finally {
      setLoading(false);
    }
  }, [form.leave_type_id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await submitHrmMyLeaveApi({
        leave_type_id: Number(form.leave_type_id),
        start_date: form.start_date,
        end_date: form.end_date,
        reason: form.reason.trim() || undefined,
      });
      toast.success('Leave request submitted for approval.');
      setModalOpen(false);
      setForm((f) => ({ ...f, reason: '' }));
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to submit leave.');
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-xs font-bold text-slate-400">{translateText('Loading your ESS portal...')}</div>;
  }

  return (
    <div className="space-y-4 w-full font-sans pb-8">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-subtle text-brand flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900">
              {profile?.employee ? `${profile.employee.first_name} ${profile.employee.last_name}` : translateText('Employee Self-Service Portal')}
            </h1>
            <p className="text-xs text-slate-500">
              {profile?.employee
                ? `${profile.employee.position || 'Staff'} • ${profile.department?.name || 'No Dept'} • ${profile.outlet?.name || 'Primary Outlet'}`
                : translateText('Your account is not yet linked to an HR employee profile.')}
            </p>
          </div>
        </div>
        {profile?.employee && (
          <button type="button" onClick={() => setModalOpen(true)} className="px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> {translateText('Request Leave')}
          </button>
        )}
      </div>

      {/* Leave Balance Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {balances.map((b) => (
          <div key={b.leave_type_id} className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-xs">
            <div className="text-[10px] font-black uppercase text-slate-400">{translateText(b.name)}</div>
            <div className="text-xl font-black text-slate-900 mt-1">{b.remaining_days}{translateText('d left')}</div>
            <div className="text-[11px] text-slate-500">{b.used_days} {translateText('used of')} {b.allocated_days}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* My Payslips */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 text-xs font-black text-slate-900">{translateText('My Approved Payslips')}</div>
          <div className="divide-y divide-slate-100 text-xs">
            {payslips.length === 0 ? (
              <div className="py-8 text-center text-slate-400 font-semibold">{translateText('No approved payslips yet.')}</div>
            ) : (
              payslips.map((s) => (
                <div key={s.id} className="px-4 py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900">{s.run_label}</div>
                    <div className="text-[11px] font-mono text-emerald-700 font-bold">Net: {s.currency} {Number(s.net_pay).toFixed(2)}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAuthenticatedBlobUrl(`/hrm/me/payslips/${s.id}/html`).catch((e) => toast.error(e.message))}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3 h-3" /> {translateText('Print')}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* My Leave History */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 text-xs font-black text-slate-900 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-brand" /> {translateText('My Leave Requests')}
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {leaves.length === 0 ? (
              <div className="py-8 text-center text-slate-400 font-semibold">{translateText('No leave requests submitted.')}</div>
            ) : (
              leaves.map((l) => (
                <div key={l.id} className="px-4 py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900">{l.leave_type_name} ({l.total_days}d)</div>
                    <div className="text-[11px] font-mono text-slate-500">{l.start_date} → {l.end_date}</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${l.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : l.status === 'pending' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'}`}>
                    {l.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[80] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSubmitLeave} className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">{translateText('Submit Leave Request')}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <select required value={form.leave_type_id} onChange={(e) => setForm((f) => ({ ...f, leave_type_id: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold">
              {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <input type="date" required value={form.start_date} onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-semibold" />
              <input type="date" required value={form.end_date} onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))} className="px-3 py-2 rounded-xl border border-slate-200 font-semibold" />
            </div>
            <textarea rows={2} value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} placeholder="Optional reason..." className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-3.5 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer">{translateText('Cancel')}</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand text-white font-extrabold cursor-pointer">{translateText('Submit')}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
