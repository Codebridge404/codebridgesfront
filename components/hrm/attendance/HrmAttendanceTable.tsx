/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Clock, LogIn, Search, RotateCw, Loader2 } from 'lucide-react';
import { getAttendancesApi, clockOutApi, AttendanceRecord, getAuthUser } from '@/lib/api';
import { ClockInOutModal } from './ClockInOutModal';
import { useToast, useTranslation } from '@/components/common';

export function HrmAttendanceTable() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  const [user, setUser] = useState<any>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | number | null>(null);

  useEffect(() => {
    setUser(getAuthUser());
  }, []);

  const loadAttendances = async () => {
    try {
      setLoading(true);
      const res = await getAttendancesApi({ date: date || undefined, q: search || undefined });
      const list = Array.isArray(res) ? res : res?.data || [];
      setRecords(list);
    } catch (err) {
      console.warn('Could not load attendances:', err);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAttendances();
  }, [date]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadAttendances();
  };

  const handleDirectClockOut = async (record: AttendanceRecord) => {
    try {
      setActionLoadingId(record.id);
      await clockOutApi({ attendance_id: record.id });
      toast.success(translateText('Staff member clocked out successfully.'));
      loadAttendances();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to clock out'));
    } finally {
      setActionLoadingId(null);
    }
  };

  const activeCount = records.filter((r) => !r.clock_out).length;
  const completedCount = records.filter((r) => Boolean(r.clock_out)).length;

  const formatTime = (ts?: string) => {
    if (!ts) return '—';
    return new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const calculateDuration = (inTime: string, outTime?: string) => {
    const start = new Date(inTime).getTime();
    const end = outTime ? new Date(outTime).getTime() : Date.now();
    const diffMins = Math.floor((end - start) / 60000);
    const hrs = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    return `${hrs}h ${mins}m`;
  };

  return (
    <div className="space-y-4 font-sans select-none text-slate-900 dark:text-slate-100">
      {/* 1. Header Toolbar */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-brand text-white flex items-center justify-center font-bold shadow-xs">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-slate-100">
              {translateText('Staff Attendance & Shift Timesheets')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {translateText('Clock-in logs, punctuality tracking, and shift duration records')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAttendances}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            title={translateText('Refresh attendances')}
          >
            <RotateCw className={`w-4 h-4 ${loading ? 'animate-spin text-brand' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedRecord(null);
              setIsModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold text-xs shadow-md shadow-brand/20 transition-all flex items-center gap-2 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{translateText('Clock In / Out')}</span>
          </button>
        </div>
      </div>

      {/* 2. KPI Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-0.5">
          <span className="text-[11px] font-extrabold uppercase text-slate-500 dark:text-slate-400">
            {translateText('Total Check-Ins')}
          </span>
          <div className="text-2xl font-black text-slate-900 dark:text-slate-100 tabular-nums">
            {records.length}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            {translateText('Shift entries for selected date')}
          </span>
        </div>
        <div className="bg-emerald-50/70 dark:bg-emerald-950/30 p-4 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-0.5">
          <span className="text-[11px] font-extrabold uppercase text-emerald-700 dark:text-emerald-400">
            {translateText('Currently On Shift')}
          </span>
          <div className="text-2xl font-black text-emerald-800 dark:text-emerald-300 tabular-nums">
            {activeCount}
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            {translateText('Active clock-ins without sign-off')}
          </span>
        </div>
        <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-0.5">
          <span className="text-[11px] font-extrabold uppercase text-slate-500 dark:text-slate-400">
            {translateText('Completed Shifts')}
          </span>
          <div className="text-2xl font-black text-slate-900 dark:text-slate-100 tabular-nums">
            {completedCount}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            {translateText('Closed and logged shifts')}
          </span>
        </div>
      </div>

      {/* 3. Search & Date Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full sm:max-w-xs">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder={translateText('Search staff name...')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
          />
        </form>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
            />
          </div>
        </div>
      </div>

      {/* 4. Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-bold uppercase text-[11px] tracking-wider border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-5">{translateText('Staff Member')}</th>
                <th className="py-3 px-4">{translateText('Station / Outlet')}</th>
                <th className="py-3 px-4">{translateText('Clock In')}</th>
                <th className="py-3 px-4">{translateText('Clock Out')}</th>
                <th className="py-3 px-4 text-center">{translateText('Duration')}</th>
                <th className="py-3 px-4 text-center">{translateText('Status')}</th>
                <th className="py-3 px-5 text-right">{translateText('Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-semibold">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-brand" />
                    <span>{translateText('Loading attendance records...')}</span>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center text-slate-500 dark:text-slate-400 space-y-1"
                  >
                    <p className="font-bold text-slate-700 dark:text-slate-300">
                      {translateText('No attendance records found')}
                    </p>
                    <p className="text-[11px]">
                      {translateText('Click "Clock In / Out" above to record a shift.')}
                    </p>
                  </td>
                </tr>
              ) : (
                records.map((r) => {
                  const isActive = !r.clock_out;
                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <td className="py-3 px-5">
                        <div className="font-extrabold text-slate-900 dark:text-slate-100">
                          {r.staff_name || translateText('Staff Member')}
                        </div>
                        <div className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                          {r.staff_email || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-300">
                        {r.outlet_name || translateText('Main Outlet')}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-slate-100">
                        {formatTime(r.clock_in)}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">
                        {formatTime(r.clock_out)}
                      </td>
                      <td className="py-3 px-4 font-mono text-center text-slate-700 dark:text-slate-300">
                        {calculateDuration(r.clock_in, r.clock_out)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase border ${
                            isActive
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {isActive ? translateText('On Shift') : translateText('Completed')}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right">
                        {isActive ? (
                          <button
                            type="button"
                            disabled={actionLoadingId === r.id}
                            onClick={() => handleDirectClockOut(r)}
                            className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-extrabold text-[11px] cursor-pointer transition-colors"
                          >
                            {actionLoadingId === r.id
                              ? translateText('Saving...')
                              : translateText('Clock Out')}
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono italic">
                            {translateText('Closed')}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ClockInOutModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={loadAttendances}
        user={user}
        activeRecord={selectedRecord}
      />
    </div>
  );
}

export default HrmAttendanceTable;
