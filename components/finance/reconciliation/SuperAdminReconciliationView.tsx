/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Payments Reconciliation view to match unique.md with Dark Mode & EN/KM
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  FileCheck2,
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  RefreshCw,
  Search,
  Zap,
  Sparkles,
  X,
} from 'lucide-react';
import {
  runReconciliationApi,
  getReconciliationExceptionsApi,
  resolveReconciliationExceptionApi,
  classifyReconciliationApi,
} from '@/lib/api';
import { ReconciliationException, ReconciliationSummary } from './types';
import { ReconciliationResolveModal } from './ReconciliationResolveModal';
import { useTranslation, useToast } from '@/components/common';

export function SuperAdminReconciliationView() {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [runningBatch, setRunningBatch] = useState(false);
  const [classifying, setClassifying] = useState(false);
  const [exceptions, setExceptions] = useState<ReconciliationException[]>([]);
  const [summary, setSummary] = useState<ReconciliationSummary>({
    pending_count: 0,
    resolved_count: 0,
    total_pending_discrepancy: 0,
  });

  const [statusFilter, setStatusFilter] = useState('pending');
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedException, setSelectedException] = useState<ReconciliationException | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [resolving, setResolving] = useState(false);

  const loadReconciliationData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getReconciliationExceptionsApi(statusFilter, typeFilter);
      setExceptions(res.data?.exceptions || []);
      setSummary(
        res.data?.summary || {
          pending_count: 0,
          resolved_count: 0,
          total_pending_discrepancy: 0,
        }
      );
    } catch (err) {
      console.error('Failed to load reconciliation data:', err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter]);

  useEffect(() => {
    loadReconciliationData();
  }, [loadReconciliationData]);

  const handleRunAutoClassification = async () => {
    try {
      setClassifying(true);
      const res = await classifyReconciliationApi();
      await loadReconciliationData();
      toast.success(
        res?.message ||
          translateText(
            'Auto-classification complete: discrepancies categorized into amount, fee, and missing status.'
          )
      );
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to auto-classify exceptions.'));
    } finally {
      setClassifying(false);
    }
  };

  const handleRunBatchAudit = async () => {
    try {
      setRunningBatch(true);
      await runReconciliationApi();
      await loadReconciliationData();
      toast.success(translateText('Batch reconciliation audit completed.'));
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to run batch audit.'));
    } finally {
      setRunningBatch(false);
    }
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedException?.id || !resolutionNotes.trim()) return;

    try {
      setResolving(true);
      await resolveReconciliationExceptionApi(selectedException.id, {
        status: 'resolved',
        notes: resolutionNotes.trim(),
      });
      toast.success(translateText('Discrepancy resolved and audited.'));
      setSelectedException(null);
      setResolutionNotes('');
      await loadReconciliationData();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to resolve exception.'));
    } finally {
      setResolving(false);
    }
  };

  const filteredExceptions = exceptions.filter((ex) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      ex.merchant_reference.toLowerCase().includes(q) ||
      ex.batch_code.toLowerCase().includes(q)
    );
  });

  const kpiCards = [
    {
      label: translateText('Pending Discrepancies'),
      value: summary.pending_count.toLocaleString(),
      sub: translateText('Requires accountant investigation'),
      icon: AlertTriangle,
      gradient: 'from-amber-500 to-orange-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.22),transparent_65%)]',
      pill: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
    },
    {
      label: translateText('Total Pending Discrepancy Value'),
      value: `$${Number(summary.total_pending_discrepancy || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      sub: translateText('Un-reconciled variance'),
      icon: DollarSign,
      gradient: 'from-rose-500 to-pink-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(244,63,94,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(244,63,94,0.22),transparent_65%)]',
      pill: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
    },
    {
      label: translateText('Resolved Exceptions'),
      value: summary.resolved_count.toLocaleString(),
      sub: translateText('Audited & cleared'),
      icon: CheckCircle2,
      gradient: 'from-emerald-500 to-teal-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_65%)]',
      pill: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    },
  ];

  return (
    <div className="space-y-3 w-full font-sans pb-8">
      {/* Compact Executive Header (no colored top strip) */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative overflow-hidden bg-white dark:bg-[#111827] px-5 py-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.07),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_60%)]" />
        <div className="relative flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/25">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
              {translateText('Payments')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-relaxed">
              {translateText(
                'Automated auditing of internal POS transactions against payment gateway settlement statements'
              )}
            </p>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadReconciliationData}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
            title={translateText('Refresh')}
          >
            <RefreshCw
              className={`w-4 h-4 text-blue-600 dark:text-blue-400 ${
                loading ? 'animate-spin' : ''
              }`}
            />
          </button>

          <button
            type="button"
            onClick={handleRunAutoClassification}
            disabled={classifying || runningBatch}
            className="px-3.5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-violet-600/20 transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className={`w-3.5 h-3.5 ${classifying ? 'animate-spin' : ''}`} />
            <span>
              {classifying
                ? translateText('Classifying...')
                : translateText('Auto-Classify Exceptions')}
            </span>
          </button>

          <button
            type="button"
            onClick={handleRunBatchAudit}
            disabled={runningBatch}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-blue-600/25 transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <Zap className={`w-3.5 h-3.5 ${runningBatch ? 'animate-spin' : ''}`} />
            <span>
              {runningBatch
                ? translateText('Running Audit...')
                : translateText('Run Batch Reconciliation Audit')}
            </span>
          </button>
        </div>
      </motion.div>

      {/* 3 Sleek Compact Animated KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: idx * 0.04 }}
              whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
              className="group relative overflow-hidden px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] transition-shadow select-none"
            >
              <div className={`pointer-events-none absolute inset-0 ${card.glow}`} />
              <div className="relative flex items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                    {card.label}
                  </span>
                  <div className="mt-0.5 flex items-baseline gap-2 flex-wrap">
                    <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 font-mono tabular-nums tracking-tight leading-none">
                      {card.value}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold truncate ${card.pill}`}>
                      {card.sub}
                    </span>
                  </div>
                </div>
                <div
                  className={`w-8 h-8 rounded-xl bg-gradient-to-br ${card.gradient} text-white flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Discrepancies Table Card */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        {/* Filters & Search */}
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex gap-1 bg-slate-100 dark:bg-slate-800/90 p-1 rounded-xl">
              {['pending', 'resolved', 'all'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer ${
                    statusFilter === st
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {translateText(st)}
                </button>
              ))}
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label={translateText('Exception Type')}
              className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/40 cursor-pointer"
            >
              <option value="all">{translateText('All Exception Types')}</option>
              <option value="amount_mismatch">{translateText('Amount Mismatch')}</option>
              <option value="fee_discrepancy">{translateText('Fee Discrepancy')}</option>
              <option value="missing_in_gateway">{translateText('Missing in Gateway')}</option>
              <option value="missing_in_pos">{translateText('Missing in POS')}</option>
            </select>
          </div>

          <div className="relative min-w-[230px] flex-1 sm:flex-initial sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={translateText('Search reference or batch code...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Exceptions Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/90 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 text-[10px] font-extrabold uppercase tracking-wider border-b border-slate-200/80 dark:border-slate-800 whitespace-nowrap">
                <th className="py-3 px-4">{translateText('Batch Code')}</th>
                <th className="py-3 px-4">{translateText('Merchant Ref')}</th>
                <th className="py-3 px-4">{translateText('Expected ($)')}</th>
                <th className="py-3 px-4">{translateText('Actual ($)')}</th>
                <th className="py-3 px-4">{translateText('Variance ($)')}</th>
                <th className="py-3 px-4">{translateText('Exception Type')}</th>
                <th className="py-3 px-4">{translateText('Status')}</th>
                <th className="py-3 px-4 text-right">{translateText('Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 dark:text-slate-400 font-bold">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-600 dark:border-blue-400 border-t-transparent rounded-full animate-spin" />
                      <span>{translateText('Loading reconciliation exceptions...')}</span>
                    </div>
                  </td>
                </tr>
              ) : filteredExceptions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 dark:text-slate-500 font-semibold">
                    {translateText('No reconciliation discrepancy records found matching filters.')}
                  </td>
                </tr>
              ) : (
                filteredExceptions.map((ex) => (
                  <tr
                    key={ex.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/45 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-slate-50">
                      {ex.batch_code}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                      {ex.merchant_reference}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-700 dark:text-slate-300">
                      ${Number(ex.expected_amount).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-700 dark:text-slate-300">
                      ${Number(ex.actual_amount).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-extrabold text-rose-600 dark:text-rose-400">
                      ${Number(ex.discrepancy_amount).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 uppercase">
                        {ex.exception_type.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          ex.status === 'resolved'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                        }`}
                      >
                        {translateText(ex.status)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {ex.status === 'pending' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedException(ex);
                            setResolutionNotes(ex.notes || '');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors shadow-xs cursor-pointer"
                        >
                          {translateText('Resolve Discrepancy')}
                        </button>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                          {translateText('Resolved')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ReconciliationResolveModal
        selectedException={selectedException}
        resolutionNotes={resolutionNotes}
        setResolutionNotes={setResolutionNotes}
        resolving={resolving}
        onClose={() => setSelectedException(null)}
        onSubmit={handleResolveSubmit}
      />
    </div>
  );
}
