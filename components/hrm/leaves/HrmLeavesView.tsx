/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, XCircle, Plus, RefreshCw, X } from 'lucide-react';
import { getEmployeesApi } from '@/lib/api';
import {
  approveHrmLeaveApi,
  createHrmLeaveApi,
  getHrmLeaveBalancesApi,
  getHrmLeavesApi,
  getHrmLeaveTypesApi,
  rejectHrmLeaveApi,
} from '@/lib/api/hrm';
import { useToast, useTranslation } from '@/components/common';

export function HrmLeavesView() {
  const toast = useToast();
  const { translateText } = useTranslation();
  const [leaves, setLeaves] = useState<any[]>([]);
  const [types, setTypes] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [balances, setBalances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    employee_id: '',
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

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [lRes, tRes, eRes, bRes] = await Promise.allSettled([
        getHrmLeavesApi(statusFilter ? { status: statusFilter } : undefined),
        getHrmLeaveTypesApi(),
        getEmployeesApi(),
        getHrmLeaveBalancesApi(),
      ]);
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
      if (eRes.status === 'fulfilled') {
        const list = Array.isArray(eRes.value?.data)
          ? eRes.value.data
          : eRes.value?.data?.data || [];
        setEmployees(list);
        if (list.length > 0) {
          setForm((f) => (f.employee_id ? f : { ...f, employee_id: String(list[0].id) }));
        }
      }
      if (bRes.status === 'fulfilled') {
        setBalances(Array.isArray(bRes.value?.data) ? bRes.value.data : []);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employee_id || !form.leave_type_id) return;
    setSubmitting(true);
    try {
      await createHrmLeaveApi({
        employee_id: Number(form.employee_id),
        leave_type_id: Number(form.leave_type_id),
        start_date: form.start_date,
        end_date: form.end_date,
        reason: form.reason.trim() || undefined,
      });
      toast.success(translateText('Leave request submitted.'));
      setModalOpen(false);
      setForm((f) => ({ ...f, reason: '' }));
      loadData();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to submit leave request.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (id: number, action: 'approve' | 'reject') => {
    try {
      if (action === 'approve') await approveHrmLeaveApi(id);
      else await rejectHrmLeaveApi(id);
      toast.success(
        translateText(action === 'approve' ? 'Leave request approved.' : 'Leave request rejected.')
      );
      loadData();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to update leave request.'));
    }
  };

  const pendingCount = leaves.filter((l) => l.status === 'pending').length;

  return (
    <div className="space-y-4 text-slate-900 dark:text-slate-100">
      {/* Compact Leave Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {types.slice(0, 4).map((t) => {
          const totalUsed = balances
            .filter((b) => Number(b.leave_type_id) === Number(t.id))
            .reduce((acc, b) => acc + Number(b.used_days || 0), 0);
          return (
            <div
              key={t.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]"
            >
              <div className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {translateText(t.name)}
              </div>
              <div className="text-lg font-black text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                {t.default_days}
                {translateText('d / yr')}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                {totalUsed}
                {translateText('d used across team')}
              </div>
            </div>
          );
        })}
      </div>

      {/* Leave Requests Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-brand" />
            <h2 className="text-sm font-black text-slate-900 dark:text-slate-100">
              {translateText('Leave Requests & Approvals')}
            </h2>
            {pendingCount > 0 && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                {pendingCount} {translateText('Pending')}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              <option value="">{translateText('All Statuses')}</option>
              <option value="pending">{translateText('Pending')}</option>
              <option value="approved">{translateText('Approved')}</option>
              <option value="rejected">{translateText('Rejected')}</option>
              <option value="cancelled">{translateText('Cancelled')}</option>
            </select>
            <button
              type="button"
              onClick={loadData}
              className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              {translateText('Request Leave')}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="px-4 py-2.5">{translateText('Employee')}</th>
                <th className="px-4 py-2.5">{translateText('Type')}</th>
                <th className="px-4 py-2.5">{translateText('Dates')}</th>
                <th className="px-4 py-2.5">{translateText('Days')}</th>
                <th className="px-4 py-2.5">{translateText('Status')}</th>
                <th className="px-4 py-2.5 text-right">{translateText('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-slate-500 dark:text-slate-400 font-semibold"
                  >
                    {translateText('Loading leave requests...')}
                  </td>
                </tr>
              ) : leaves.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-slate-500 dark:text-slate-400 font-semibold"
                  >
                    {translateText('No leave requests recorded.')}
                  </td>
                </tr>
              ) : (
                leaves.map((l) => (
                  <tr
                    key={l.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <td className="px-4 py-2.5">
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {l.employee_name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {l.employee_code}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-700 dark:text-slate-300">
                      {l.leave_type_name}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600 dark:text-slate-400">
                      {l.start_date} → {l.end_date}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-slate-800 dark:text-slate-200">
                      {l.total_days}d
                    </td>
                    <td className="px-4 py-2.5">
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
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {l.status === 'pending' ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleReview(l.id, 'approve')}
                            className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-400 hover:text-white transition-colors cursor-pointer"
                            title={translateText('Approve')}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReview(l.id, 'reject')}
                            className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-600 text-rose-700 dark:text-rose-400 hover:text-white transition-colors cursor-pointer"
                            title={translateText('Reject')}
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 dark:text-slate-500">
                          {l.reviewer_name || '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md p-5 space-y-3"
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
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                {translateText('Employee')}
              </label>
              <select
                required
                value={form.employee_id}
                onChange={(e) => setForm((f) => ({ ...f, employee_id: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-semibold"
              >
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.first_name} {e.last_name} ({e.employee_code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                {translateText('Leave Type')}
              </label>
              <select
                required
                value={form.leave_type_id}
                onChange={(e) => setForm((f) => ({ ...f, leave_type_id: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-semibold"
              >
                {types.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.is_paid ? translateText('Paid') : translateText('Unpaid')})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                  {translateText('Start Date')}
                </label>
                <input
                  type="date"
                  required
                  value={form.start_date}
                  onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                  {translateText('End Date')}
                </label>
                <input
                  type="date"
                  required
                  value={form.end_date}
                  onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-semibold"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase mb-1">
                {translateText('Reason')}
              </label>
              <textarea
                rows={2}
                value={form.reason}
                onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-xs font-medium"
                placeholder={translateText('Optional note...')}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                {translateText('Cancel')}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold cursor-pointer disabled:opacity-60 transition-colors"
              >
                {submitting ? translateText('Submitting...') : translateText('Submit Request')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
