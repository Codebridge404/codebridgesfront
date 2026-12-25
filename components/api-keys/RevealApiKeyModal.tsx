/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin API Keys view to match unique.md
 */

'use client';

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, AlertTriangle, Check, Copy, X } from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';

export interface NewKeyData {
  key: string;
  name: string;
  expires_at?: string;
}

interface RevealApiKeyModalProps {
  newKeyData: NewKeyData | null;
  onClose: () => void;
  copied: boolean;
  onCopy: (key: string) => void;
}

export function RevealApiKeyModal({
  newKeyData,
  onClose,
  copied,
  onCopy,
}: RevealApiKeyModalProps) {
  const { translateText } = useTranslation();

  useEffect(() => {
    if (!newKeyData) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [newKeyData, onClose]);

  return (
    <Portal>
      <AnimatePresence>
        {newKeyData && (
          <div
            onClick={onClose}
            className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 font-sans"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#0F172A] rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-800 max-w-lg w-full overflow-hidden"
            >
              {/* Header */}
              <div className="relative overflow-hidden px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-center justify-between gap-3">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.09),transparent_60%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.16),transparent_65%)]" />
                <div className="relative flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm shadow-emerald-600/25 shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-slate-900 dark:text-slate-50 truncate">
                      {translateText('API Key Created Successfully!')}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                      {newKeyData.name}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={translateText('Close modal')}
                  className="relative p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="p-3.5 bg-amber-50 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/30 rounded-xl flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200 font-medium leading-relaxed">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>{translateText('Save this key immediately.')}</strong>{' '}
                    {translateText(
                      'For security reasons, you will not be able to view this full secret key again after closing this window.'
                    )}
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider mb-1.5">
                    {translateText('Your Secret API Key')}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={newKeyData.key}
                      className="flex-1 px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700/80 rounded-xl text-xs font-mono font-bold text-slate-900 dark:text-slate-100 select-all focus:outline-none"
                    />
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => onCopy(newKeyData.key)}
                      className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-blue-600/25 transition-colors cursor-pointer shrink-0"
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      <span>{copied ? translateText('Copied!') : translateText('Copy')}</span>
                    </motion.button>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={onClose}
                    className="w-full py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs rounded-xl shadow-sm shadow-blue-600/25 transition-colors cursor-pointer"
                  >
                    {translateText('I Have Saved My Secret API Key')}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
