/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Users, Clock, Calendar, DollarSign } from 'lucide-react';
import { useTranslation } from '@/components/common';
import { getEmployeesApi, getOutletsApi, getShiftReportApi } from '@/lib/api';
import { getHrmLeavesApi } from '@/lib/api/hrm';

export function HrmKpiCards() {
  const { translateText } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<{
    totalHeadcount: number;
    outletsCount: number;
    monthlyPayroll: number;
    attendanceRate: number | null;
    clockedInCount: number;
    pendingLeaves: number | null;
  }>({
    totalHeadcount: 0,
    outletsCount: 0,
    monthlyPayroll: 0,
    attendanceRate: null,
    clockedInCount: 0,
    pendingLeaves: null,
  });

  useEffect(() => {
    async function loadHrmKpis() {
      try {
        setLoading(true);
        const [empRes, outletRes, shiftRes, leaveRes] = await Promise.allSettled([
          getEmployeesApi(),
          getOutletsApi(),
          getShiftReportApi(),
          getHrmLeavesApi({ status: 'pending' }),
        ]);

        let totalHeadcount = 0;
        let monthlyPayroll = 0;
        if (empRes.status === 'fulfilled') {
          const empList = Array.isArray(empRes.value?.data)
            ? empRes.value.data
            : empRes.value?.data?.data || [];
          totalHeadcount = empList.length;
          monthlyPayroll = empList.reduce(
            (acc: number, item: any) => acc + (parseFloat(item.salary) || 0),
            0
          );
        }

        let outletsCount = 0;
        if (outletRes.status === 'fulfilled') {
          const outletList = Array.isArray(outletRes.value)
            ? outletRes.value
            : outletRes.value?.data || [];
          outletsCount = outletList.length;
        }

        let clockedInCount = 0;
        let attendanceRate: number | null = null;
        if (shiftRes.status === 'fulfilled' && shiftRes.value?.data) {
          const openShifts =
            shiftRes.value.data.open_shifts_count ?? shiftRes.value.data.active_shifts;
          if (openShifts !== undefined && openShifts !== null) {
            clockedInCount = parseInt(String(openShifts), 10) || 0;
            attendanceRate =
              totalHeadcount > 0
                ? Math.min(100, Math.round((clockedInCount / totalHeadcount) * 100))
                : 0;
          }
        }

        const pendingLeaves =
          leaveRes.status === 'fulfilled' && Array.isArray(leaveRes.value?.data)
            ? leaveRes.value.data.length
            : null;

        setMetrics({
          totalHeadcount,
          outletsCount,
          monthlyPayroll,
          attendanceRate,
          clockedInCount,
          pendingLeaves,
        });
      } catch (err) {
        console.error('Failed to load HRM KPI cards:', err);
      } finally {
        setLoading(false);
      }
    }

    loadHrmKpis();
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-900 px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_8px_rgba(15,23,42,0.03)] animate-pulse flex items-center justify-between gap-2"
          >
            <div className="space-y-1.5 flex-1">
              <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded w-20" />
              <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded w-16" />
              <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded w-28" />
            </div>
            <div className="w-8 h-8 bg-slate-100 dark:bg-slate-800 rounded-xl shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  const cards = [
    {
      title: translateText('Total Active Headcount'),
      value: `${metrics.totalHeadcount} ${translateText('Staff')}`,
      subtitle: `${translateText('Across')} ${metrics.outletsCount || 1} ${translateText(
        metrics.outletsCount === 1 ? 'Store Outlet' : 'Store Outlets'
      )}`,
      icon: Users,
      glow: 'bg-blue-500/10',
      badge: 'from-blue-600 to-indigo-500 shadow-blue-500/25',
      subColor: 'text-blue-600 dark:text-blue-400',
    },
    {
      title: translateText("Today's Attendance Rate"),
      value: metrics.attendanceRate !== null ? `${metrics.attendanceRate}%` : '—',
      subtitle: `${metrics.clockedInCount} ${translateText(
        metrics.clockedInCount === 1 ? 'Active Shift Register' : 'Active Shift Registers'
      )}`,
      icon: Clock,
      glow: 'bg-emerald-500/10',
      badge: 'from-emerald-500 to-teal-500 shadow-emerald-500/25',
      subColor: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      title: translateText('Pending Leave Approvals'),
      value:
        metrics.pendingLeaves !== null
          ? `${metrics.pendingLeaves} ${translateText('Requests')}`
          : '—',
      subtitle:
        metrics.pendingLeaves === 0
          ? translateText('All leave requests reviewed')
          : translateText('Awaiting manager approval'),
      icon: Calendar,
      glow: 'bg-amber-500/10',
      badge: 'from-amber-500 to-orange-500 shadow-amber-500/25',
      subColor: 'text-amber-600 dark:text-amber-400',
    },
    {
      title: translateText('Estimated Monthly Payroll'),
      value: `$${metrics.monthlyPayroll.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      subtitle: translateText('Active Staff Base Salaries'),
      icon: DollarSign,
      glow: 'bg-rose-500/10',
      badge: 'from-rose-500 to-pink-500 shadow-rose-500/25',
      subColor: 'text-rose-600 dark:text-rose-400',
    },
  ];

  const cardClass =
    'group relative overflow-hidden bg-white dark:bg-slate-900 px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-shadow flex items-center justify-between gap-2.5';

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
      {cards.map((c, idx) => {
        const IconComp = c.icon;
        return (
          <motion.div
            key={idx}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: idx * 0.04 }}
            whileHover={prefersReducedMotion ? undefined : { y: -3 }}
            className={cardClass}
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full ${c.glow} blur-xl opacity-70 group-hover:opacity-100 group-hover:scale-125 transition-all duration-300`}
            />
            <div className="min-w-0 relative z-10">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                {c.title}
              </p>
              <p className="text-lg font-black tracking-tight text-slate-900 dark:text-slate-100 tabular-nums leading-snug truncate">
                {c.value}
              </p>
              <p className={`text-[10px] font-semibold truncate ${c.subColor}`}>{c.subtitle}</p>
            </div>
            <div
              className={`relative z-10 w-8 h-8 rounded-xl bg-gradient-to-br ${c.badge} text-white shadow-sm flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3`}
            >
              <IconComp className="w-4 h-4" />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
