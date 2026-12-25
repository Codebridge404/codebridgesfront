/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign ReconciliationResolveModal to match unique.md with Dark Mode & EN/KM
 */

'use client';

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, X, Loader2 } from 'lucide-react';
import { ReconciliationException } from './types';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';

interface ReconciliationResolveModalProps {
  selectedException: ReconciliationException | null;
  resolutionNotes: string;
  setResolutionNotes: (notes: string) => void;
  resolving: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function ReconciliationResolveModal({
  selectedException,
  resolutionNotes,
  setResolutionNotes,
  resolving,
  onClose,
  onSubmit,
}: ReconciliationResolveModalProps) {
  const { translateText } = useTranslation();

  useEffect(() => {
    if (!selectedException) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !resolving) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedException, resolving, onClose]);

  return (
    <Portal>
      <AnimatePresence>
        {selectedException && (
          <div
            onClick={() => !resolving && onClose()}
            className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 font-sans"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white dark:bg-[#0F172A] rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden"
            >
              {/* Header */}
              <div className="relative overflow-hidden px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-center justify-between gap-3">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.09),transparent_60%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.16),transparent_65%)]" />
                <div className="relative flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm shadow-emerald-600/25 shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h3 className="font-black text-sm text-slate-900 dark:text-slate-50 truncate">
                    {translateText('Resolve Discrepancy Item')}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => !resolving && onClose()}
                  disabled={resolving}
                  aria-label={translateText('Close modal')}
                  className="relative p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="p-3.5 bg-slate-50/80 dark:bg-[#111827] border border-slate-200/70 dark:border-slate-800 rounded-xl text-xs space-y-1.5 font-mono">
                  <p className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">{translateText('Ref:')}</span>
                    <span className="font-bold text-slate-900 dark:text-slate-50">
                      {selectedException.merchant_reference}
                    </span>
                  </p>
                  <p className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">
                      {translateText('Discrepancy:')}
                    </span>
                    <span className="font-extrabold text-rose-600 dark:text-rose-400">
                      ${Number(selectedException.discrepancy_amount).toFixed(2)}
                    </span>
                  </p>
                  <p className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">{translateText('Type:')}</span>
                    <span className="font-bold text-amber-700 dark:text-amber-300 uppercase">
                      {selectedException.exception_type.replace(/_/g, ' ')}
                    </span>
                  </p>
                </div>

                <form onSubmit={onSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                      {translateText('Accountant Resolution Notes *')}
                    </label>
                    <textarea
                      required
                      rows={3}
                      placeholder={translateText(
                        'Enter audit notes (e.g. Verified with bank statement #BS-902, amount adjusted)...'
                      )}
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      className="w-full p-3 bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-none"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={onClose}
                      disabled={resolving}
                      className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {translateText('Cancel')}
                    </button>
                    <button
                      type="submit"
                      disabled={resolving}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-emerald-600/25 transition-all inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {resolving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>
                        {resolving
                          ? translateText('Submitting...')
                          : translateText('Confirm & Clear Discrepancy')}
                      </span>
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
