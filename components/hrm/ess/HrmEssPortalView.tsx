/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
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

  useEffect(() => {
    if (!modalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen]);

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
      if (bRes.status === 'fulfilled') {
        setBalances(Array.isArray(bRes.value?.data) ? bRes.value.data : []);
      }
      if (sRes.status === 'fulfilled') {
        setPayslips(Array.isArray(sRes.value?.data) ? sRes.value.data : []);
      }
      if (lRes.status === 'fulfilled') {
        setLeaves(Array.isArray(lRes.value?.data) ? lRes.value.data : []);
      }
      if (tRes.status === 'fulfilled') {
        const list = Array.isArray(tRes.value?.data) ? tRes.value.data : [];
        setTypes(list);
        if (list.length > 0) {
          setForm((f) => (f.leave_type_id ? f : { ...f, leave_type_id: String(list[0].id) }));
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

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
      toast.success(translateText('Leave request submitted for approval.'));
      setModalOpen(false);
      setForm((f) => ({ ...f, reason: '' }));
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to submit leave.'));
    }
  };

  if (loading) {
    return (
      <div className="p-10 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
        {translateText('Loading your ESS portal...')}
      </div>
    );
  }

  return (
    <div className="space-y-4 w-full font-sans pb-8 text-slate-900 dark:text-slate-100">
      {/* Executive Header Card */}
      <div className="relative overflow-hidden bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-wrap items-center justify-between gap-3">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full bg-rose-500/10 dark:bg-rose-500/15 blur-3xl"
        />
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/70 dark:border-rose-900/60 flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900 dark:text-slate-100">
              {profile?.employee
                ? `${profile.employee.first_name} ${profile.employee.last_name}`
                : translateText('Employee Self-Service Portal')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {profile?.employee
                ? `${profile.employee.position || translateText('Staff')} • ${profile.department?.name || translateText('No Dept')} • ${profile.outlet?.name || translateText('Primary Outlet')}`
                : translateText('Your account is not yet linked to an HR employee profile.')}
            </p>
          </div>
        </div>
        {profile?.employee && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="relative z-10 px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> {translateText('Request Leave')}
          </button>
        )}
      </div>

      {/* Leave Balance Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {balances.map((b) => (
          <div
            key={b.leave_type_id}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]"
          >
            <div className="text-[11px] font-black uppercase text-slate-500 dark:text-slate-400 truncate">
              {translateText(b.name)}
            </div>
            <div className="text-xl font-black text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
              {b.remaining_days}
              {translateText('d left')}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {b.used_days} {translateText('used of')} {b.allocated_days}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* My Payslips */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 text-xs font-black text-slate-900 dark:text-slate-100">
            {translateText('My Approved Payslips')}
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {payslips.length === 0 ? (
              <div className="py-8 text-center text-slate-500 dark:text-slate-400 font-semibold">
                {translateText('No approved payslips yet.')}
              </div>
            ) : (
              payslips.map((s) => (
                <div key={s.id} className="px-4 py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      {s.run_label}
                    </div>
                    <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-bold">
                      {translateText('Net:')} {s.currency} {Number(s.net_pay).toFixed(2)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      openAuthenticatedBlobUrl(`/hrm/me/payslips/${s.id}/html`).catch((e) =>
                        toast.error(e.message)
                      )
                    }
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Printer className="w-3 h-3" /> {translateText('Print')}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* My Leave History */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 text-xs font-black text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-brand" /> {translateText('My Leave Requests')}
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {leaves.length === 0 ? (
              <div className="py-8 text-center text-slate-500 dark:text-slate-400 font-semibold">
                {translateText('No leave requests submitted.')}
              </div>
            ) : (
              leaves.map((l) => (
                <div key={l.id} className="px-4 py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      {l.leave_type_name} ({l.total_days}d)
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {l.start_date} → {l.end_date}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold uppercase ${
                      l.status === 'approved'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                        : l.status === 'pending'
                          ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                          : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {translateText(l.status)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmitLeave}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
                {translateText('Submit Leave Request')}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <select
              required
              value={form.leave_type_id}
              onChange={(e) => setForm((f) => ({ ...f, leave_type_id: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold"
            >
              {types.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={form.start_date}
                onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold"
              />
              <input
                type="date"
                required
                value={form.end_date}
                onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold"
              />
            </div>
            <textarea
              rows={2}
              value={form.reason}
              onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
              placeholder={translateText('Optional reason...')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                {translateText('Cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold cursor-pointer transition-colors"
              >
                {translateText('Submit')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
