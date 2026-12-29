/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Financial Suite Redesign
 */

'use client';

import React from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { Landmark, Plus, Sparkles } from 'lucide-react';
import {
  AccountingKpiCards,
  CashFlowTrajectoryCard,
  InvoicesArCard,
  BillsApCard,
} from '@/components/accounting/dashboard';
import { useTranslation } from '@/components/common';

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function AccountingDashboard() {
  const { translateText } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="space-y-4 w-full font-sans pb-6 text-slate-900 dark:text-slate-100">
      {/* 1. Executive Header */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: SMOOTH_EASE }}
        className="relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl px-5 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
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
                <span>{translateText('General Ledger & Financial Accounting')}</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed mt-0.5">
              {translateText(
                'Double-entry general ledger, Accounts Receivable (AR), Accounts Payable (AP), bank reconciliations, and P&L statements.'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 relative z-10">
          <Link
            href="/financial/bills"
            className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-all inline-flex items-center gap-1.5 active:scale-[0.98]"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{translateText('Record Expense')}</span>
          </Link>
          <Link
            href="/financial/invoices"
            className="px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold text-xs shadow-sm shadow-brand/20 transition-all inline-flex items-center gap-1.5 active:scale-[0.98]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{translateText('Record Income')}</span>
          </Link>
        </div>
      </motion.div>

      {/* 2. Financial KPI Cards */}
      <AccountingKpiCards />

      {/* 3. Cash Flow Trajectory */}
      <CashFlowTrajectoryCard />

      {/* 4. AR and AP Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <InvoicesArCard />
        <BillsApCard />
      </div>
    </div>
  );
}
