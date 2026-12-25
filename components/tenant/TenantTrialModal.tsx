/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Tenant Action modals to match unique.md with Dark Mode & EN/KM
 */

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarClock, X, Sparkles, Loader2, Building2, AlertCircle } from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation, useToast } from '@/components/common';
import { extendTenantTrialApi } from '@/lib/api/superAdminSuite';
import { Tenant } from './types';

interface TenantTrialModalProps {
  tenant: Tenant | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated: () => Promise<void> | void;
}

const QUICK_DAY_OPTIONS = [14, 30, 60] as const;

function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function TenantTrialModal({
  tenant,
  isOpen,
  onClose,
  onUpdated,
}: TenantTrialModalProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [mode, setMode] = useState<'days' | 'date'>('days');
  const [selectedDays, setSelectedDays] = useState<number>(14);
  const [customDate, setCustomDate] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const minFutureDate = useMemo(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return toDateInputValue(tomorrow);
  }, []);

  useEffect(() => {
    if (isOpen && tenant) {
      setMode('days');
      setSelectedDays(14);
      setCustomDate('');
      setReason('');
      setError('');
      setSubmitting(false);
    }
  }, [isOpen, tenant?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, submitting, onClose]);

  const projectedEndDate = useMemo(() => {
    if (!tenant) return null;
    if (mode === 'date') {
      if (!customDate) return null;
      const parsed = new Date(`${customDate}T23:59:59`);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    const now = new Date();
    const currentEnd = tenant.trial_ends_at ? new Date(tenant.trial_ends_at) : null;
    const base =
      currentEnd && !Number.isNaN(currentEnd.getTime()) && currentEnd.getTime() > now.getTime()
        ? new Date(currentEnd)
        : now;
    base.setDate(base.getDate() + selectedDays);
    return base;
  }, [mode, selectedDays, customDate, tenant]);

  const handleClose = () => {
    if (submitting) return;
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant || submitting) return;

    const trimmedReason = reason.trim();
    if (trimmedReason.length < 5) {
      setError(translateText('Internal reason memo must be at least 5 characters.'));
      return;
    }

    if (mode === 'date') {
      if (!customDate || customDate < minFutureDate) {
        setError(translateText('Please choose a future trial end date.'));
        return;
      }
    }

    setSubmitting(true);
    setError('');
    try {
      const payload =
        mode === 'days'
          ? { days: selectedDays, reason: trimmedReason }
          : { trial_ends_at: customDate, reason: trimmedReason };

      const res = (await extendTenantTrialApi(tenant.id, payload)) as { message?: string } | null;
      toast.success(res?.message || translateText('Trial period updated successfully.'));
      await onUpdated();
      onClose();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : translateText('Failed to extend tenant trial period.');
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const formattedCurrentTrial = tenant?.trial_ends_at
    ? new Date(tenant.trial_ends_at).toLocaleDateString()
    : translateText('No active trial date');

  return (
    <Portal>
      <AnimatePresence>
        {isOpen && tenant && (
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] font-sans"
            onClick={handleClose}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#0F172A] rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-800 w-full max-w-lg overflow-hidden"
            >
              {/* Executive Header */}
              <div className="relative overflow-hidden px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 bg-white dark:bg-[#111827]">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.09),transparent_60%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.16),transparent_65%)]" />
                <div className="relative flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm shadow-amber-500/25 flex items-center justify-center shrink-0">
                    <CalendarClock className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-50 truncate">
                      {translateText('Trial Period Extender & VIP Pass')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
                      {translateText('Extend workspace access with audited memo')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={submitting}
                  aria-label={translateText('Close modal')}
                  className="relative p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
                {/* Target Tenant Summary */}
                <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#111827] border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-slate-50 truncate">
                        {tenant.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                        {tenant.company_code} · {tenant.slug}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      {translateText('Current Trial End')}
                    </div>
                    <div className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      {formattedCurrentTrial}
                    </div>
                  </div>
                </div>

                {/* Quick-Select Buttons */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    {translateText('Quick Extension Duration')}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {QUICK_DAY_OPTIONS.map((days) => {
                      const active = mode === 'days' && selectedDays === days;
                      return (
                        <button
                          key={days}
                          type="button"
                          onClick={() => {
                            setMode('days');
                            setSelectedDays(days);
                            setError('');
                          }}
                          className={`px-3 py-2.5 rounded-xl border text-xs font-extrabold transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                            active
                              ? 'bg-blue-600 text-white border-blue-600 shadow-xs shadow-blue-600/25'
                              : 'bg-slate-50/80 dark:bg-[#111827] text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{translateText(`+${days} Days`)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Future Date */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="trial-custom-date"
                      className="text-xs font-bold text-slate-700 dark:text-slate-200"
                    >
                      {translateText('Or Custom Future Date')}
                    </label>
                    {mode === 'date' && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300">
                        {translateText('Custom Date Active')}
                      </span>
                    )}
                  </div>
                  <input
                    id="trial-custom-date"
                    type="date"
                    min={minFutureDate}
                    value={customDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomDate(val);
                      setMode(val ? 'date' : 'days');
                      setError('');
                    }}
                    className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40 ${
                      mode === 'date'
                        ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-500/10'
                        : 'border-slate-200/80 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/70'
                    }`}
                  />
                </div>

                {/* Projected Expiration Preview */}
                {projectedEndDate && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2">
                    <span className="font-semibold">{translateText('New Trial Expiration')}</span>
                    <span className="font-mono font-extrabold">
                      {projectedEndDate.toLocaleDateString()}
                    </span>
                  </div>
                )}

                {/* Mandatory Reason Memo */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="trial-reason-memo"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    {translateText('Internal Reason Memo')}{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="trial-reason-memo"
                    required
                    minLength={5}
                    rows={3}
                    value={reason}
                    onChange={(e) => {
                      setReason(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder={translateText(
                      'e.g. VIP pilot extension approved for enterprise POS rollout evaluation'
                    )}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-none"
                  />
                  <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                    <span>{translateText('Minimum 5 characters required')}</span>
                    <span className="font-mono">{reason.trim().length}/5</span>
                  </div>
                </div>

                {error && (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-semibold flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Footer */}
                <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={submitting}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold text-xs text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {translateText('Cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-blue-600/25 transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CalendarClock className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {submitting
                        ? translateText('Updating...')
                        : translateText('Apply Trial Extension')}
                    </span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
