/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Plus, Trash2, QrCode, X, RefreshCw } from 'lucide-react';
import { getEmployeesApi, getOutletsApi } from '@/lib/api';
import {
  createHrmScheduleApi,
  deleteHrmScheduleApi,
  getHrmSchedulesApi,
  getOutletAttendanceQrApi,
} from '@/lib/api/hrm';
import { useToast, useTranslation } from '@/components/common';

export function HrmShiftRosterView() {
  const toast = useToast();
  const { translateText } = useTranslation();
  const [schedules, setSchedules] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [outlets, setOutlets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [weekStart, setWeekStart] = useState(() => {
    const d = new Date();
    const diff = d.getDate() - d.getDay() + (d.getDay() === 0 ? -6 : 1);
    return new Date(d.setDate(diff)).toISOString().slice(0, 10);
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [qrModal, setQrModal] = useState<any>(null);
  const [form, setForm] = useState({
    employee_id: '',
    outlet_id: '',
    shift_date: new Date().toISOString().slice(0, 10),
    start_time: '08:00',
    end_time: '17:00',
    shift_name: 'Morning Shift',
    is_rest_day: false,
  });

  const getWeekEnd = (start: string) => {
    const d = new Date(start);
    d.setDate(d.getDate() + 6);
    return d.toISOString().slice(0, 10);
  };

  useEffect(() => {
    if (!modalOpen && !qrModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalOpen(false);
        setQrModal(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen, qrModal]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, eRes, oRes] = await Promise.allSettled([
        getHrmSchedulesApi({ from: weekStart, to: getWeekEnd(weekStart) }),
        getEmployeesApi(),
        getOutletsApi(),
      ]);
      if (sRes.status === 'fulfilled') {
        setSchedules(Array.isArray(sRes.value?.data) ? sRes.value.data : []);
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
      if (oRes.status === 'fulfilled') {
        const list = Array.isArray(oRes.value) ? oRes.value : oRes.value?.data || [];
        setOutlets(list);
        if (list.length > 0) {
          setForm((f) => (f.outlet_id ? f : { ...f, outlet_id: String(list[0].id) }));
        }
      }
    } finally {
      setLoading(false);
    }
  }, [weekStart]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employee_id) return;
    try {
      await createHrmScheduleApi({
        employee_id: Number(form.employee_id),
        outlet_id: form.outlet_id ? Number(form.outlet_id) : undefined,
        shift_date: form.shift_date,
        start_time: form.is_rest_day ? undefined : form.start_time,
        end_time: form.is_rest_day ? undefined : form.end_time,
        shift_name: form.shift_name,
        is_rest_day: form.is_rest_day,
      });
      toast.success(translateText('Shift scheduled.'));
      setModalOpen(false);
      loadData();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to assign shift.'));
    }
  };

  const handleOpenQr = async () => {
    const oid = form.outlet_id
      ? Number(form.outlet_id)
      : outlets[0]?.id
        ? Number(outlets[0].id)
        : null;
    if (!oid) {
      toast.error(translateText('No outlet found for QR kiosk.'));
      return;
    }
    try {
      const res: any = await getOutletAttendanceQrApi(oid);
      setQrModal(res?.data || null);
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to generate rotating QR code.'));
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-brand" />
          <h2 className="text-sm font-black text-slate-900 dark:text-slate-100">
            {translateText('Weekly Shift Roster Planner')}
          </h2>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            {weekStart} → {getWeekEnd(weekStart)}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={weekStart}
            onChange={(e) => setWeekStart(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold"
          />
          <button
            type="button"
            onClick={handleOpenQr}
            className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <QrCode className="w-3.5 h-3.5" /> {translateText('Branch QR Kiosk')}
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> {translateText('Assign Shift')}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="px-4 py-2.5">{translateText('Date')}</th>
              <th className="px-4 py-2.5">{translateText('Employee')}</th>
              <th className="px-4 py-2.5">{translateText('Outlet')}</th>
              <th className="px-4 py-2.5">{translateText('Shift')}</th>
              <th className="px-4 py-2.5">{translateText('Hours')}</th>
              <th className="px-4 py-2.5 text-right">{translateText('Action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-slate-500 dark:text-slate-400 font-semibold"
                >
                  {translateText('Loading roster...')}
                </td>
              </tr>
            ) : schedules.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-slate-500 dark:text-slate-400 font-semibold"
                >
                  {translateText('No shifts scheduled this week.')}
                </td>
              </tr>
            ) : (
              schedules.map((s) => (
                <tr
                  key={s.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <td className="px-4 py-2.5 font-mono text-slate-600 dark:text-slate-400">
                    {s.shift_date}
                  </td>
                  <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-slate-100">
                    {s.employee_name}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                    {s.outlet_name || '—'}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                        s.is_rest_day
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          : 'bg-brand/10 dark:bg-brand/20 text-brand dark:text-blue-400'
                      }`}
                    >
                      {s.is_rest_day ? translateText('Rest Day') : s.shift_name}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-700 dark:text-slate-300">
                    {s.is_rest_day ? '—' : `${s.start_time || ''} - ${s.end_time || ''}`}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await deleteHrmScheduleApi(s.id);
                          toast.success(translateText('Shift removed.'));
                          loadData();
                        } catch (err: any) {
                          toast.error(err?.message || translateText('Failed to remove shift.'));
                        }
                      }}
                      className="p-1 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
                {translateText('Assign Employee Shift')}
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
              <label className="block text-[11px] font-black uppercase text-slate-500 dark:text-slate-400 mb-1">
                {translateText('Employee')}
              </label>
              <select
                required
                value={form.employee_id}
                onChange={(e) => setForm((f) => ({ ...f, employee_id: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold"
              >
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.first_name} {e.last_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 dark:text-slate-400 mb-1">
                  {translateText('Outlet')}
                </label>
                <select
                  value={form.outlet_id}
                  onChange={(e) => setForm((f) => ({ ...f, outlet_id: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold"
                >
                  {outlets.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 dark:text-slate-400 mb-1">
                  {translateText('Date')}
                </label>
                <input
                  type="date"
                  required
                  value={form.shift_date}
                  onChange={(e) => setForm((f) => ({ ...f, shift_date: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_rest_day}
                onChange={(e) => setForm((f) => ({ ...f, is_rest_day: e.target.checked }))}
              />
              {translateText('Mark as Rest Day')}
            </label>
            {!form.is_rest_day && (
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={form.shift_name}
                  onChange={(e) => setForm((f) => ({ ...f, shift_name: e.target.value }))}
                  placeholder={translateText('Shift label')}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold"
                />
                <input
                  type="time"
                  value={form.start_time}
                  onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                />
                <input
                  type="time"
                  value={form.end_time}
                  onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>
            )}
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
                {translateText('Save Shift')}
              </button>
            </div>
          </form>
        </div>
      )}

      {qrModal && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setQrModal(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-sm p-5 text-center space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
                {qrModal.outlet_name} — {translateText('QR Kiosk')}
              </h3>
              <button
                type="button"
                onClick={() => setQrModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {qrModal.qr_svg && (
              <div className="inline-block p-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white">
                <img
                  src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrModal.qr_svg)}`}
                  alt={translateText('Attendance QR Code')}
                  className="w-48 h-48 mx-auto"
                />
              </div>
            )}
            <div className="text-[11px] font-mono bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-2 break-all text-slate-700 dark:text-slate-300 select-all">
              {qrModal.token}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {translateText('Rotates every 5 minutes. Expires at')}{' '}
              {new Date(qrModal.expires_at).toLocaleTimeString()}.
            </p>
            <button
              type="button"
              onClick={handleOpenQr}
              className="w-full py-2 rounded-xl bg-brand/10 dark:bg-brand/20 text-brand dark:text-blue-400 hover:bg-brand/15 dark:hover:bg-brand/30 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" /> {translateText('Refresh Token')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
