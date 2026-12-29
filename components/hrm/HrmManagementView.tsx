/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { HrmTabPanels } from './dashboard';
import { useTranslation } from '@/components/common';
import { UserPlus, Briefcase, Building2 } from 'lucide-react';
import { getEmployeesApi, getUsersApi } from '@/lib/api';

function HrmManagementViewContent({ initialTab }: { initialTab?: string } = {}) {
  const { translateText } = useTranslation();
  const searchParams = useSearchParams();
  const currentTab = initialTab || searchParams?.get('tab') || 'overview';
  const [settingsSaved, setSettingsSaved] = useState(false);

  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [staffCount, setStaffCount] = useState(0);
  const [grossPayroll, setGrossPayroll] = useState(0);
  const [rolesCount, setRolesCount] = useState({
    directors: 0,
    managers: 0,
    staff: 0,
  });

  useEffect(() => {
    async function loadData() {
      try {
        setLoadingMetrics(true);
        const [empRes, usersRes] = await Promise.allSettled([
          getEmployeesApi(),
          getUsersApi(),
        ]);

        let count = 0;
        let salarySum = 0;
        if (empRes.status === 'fulfilled') {
          const empList = Array.isArray(empRes.value?.data)
            ? empRes.value.data
            : empRes.value?.data?.data || [];
          count = empList.length;
          salarySum = empList.reduce(
            (acc: number, item: any) => acc + (parseFloat(item.salary) || 0),
            0
          );
        }
        setStaffCount(count);
        setGrossPayroll(salarySum);

        if (usersRes.status === 'fulfilled') {
          const uList = Array.isArray(usersRes.value) ? usersRes.value : usersRes.value?.data || [];
          let directors = 0;
          let managers = 0;
          let staff = 0;

          uList.forEach((u: any) => {
            const r = (u.role || u.role_name || '').toLowerCase();
            if (r === 'customer' || r === 'client' || r === 'guest') return;
            if (r.includes('admin') || r.includes('director') || r.includes('owner')) directors++;
            else if (r.includes('manager') || r.includes('supervisor')) managers++;
            else if (
              r.includes('cashier') ||
              r.includes('clerk') ||
              r.includes('accountant') ||
              r.includes('staff')
            ) {
              staff++;
            }
          });

          setRolesCount({ directors, managers, staff });
        }
      } catch (err) {
        console.error('Failed to load HRM overview metrics:', err);
      } finally {
        setLoadingMetrics(false);
      }
    }

    loadData();
  }, [currentTab]);

  return (
    <div className="space-y-4 w-full font-sans pb-6 text-slate-900 dark:text-slate-100">
      {/* 1. Executive Header */}
      <div className="relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-rose-500/10 dark:bg-rose-500/15 blur-3xl"
        />
        <div className="flex items-start gap-3.5 relative z-10">
          <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/70 dark:border-rose-900/60 flex items-center justify-center shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-[11px] font-extrabold uppercase tracking-wider">
              <span>{translateText('Human Resource Management & Payroll')}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100">
              {translateText('HRM & Workforce Operations')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed max-w-2xl">
              {translateText(
                'Shift rostering, staff clock-in attendance records, leave approvals, salary disbursements, and employment compliance.'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 relative z-10 shrink-0">
          <Link
            href="/hrm/employees"
            className="px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-xs shadow-sm shadow-brand/20 transition-colors flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" />
            <span>{translateText('Add Employee')}</span>
          </Link>
          <Link
            href="/hrm/departments"
            className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition-colors flex items-center gap-2"
          >
            <Building2 className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>{translateText('Departments')}</span>
          </Link>
        </div>
      </div>

      {/* 2. Tab Panel Rendering */}
      <HrmTabPanels
        currentTab={currentTab}
        loadingMetrics={loadingMetrics}
        staffCount={staffCount}
        grossPayroll={grossPayroll}
        rolesCount={rolesCount}
        settingsSaved={settingsSaved}
        setSettingsSaved={setSettingsSaved}
      />
    </div>
  );
}

function HrmLoadingFallback() {
  const { translateText } = useTranslation();
  return (
    <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400 font-bold">
      {translateText('Loading HR & Workforce Suite...')}
    </div>
  );
}

export function HrmManagementView(props: { initialTab?: string } = {}) {
  return (
    <Suspense fallback={<HrmLoadingFallback />}>
      <HrmManagementViewContent {...props} />
    </Suspense>
  );
}
