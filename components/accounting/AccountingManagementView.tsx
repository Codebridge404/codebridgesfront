/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Financial Suite Redesign
 */

'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { AccountingTabPanels } from './dashboard';
import { Landmark, Sparkles, Plus, Loader2 } from 'lucide-react';
import {
  getBankAccountsApi,
  getExpensesApi,
  getIncomesApi,
  getReconciliationExceptionsApi,
  getUsersApi,
} from '@/lib/api';
import { AddBankAccountModal } from './modals/AddBankAccountModal';
import { AddIncomeExpenseModal } from './modals/AddIncomeExpenseModal';
import { useTranslation } from '@/components/common';

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function AccountingManagementViewContent({ initialTab }: { initialTab?: string } = {}) {
  const { translateText } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const searchParams = useSearchParams();
  const currentTab = initialTab || searchParams?.get('tab') || 'overview';

  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);

  const [reconciliationStats, setReconciliationStats] = useState({
    resolved: 0,
    pending: 0,
    discrepancy: 0,
  });
  const [loadingRecon, setLoadingRecon] = useState(true);
  const [journalVouchersCount, setJournalVouchersCount] = useState(0);

  const [staffCounts, setStaffCounts] = useState({
    accountants: 0,
    clerks: 0,
    auditors: 0,
  });
  const [loadingStaff, setLoadingStaff] = useState(true);
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Modals
  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [isEntryModalOpen, setIsEntryModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'expense' | 'income'>('expense');

  const loadData = async () => {
    try {
      setLoadingAccounts(true);
      const [bankRes, reconRes, expRes, incRes, usersRes] = await Promise.allSettled([
        getBankAccountsApi(),
        getReconciliationExceptionsApi(),
        getExpensesApi(),
        getIncomesApi(),
        getUsersApi(),
      ]);

      if (bankRes.status === 'fulfilled') {
        const list = Array.isArray(bankRes.value)
          ? bankRes.value
          : bankRes.value?.data || [];
        setBankAccounts(list);
      }

      if (reconRes.status === 'fulfilled' && reconRes.value) {
        const d = reconRes.value;
        setReconciliationStats({
          resolved: Number(d.resolved_count ?? d.matched ?? 0),
          pending: Number(d.pending_count ?? d.unresolved ?? 0),
          discrepancy: Number(d.variance_total ?? d.discrepancy ?? 0.0),
        });
      }

      let count = 0;
      if (expRes.status === 'fulfilled') {
        const expList = Array.isArray(expRes.value) ? expRes.value : expRes.value?.data || [];
        count += expList.length;
      }
      if (incRes.status === 'fulfilled') {
        const incList = Array.isArray(incRes.value) ? incRes.value : incRes.value?.data || [];
        count += incList.length;
      }
      setJournalVouchersCount(count);

      if (usersRes.status === 'fulfilled') {
        const uList = Array.isArray(usersRes.value) ? usersRes.value : usersRes.value?.data || [];
        let accountants = 0;
        let clerks = 0;
        let auditors = 0;

        uList.forEach((u: any) => {
          const r = (u.role || u.role_name || '').toLowerCase();
          if (r.includes('accountant') || r.includes('finance') || r.includes('cfo')) accountants++;
          else if (r.includes('clerk') || r.includes('cashier')) clerks++;
          else if (r.includes('audit') || r.includes('admin') || r.includes('director')) auditors++;
        });

        setStaffCounts({
          accountants,
          clerks,
          auditors,
        });
      }
    } catch (err) {
      console.error('Failed to load accounting overview metrics:', err);
    } finally {
      setLoadingAccounts(false);
      setLoadingRecon(false);
      setLoadingStaff(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentTab]);

  return (
    <div className="space-y-4 w-full font-sans pb-6 text-slate-900 dark:text-slate-100 select-none">
      {/* 1. Executive Header */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: SMOOTH_EASE }}
        className="relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl px-5 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col xl:flex-row xl:items-center justify-between gap-4"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 right-12 w-56 h-56 rounded-full bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08] blur-3xl"
        />

        <div className="flex items-center gap-3.5 min-w-0 relative z-10">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/20 flex items-center justify-center shrink-0">
            <Landmark className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-slate-100">
                {translateText('Accounting & Financial Operations')}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                <Sparkles className="w-3 h-3" />
                <span>{translateText('Double-Entry Ledgers & Cash Flow')}</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed mt-0.5">
              {translateText(
                'Double-entry general ledger, Accounts Receivable (AR), Accounts Payable (AP), bank reconciliations, and P&L statements.'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 relative z-10 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => {
              setModalType('expense');
              setIsEntryModalOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-[0.98]"
          >
            <Plus className="w-3.5 h-3.5 text-rose-500" />
            <span>{translateText('Record Expense')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setModalType('income');
              setIsEntryModalOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-[0.98]"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{translateText('Record Income')}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsBankModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold text-xs shadow-sm shadow-brand/20 transition-all flex items-center gap-1.5 cursor-pointer active:scale-[0.98]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{translateText('Add Bank Account')}</span>
          </button>
        </div>
      </motion.div>

      {/* 2. Tab Panel Rendering */}
      <AccountingTabPanels
        currentTab={currentTab}
        bankAccounts={bankAccounts}
        loadingAccounts={loadingAccounts}
        reconciliationStats={reconciliationStats}
        loadingRecon={loadingRecon}
        journalVouchersCount={journalVouchersCount}
        staffCounts={staffCounts}
        loadingStaff={loadingStaff}
        settingsSaved={settingsSaved}
        setSettingsSaved={setSettingsSaved}
      />

      {/* Modals */}
      <AddBankAccountModal
        isOpen={isBankModalOpen}
        onClose={() => setIsBankModalOpen(false)}
        onSuccess={loadData}
      />

      <AddIncomeExpenseModal
        isOpen={isEntryModalOpen}
        defaultType={modalType}
        onClose={() => setIsEntryModalOpen(false)}
        onSuccess={loadData}
      />
    </div>
  );
}

function AccountingLoadingFallback() {
  const { translateText } = useTranslation();
  return (
    <div className="p-8 text-center text-xs text-slate-400 dark:text-slate-500 font-bold flex items-center justify-center gap-2">
      <Loader2 className="w-4 h-4 animate-spin text-brand" />
      <span>{translateText('Loading financial ledger...')}</span>
    </div>
  );
}

export function AccountingManagementView(props: { initialTab?: string } = {}) {
  return (
    <Suspense fallback={<AccountingLoadingFallback />}>
      <AccountingManagementViewContent {...props} />
    </Suspense>
  );
}

export default AccountingManagementView;
