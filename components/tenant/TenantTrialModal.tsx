/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: SuperAdmin Frontend Part B - FE #8 Trial Period Extender & VIP Pass Modal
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

  if (!isOpen || !tenant) return null;

  const handleClose = () => {
    if (submitting) return;
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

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
      toast.success(
        res?.message ||
          translateText('Trial period updated successfully.')
      );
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

  const formattedCurrentTrial = tenant.trial_ends_at
    ? new Date(tenant.trial_ends_at).toLocaleDateString()
    : translateText('No active trial date');

  return (
    <Portal>
      <AnimatePresence>
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 cb-modal-backdrop font-sans"
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200/80 w-full max-w-lg overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/70">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-brand-subtle text-brand border border-brand-border/60 flex items-center justify-center shrink-0">
                  <CalendarClock className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-slate-900 truncate">
                    {translateText('Trial Period Extender & VIP Pass')}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium truncate">
                    {translateText('Extend workspace access with audited memo')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                disabled={submitting}
                aria-label={translateText('Close modal')}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
              {/* Target Tenant Summary */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Building2 className="w-4 h-4 text-brand shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">{tenant.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono truncate">
                      {tenant.company_code} · {tenant.slug}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {translateText('Current Trial End')}
                  </div>
                  <div className="font-mono font-bold text-slate-800">{formattedCurrentTrial}</div>
                </div>
              </div>

              {/* Quick-Select Buttons */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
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
                            ? 'bg-brand text-white border-brand shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-brand/50 hover:bg-brand-subtle/40'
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
                  <label htmlFor="trial-custom-date" className="text-xs font-bold text-slate-700">
                    {translateText('Or Custom Future Date')}
                  </label>
                  {mode === 'date' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-subtle text-brand border border-brand-border/60">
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
                  className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand/40 ${
                    mode === 'date'
                      ? 'border-brand bg-brand-subtle/20'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                />
              </div>

              {/* Projected Expiration Preview */}
              {projectedEndDate && (
                <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-800 flex items-center justify-between gap-2">
                  <span className="font-semibold">{translateText('New Trial Expiration')}</span>
                  <span className="font-mono font-extrabold">
                    {projectedEndDate.toLocaleDateString()}
                  </span>
                </div>
              )}

              {/* Mandatory Reason Memo */}
              <div className="space-y-1.5">
                <label htmlFor="trial-reason-memo" className="block text-xs font-bold text-slate-700">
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
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand/40 resize-none"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>{translateText('Minimum 5 characters required')}</span>
                  <span className="font-mono">{reason.trim().length}/5</span>
                </div>
              </div>

              {error && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Footer */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={submitting}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-xs text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {translateText('Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold text-xs shadow-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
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
      </AnimatePresence>
    </Portal>
  );
}
