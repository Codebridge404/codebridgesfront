/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import { getHrmStatutoryReportApi, openAuthenticatedBlobUrl } from '@/lib/api/hrm';
import { useToast, useTranslation } from '@/components/common';

export function HrmStatutoryReportsView() {
  const toast = useToast();
  const { translateText } = useTranslation();
  const [year, setYear] = useState(new Date().getFullYear());
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getHrmStatutoryReportApi(year)
      .then((res) => setReport(res?.data || null))
      .catch(() => setReport(null))
      .finally(() => setLoading(false));
  }, [year]);

  return (
    <div className="space-y-4 text-slate-900 dark:text-slate-100">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-2 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-brand" />
          <h2 className="text-sm font-black text-slate-900 dark:text-slate-100">
            {translateText('Statutory Compliance (NSSF & Tax on Salary)')}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="w-24 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-mono font-bold"
          />
          <button
            type="button"
            onClick={() =>
              openAuthenticatedBlobUrl(
                `/hrm/reports/statutory/csv?year=${year}`,
                `hrm-statutory-${year}.csv`
              ).catch((e) => toast.error(e.message))
            }
            className="px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> {translateText('Export CSV')}
          </button>
        </div>
      </div>

      {loading || !report ? (
        <div className="py-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 font-semibold">
          {loading
            ? translateText('Loading statutory report...')
            : translateText('No statutory data available.')}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
            {[
              {
                label: 'Active Headcount',
                value: String(report.active_headcount),
                sub: `${report.turnover_rate_pct}% ${translateText('turnover')}`,
              },
              {
                label: 'Total Gross Pay',
                value: `$${Number(report.total_gross).toFixed(2)}`,
                sub: `${translateText('Year')} ${year}`,
              },
              {
                label: 'NSSF (Employee)',
                value: `$${Number(report.total_nssf_employee).toFixed(2)}`,
                sub: translateText('Withheld'),
              },
              {
                label: 'NSSF (Employer)',
                value: `$${Number(report.total_nssf_employer).toFixed(2)}`,
                sub: translateText('Company share'),
              },
              {
                label: 'Salary Tax (ToS)',
                value: `$${Number(report.total_salary_tax).toFixed(2)}`,
                sub: translateText('GDT filing'),
              },
            ].map((k) => (
              <div
                key={k.label}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]"
              >
                <div className="text-[11px] font-black uppercase text-slate-500 dark:text-slate-400 truncate">
                  {translateText(k.label)}
                </div>
                <div className="text-lg font-black text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-1">
                  {k.value}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{k.sub}</div>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-2.5">{translateText('Payroll Run')}</th>
                    <th className="px-4 py-2.5">{translateText('Period')}</th>
                    <th className="px-4 py-2.5">{translateText('Staff')}</th>
                    <th className="px-4 py-2.5">{translateText('Gross')}</th>
                    <th className="px-4 py-2.5">{translateText('Employer NSSF')}</th>
                    <th className="px-4 py-2.5">{translateText('Net Pay')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(report.monthly_runs || []).map((r: any) => (
                    <tr
                      key={r.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-slate-100">
                        {r.label}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-500 dark:text-slate-400">
                        {r.period_start}
                      </td>
                      <td className="px-4 py-2.5 font-bold">{r.employee_count}</td>
                      <td className="px-4 py-2.5 font-mono">
                        ${Number(r.total_gross).toFixed(2)}
                      </td>
                      <td className="px-4 py-2.5 font-mono">
                        ${Number(r.total_nssf_employer).toFixed(2)}
                      </td>
                      <td className="px-4 py-2.5 font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        ${Number(r.total_net).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
