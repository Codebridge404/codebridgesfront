/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { getEmployeesApi, getShiftReportApi } from '@/lib/api';
import { useTranslation } from '@/components/common';

export function AttendanceRateCard() {
  const { translateText } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [attendance, setAttendance] = useState({
    onTime: 0,
    late: 0,
    leave: 0,
    absent: 0,
    total: 0,
  });

  useEffect(() => {
    async function loadAttendance() {
      try {
        setLoading(true);
        const [empRes, shiftRes] = await Promise.allSettled([
          getEmployeesApi(),
          getShiftReportApi(),
        ]);

        let totalStaff = 0;
        if (empRes.status === 'fulfilled') {
          const empList = Array.isArray(empRes.value?.data)
            ? empRes.value.data
            : empRes.value?.data?.data || [];
          totalStaff = empList.length;
        }

        let onTime = 0;
        if (shiftRes.status === 'fulfilled' && shiftRes.value?.data) {
          const count =
            shiftRes.value.data.open_shifts_count || shiftRes.value.data.active_shifts || 0;
          onTime = parseInt(count, 10) || 0;
        }

        const activeClockedIn = Math.min(totalStaff, onTime);
        const absent = Math.max(0, totalStaff - activeClockedIn);

        setAttendance({
          onTime: activeClockedIn,
          late: 0,
          leave: 0,
          absent,
          total: totalStaff,
        });
      } catch (err) {
        console.error('Failed to load attendance metrics:', err);
      } finally {
        setLoading(false);
      }
    }

    loadAttendance();
  }, []);

  const stats = [
    {
      label: translateText('Clocked-In Staff'),
      count: attendance.onTime,
      color: 'bg-emerald-500',
    },
    {
      label: translateText('Late Arrival'),
      count: attendance.late,
      color: 'bg-amber-500',
    },
    {
      label: translateText('Approved Leave'),
      count: attendance.leave,
      color: 'bg-blue-500',
    },
    {
      label: translateText('Offline / Rest Day'),
      count: attendance.absent,
      color: 'bg-slate-400',
    },
  ];

  const total = Math.max(1, attendance.total);
  const onTimePct = Math.round((attendance.onTime / total) * 100);
  const absentPct = Math.max(0, 100 - onTimePct);

  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
            {translateText('Attendance & Clock-In')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText('Real-time biometric & POS PIN timesheets')}
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
          {attendance.onTime > 0
            ? translateText('Active Shift Underway')
            : translateText('Standby / Ready')}
        </span>
      </div>

      {loading ? (
        <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center justify-center gap-1.5">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-600 dark:text-emerald-400" />
          <span>{translateText('Synchronizing clock-in records...')}</span>
        </div>
      ) : (
        <>
          {/* Progress Multi-Bar */}
          <div className="space-y-1.5">
            <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
              <div
                style={{ width: `${onTimePct}%` }}
                className="bg-emerald-500 h-full transition-all"
                title={`${translateText('Clocked In:')} ${attendance.onTime}`}
              />
              <div
                style={{ width: `${absentPct}%` }}
                className="bg-slate-300 dark:bg-slate-700 h-full transition-all"
                title={`${translateText('Offline / Rest:')} ${attendance.absent}`}
              />
            </div>
          </div>

          {/* Breakdown Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {stats.map((s, idx) => (
              <div
                key={idx}
                className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-700/60 space-y-1"
              >
                <div className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${s.color}`} />
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase truncate">
                    {s.label}
                  </span>
                </div>
                <p className="text-lg font-black text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                  {s.count}
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
