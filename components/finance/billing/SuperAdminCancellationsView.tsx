'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  Monitor,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Store,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  getSuperAdminCancellationsApi,
  superAdminCancelSubscriptionApi,
  superAdminResumeSubscriptionApi,
  superAdminRestoreDefaultPlanApi,
  SuperAdminCancellationItem,
} from '@/lib/api/billing';
import { useToast, useTranslation } from '@/components/common';

export function SuperAdminCancellationsView() {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [items, setItems] = useState<SuperAdminCancellationItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'scheduled' | 'active' | 'cancelled'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Cancel confirmation modal state
  const [cancelTarget, setCancelTarget] = useState<SuperAdminCancellationItem | null>(null);
  const [cancelMode, setCancelMode] = useState<'period_end' | 'immediate'>('immediate');
  const [reason, setReason] = useState('admin_cancellation');
  const [feedback, setFeedback] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getSuperAdminCancellationsApi(filter);
      setItems(Array.isArray(res?.data) ? res.data : []);
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to load subscription cancellations.'));
    } finally {
      setLoading(false);
    }
  }, [filter, toast, translateText]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        (i.tenant_name || '').toLowerCase().includes(q) ||
        (i.tenant_code || '').toLowerCase().includes(q) ||
        (i.plan_name || '').toLowerCase().includes(q)
    );
  }, [items, search]);

  const scheduledCount = items.filter((i) => i.status === 'active' && i.cancel_at_period_end).length;
  const activeCount = items.filter((i) => i.status === 'active' && !i.cancel_at_period_end).length;
  const cancelledCount = items.filter((i) => i.status === 'cancelled').length;

  const openCancelModal = (item: SuperAdminCancellationItem, mode: 'period_end' | 'immediate') => {
    setCancelTarget(item);
    setCancelMode(mode);
    setReason(mode === 'immediate' ? 'immediate_admin_cancellation' : 'scheduled_end_of_period');
    setFeedback('');
    setConfirmed(false);
    setModalError(null);
  };

  const handleConfirmCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget) return;
    if (!confirmed) {
      setModalError(translateText('Please check the confirmation box before proceeding.'));
      return;
    }

    setSubmitting(true);
    setModalError(null);
    try {
      const res = await superAdminCancelSubscriptionApi(cancelTarget.uuid, {
        mode: cancelMode,
        reason: reason.trim() || 'admin_cancellation',
        feedback: feedback.trim() || undefined,
        confirm: true,
      });
      toast.success(res?.message || translateText('Subscription updated successfully.'));
      setCancelTarget(null);
      await loadData();
    } catch (err: any) {
      setModalError(err?.message || translateText('Failed to cancel subscription.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResume = async (item: SuperAdminCancellationItem) => {
    setBusyId(item.uuid);
    try {
      const res = await superAdminResumeSubscriptionApi(item.uuid);
      toast.success(res?.message || translateText('Scheduled cancellation reversed.'));
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || translateText('Unable to undo cancellation.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleRestoreDefault = async (item: SuperAdminCancellationItem) => {
    setBusyId(`restore-${item.tenant_id}`);
    try {
      const res = await superAdminRestoreDefaultPlanApi(
        item.tenant_id,
        'Super Admin manual default plan restoration'
      );
      toast.success(res?.message || translateText('Default plan quotas and entitlements restored.'));
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || translateText('Unable to restore default plan.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4 w-full font-sans pb-10">
      {/* Header */}
      <div className="bg-white dark:bg-[#111827] px-5 py-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-600 to-amber-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
              {translateText('Cancel Subscription Management')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              {translateText(
                'Manage end-of-period cancellations, execute immediate cancellations, undo scheduled stops, and restore default free quotas.'
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{translateText('Refresh')}</span>
        </button>
      </div>

      {/* KPI Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-amber-200/80 dark:border-amber-500/25 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              {translateText('Cancellation Scheduled')}
            </p>
            <p className="text-2xl font-black text-slate-900 dark:text-slate-50 mt-0.5">{scheduledCount}</p>
          </div>
          <Clock className="w-6 h-6 text-amber-500" />
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-emerald-200/80 dark:border-emerald-500/25 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              {translateText('Active Subscriptions')}
            </p>
            <p className="text-2xl font-black text-slate-900 dark:text-slate-50 mt-0.5">{activeCount}</p>
          </div>
          <CheckCircle2 className="w-6 h-6 text-emerald-500" />
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-rose-200/80 dark:border-rose-500/25 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300">
              {translateText('Cancelled Subscriptions')}
            </p>
            <p className="text-2xl font-black text-slate-900 dark:text-slate-50 mt-0.5">{cancelledCount}</p>
          </div>
          <XCircle className="w-6 h-6 text-rose-500" />
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-[#111827] px-4 py-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'scheduled', label: 'Scheduled' },
              { key: 'active', label: 'Active' },
              { key: 'cancelled', label: 'Cancelled' },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                filter === f.key
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {translateText(f.label)}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={translateText('Search organization or plan...')}
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {loading ? (
          <div className="p-12 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{translateText('Loading subscriptions...')}</span>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-12 text-center text-xs font-bold text-slate-500">
            {translateText('No subscriptions match this filter.')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-800 text-[10px] font-extrabold uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="p-3.5">{translateText('Organization')}</th>
                  <th className="p-3.5">{translateText('Subscription & Status')}</th>
                  <th className="p-3.5">{translateText('Access Ends / Cancelled')}</th>
                  <th className="p-3.5">{translateText('Live Quotas & Modules')}</th>
                  <th className="p-3.5 text-right">{translateText('Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredItems.map((item) => {
                  const isScheduled = item.status === 'active' && item.cancel_at_period_end;
                  const isActive = item.status === 'active' && !item.cancel_at_period_end;
                  const isCancelled = item.status === 'cancelled';

                  return (
                    <tr key={item.uuid || item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="p-3.5">
                        <p className="font-black text-slate-900 dark:text-slate-50">{item.tenant_name}</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                          {item.tenant_code || `#${item.tenant_id}`} · {item.client_tier}
                        </p>
                      </td>

                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {item.plan_name || 'Subscription'}
                          </span>
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase border ${
                              isScheduled
                                ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                                : isActive
                                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                                : 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
                            }`}
                          >
                            {isScheduled
                              ? translateText('Cancellation Scheduled')
                              : translateText(item.status)}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.currency} {Number(item.agreed_price || 0).toFixed(2)} / {item.billing_cycle}
                        </p>
                        {item.cancellation_reason && (
                          <p className="text-[10px] text-amber-700 dark:text-amber-300 mt-0.5">
                            {translateText('Reason')}: {item.cancellation_reason.replace(/_/g, ' ')}
                          </p>
                        )}
                      </td>

                      <td className="p-3.5 whitespace-nowrap">
                        {isCancelled && item.cancelled_at ? (
                          <span className="text-rose-600 dark:text-rose-400 font-bold">
                            {translateText('Cancelled')}: {new Date(item.cancelled_at).toLocaleDateString()}
                          </span>
                        ) : item.expires_at ? (
                          <span className={isScheduled ? 'text-amber-700 dark:text-amber-300 font-bold' : 'text-slate-600 dark:text-slate-300'}>
                            {isScheduled ? translateText('Access ends') : translateText('Expires')}:{' '}
                            {new Date(item.expires_at).toLocaleDateString()}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="p-3.5">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          <span className="inline-flex items-center gap-1" title="Stores">
                            <Store className="w-3 h-3 text-cyan-500" />
                            {item.outlets_used}/{item.max_outlets}
                          </span>
                          <span className="inline-flex items-center gap-1" title="Users">
                            <Users className="w-3 h-3 text-amber-500" />
                            {item.users_used}/{item.max_users}
                          </span>
                          <span className="inline-flex items-center gap-1" title="Registers">
                            <Monitor className="w-3 h-3 text-indigo-500" />
                            {item.max_registers}
                          </span>
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px]">
                            <Layers className="w-3 h-3" />
                            {item.licensed_modules_count} {translateText('Modules')}
                          </span>
                        </div>
                      </td>

                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                          {(isActive || isScheduled) && (
                            <button
                              type="button"
                              onClick={() => openCancelModal(item, 'immediate')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold cursor-pointer"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                              <span>{translateText('Cancel Immediately')}</span>
                            </button>
                          )}
                          {isActive && (
                            <button
                              type="button"
                              onClick={() => openCancelModal(item, 'period_end')}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 text-[11px] font-bold cursor-pointer"
                            >
                              {translateText('Cancel at Period End')}
                            </button>
                          )}
                          {isScheduled && (
                            <button
                              type="button"
                              disabled={busyId === item.uuid}
                              onClick={() => handleResume(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>{translateText('Undo Cancellation')}</span>
                            </button>
                          )}
                          {isCancelled && (
                            <button
                              type="button"
                              disabled={busyId === `restore-${item.tenant_id}`}
                              onClick={() => handleRestoreDefault(item)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer disabled:opacity-60"
                            >
                              {translateText('Restore Default Plan')}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {cancelTarget && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
          onClick={() => setCancelTarget(null)}
          role="dialog"
          aria-modal="true"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleConfirmCancel}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                <h3 className="text-base font-black text-slate-900 dark:text-slate-50">
                  {cancelMode === 'immediate'
                    ? translateText('Cancel Subscription Immediately?')
                    : translateText('Schedule End-of-Period Cancellation?')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-50/80 dark:bg-rose-500/10 border border-rose-200/80 dark:border-rose-500/25 text-xs space-y-1">
              <p className="font-black text-rose-900 dark:text-rose-200">
                {cancelTarget.tenant_name} — {cancelTarget.plan_name}
              </p>
              <p className="text-rose-800/90 dark:text-rose-300/90">
                {cancelMode === 'immediate'
                  ? translateText(
                      'Paid modules without other coverage will be disabled immediately, and workspace quotas will reset to the configured default free plan. Customer business data and payment receipts are preserved.'
                    )
                  : translateText(
                      'Paid access will continue until the expiration date, then cancel automatically without a grace period.'
                    )}
              </p>
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-bold">
                {modalError}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                {translateText('Reason')} *
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                {translateText('Admin Notes (Optional)')}
              </label>
              <textarea
                rows={2}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
              />
            </div>

            <label className="flex items-start gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 accent-rose-600"
              />
              <span>
                {cancelMode === 'immediate'
                  ? translateText('I confirm immediate cancellation, module revocation, and default plan quota restoration.')
                  : translateText('I confirm scheduling cancellation at the end of the billing period.')}
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
              >
                {translateText('Close')}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {cancelMode === 'immediate'
                    ? translateText('Confirm Immediate Cancellation')
                    : translateText('Confirm Scheduled Cancellation')}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
