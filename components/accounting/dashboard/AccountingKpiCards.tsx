/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Financial Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { animate, motion, useReducedMotion } from 'framer-motion';
import { DollarSign, ArrowDownLeft, ArrowUpRight, Wallet } from 'lucide-react';
import {
  getBankAccountsApi,
  getExpensesApi,
  getSalesReportApi,
  getPurchaseOrdersApi,
} from '@/lib/api';
import { useTranslation } from '@/components/common';

function AnimatedCurrency({ value }: { value: number }) {
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, value, {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(latest),
    });
    return () => controls.stop();
  }, [value, prefersReducedMotion]);

  const sign = display < 0 ? '-' : '';
  return (
    <>
      {sign}${Math.abs(display).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
    </>
  );
}

export function AccountingKpiCards() {
  const { translateText } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState({
    liquidCash: 0,
    accountsReceivable: 0,
    accountsPayable: 0,
    netProfit: 0,
    arCount: 0,
    apCount: 0,
    bankAccountsCount: 0,
  });

  useEffect(() => {
    async function loadKpiData() {
      try {
        setLoading(true);
        const [bankRes, expRes, salesRes, poRes] = await Promise.allSettled([
          getBankAccountsApi(),
          getExpensesApi(),
          getSalesReportApi(),
          getPurchaseOrdersApi(),
        ]);

        let liquidCash = 0;
        let bankAccountsCount = 0;
        if (bankRes.status === 'fulfilled') {
          const accounts = Array.isArray(bankRes.value) ? bankRes.value : bankRes.value?.data || [];
          bankAccountsCount = accounts.length;
          liquidCash = accounts.reduce(
            (acc: number, item: any) => acc + (parseFloat(item.balance || item.current_balance || '0') || 0),
            0
          );
        }

        let totalExpenses = 0;
        if (expRes.status === 'fulfilled') {
          const expList = Array.isArray(expRes.value) ? expRes.value : expRes.value?.data || [];
          totalExpenses = expList.reduce(
            (acc: number, item: any) => acc + (parseFloat(item.amount || '0') || 0),
            0
          );
        }

        let totalSales = 0;
        let uncollectedAr = 0;
        let arCount = 0;
        if (salesRes.status === 'fulfilled' && salesRes.value?.data) {
          const s = salesRes.value.data;
          totalSales = parseFloat(s.total_sales || s.revenue || '0') || 0;
          uncollectedAr = parseFloat(s.unpaid_amount || '0') || 0;
          arCount = parseInt(s.unpaid_orders_count || '0', 10) || 0;
        }

        let accountsPayable = 0;
        let apCount = 0;
        if (poRes.status === 'fulfilled') {
          const poList = Array.isArray(poRes.value) ? poRes.value : poRes.value?.data || [];
          const pendingPos = poList.filter((p: any) => p.status !== 'cancelled');
          apCount = pendingPos.length;
          accountsPayable = pendingPos.reduce(
            (acc: number, item: any) => acc + (parseFloat(item.total_cost || item.amount || '0') || 0),
            0
          );
        }

        const netProfit = totalSales - totalExpenses;

        setMetrics({
          liquidCash,
          accountsReceivable: uncollectedAr,
          accountsPayable,
          netProfit,
          arCount,
          apCount,
          bankAccountsCount,
        });
      } catch (err) {
        console.error('Failed to load accounting KPI metrics:', err);
      } finally {
        setLoading(false);
      }
    }

    loadKpiData();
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
              <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded w-24" />
              <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded w-20" />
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
      title: translateText('Total Liquid Cash'),
      value: metrics.liquidCash,
      subtitle: `${metrics.bankAccountsCount} ${translateText(metrics.bankAccountsCount === 1 ? 'Connected Bank Account' : 'Connected Bank Accounts')}`,
      icon: Wallet,
      glow: 'bg-emerald-500/10',
      badge: 'from-emerald-500 to-teal-600 shadow-emerald-600/20',
      subColor: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      title: translateText('Accounts Receivable (AR)'),
      value: metrics.accountsReceivable,
      subtitle: `${metrics.arCount} ${translateText(metrics.arCount === 1 ? 'Uncollected Order' : 'Uncollected Orders')}`,
      icon: ArrowDownLeft,
      glow: 'bg-brand/10',
      badge: 'from-brand to-blue-600 shadow-brand/20',
      subColor: 'text-blue-600 dark:text-blue-400',
    },
    {
      title: translateText('Accounts Payable (AP)'),
      value: metrics.accountsPayable,
      subtitle: `${metrics.apCount} ${translateText(metrics.apCount === 1 ? 'Active Purchase Order' : 'Active Purchase Orders')}`,
      icon: ArrowUpRight,
      glow: 'bg-amber-500/10',
      badge: 'from-amber-500 to-orange-500 shadow-amber-500/20',
      subColor: 'text-amber-600 dark:text-amber-400',
    },
    {
      title: translateText('Operating Net Profit (MTD)'),
      value: metrics.netProfit,
      subtitle: translateText(metrics.netProfit >= 0 ? 'Positive Operating Cash Flow' : 'Deficit / Overhead High'),
      icon: DollarSign,
      glow: metrics.netProfit >= 0 ? 'bg-indigo-500/10' : 'bg-rose-500/10',
      badge: metrics.netProfit >= 0 ? 'from-indigo-500 to-violet-600 shadow-indigo-500/20' : 'from-rose-500 to-red-600 shadow-rose-500/20',
      subColor: metrics.netProfit >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-rose-600 dark:text-rose-400',
    },
  ];

  const cardMotion = (index: number) => ({
    initial: prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.98 },
    animate: { opacity: 1, y: 0, scale: 1 },
    whileHover: prefersReducedMotion ? undefined : { y: -3 },
    whileTap: prefersReducedMotion ? undefined : { scale: 0.99 },
    transition: {
      type: 'spring' as const,
      stiffness: 360,
      damping: 26,
      delay: prefersReducedMotion ? 0 : index * 0.05,
    },
  });

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
      {cards.map((c, idx) => {
        const IconComp = c.icon;
        return (
          <motion.div
            key={idx}
            {...cardMotion(idx)}
            className="relative overflow-hidden bg-white dark:bg-slate-900 px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-[0_12px_26px_-10px_rgba(37,99,235,0.16)] dark:hover:shadow-[0_12px_26px_-10px_rgba(0,0,0,0.45)] transition-shadow flex items-center justify-between gap-2.5 select-none group cursor-default"
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full ${c.glow} blur-xl opacity-70 group-hover:opacity-100 group-hover:scale-125 transition-all duration-300`}
            />
            <div className="min-w-0 relative z-10">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                {c.title}
              </p>
              <p className="text-lg font-black tracking-tight text-slate-900 dark:text-slate-100 tabular-nums leading-snug">
                <AnimatedCurrency value={c.value} />
              </p>
              <p className={`text-[10px] font-semibold truncate ${c.subColor}`}>
                {c.subtitle}
              </p>
            </div>
            <div
              className={`w-8 h-8 rounded-xl bg-gradient-to-br ${c.badge} text-white shadow-sm flex items-center justify-center shrink-0 relative z-10 group-hover:scale-105 group-hover:-rotate-3 transition-transform duration-200`}
            >
              <IconComp className="w-4 h-4" />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
