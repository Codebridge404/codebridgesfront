/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Financial Suite Redesign
 */

'use client';

import React from 'react';
import { Settings, CheckCircle2, Save } from 'lucide-react';
import { ExchangeRateToolsCard } from './ExchangeRateToolsCard';
import { useTranslation } from '@/components/common';

interface AccountingAccessTabProps {
  loadingStaff: boolean;
  staffCounts: { accountants: number; clerks: number; auditors: number };
}

export function AccountingAccessTab({ loadingStaff, staffCounts }: AccountingAccessTabProps) {
  const { translateText } = useTranslation();
  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
      <div className="pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100">
            {translateText('Accounting Access & RBAC')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText("Domain-scoped RBAC permissions (module_name = 'accounting')")}
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-brand-subtle dark:bg-brand/15 text-brand border border-brand/20">
          {translateText('Module Scoped')}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
          <h4 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
            {translateText('Chief Accountant / CFO')}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {translateText('Approve journal adjustments, lock fiscal periods, and generate tax filings.')}
          </p>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-brand-subtle dark:bg-brand/15 text-brand text-[10px] font-bold border border-brand/20">
            {loadingStaff ? '...' : `${staffCounts.accountants} ${translateText('Assigned')}`}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
          <h4 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
            {translateText('Accounts Clerk')}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {translateText('Record vendor bills, issue B2B tax invoices, and reconcile bank statements.')}
          </p>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
            {loadingStaff ? '...' : `${staffCounts.clerks} ${translateText('Assigned')}`}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
          <h4 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
            {translateText('Tax Auditor')}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {translateText('Read-only audit access to historical journals, vouchers, and VAT returns.')}
          </p>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-[10px] font-bold">
            {loadingStaff ? '...' : `${staffCounts.auditors} ${translateText('Assigned')}`}
          </span>
        </div>
      </div>
    </div>
  );
}

interface AccountingSettingsTabProps {
  settingsSaved: boolean;
  setSettingsSaved: (v: boolean) => void;
}

export function AccountingSettingsTab({ settingsSaved, setSettingsSaved }: AccountingSettingsTabProps) {
  const { translateText } = useTranslation();
  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-5">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Settings className="w-4 h-4 text-brand" />
            <span>{translateText('Setting')}</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText('Fiscal year start month, tax / VAT defaults, and multi-currency rounding')}
          </p>
        </div>
        {settingsSaved && (
          <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{translateText('Saved!')}</span>
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
          <label className="font-bold text-slate-700 dark:text-slate-300">
            {translateText('Fiscal Year Start')}
          </label>
          <select className="w-full mt-1 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold text-slate-800 dark:text-slate-100">
            <option value="1">{translateText('January 1st (Calendar Year)')}</option>
            <option value="4">{translateText('April 1st')}</option>
            <option value="7">{translateText('July 1st')}</option>
            <option value="10">{translateText('October 1st')}</option>
          </select>
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1">
          <label className="font-bold text-slate-700 dark:text-slate-300">
            {translateText('Default Currency & Rounding')}
          </label>
          <select className="w-full mt-1 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold text-slate-800 dark:text-slate-100">
            <option value="USD">{translateText('USD ($) - 2 Decimal Digits')}</option>
            <option value="KHR">{translateText('KHR (៛) - Whole Integer (No Cents)')}</option>
          </select>
        </div>
      </div>

      <div className="pt-2 flex justify-end">
        <button
          type="button"
          onClick={() => {
            setSettingsSaved(true);
            setTimeout(() => setSettingsSaved(false), 2500);
          }}
          className="px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover active:bg-brand-active text-white font-black text-xs shadow-md shadow-brand/20 transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{translateText('Save Configuration')}</span>
        </button>
      </div>

      <ExchangeRateToolsCard />
    </div>
  );
}
