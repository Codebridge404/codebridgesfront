/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin API Keys view to match unique.md
 */

'use client';

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Key, X, Loader2 } from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';

interface CreateApiKeyModalProps {
  showCreateModal: boolean;
  onClose: () => void;
  keyName: string;
  setKeyName: (name: string) => void;
  expiryDays: string;
  setExpiryDays: (days: string) => void;
  selectedPermissions: string[];
  setSelectedPermissions: (perms: string[]) => void;
  onSubmit: (e: React.FormEvent) => void;
  creating: boolean;
}

export function CreateApiKeyModal({
  showCreateModal,
  onClose,
  keyName,
  setKeyName,
  expiryDays,
  setExpiryDays,
  selectedPermissions,
  setSelectedPermissions,
  onSubmit,
  creating,
}: CreateApiKeyModalProps) {
  const { translateText } = useTranslation();

  useEffect(() => {
    if (!showCreateModal) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !creating) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [showCreateModal, creating, onClose]);

  return (
    <Portal>
      <AnimatePresence>
        {showCreateModal && (
          <div
            onClick={() => !creating && onClose()}
            className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 font-sans"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#0F172A] rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-800 max-w-md w-full overflow-hidden"
            >
              {/* Header */}
              <div className="relative overflow-hidden px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-center justify-between gap-3">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.09),transparent_60%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.16),transparent_65%)]" />
                <div className="relative flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm shadow-blue-600/25 shrink-0">
                    <Key className="w-4.5 h-4.5" />
                  </div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-slate-50 truncate">
                    {translateText('Generate Merchant API Key')}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => !creating && onClose()}
                  disabled={creating}
                  aria-label={translateText('Close modal')}
                  className="relative p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={onSubmit} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    {translateText('Key Description / Client Name')}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={translateText('e.g. WooCommerce Sync, External Inventory Bot')}
                    value={keyName}
                    onChange={(e) => setKeyName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    {translateText('Expiration Period')}
                  </label>
                  <select
                    value={expiryDays}
                    onChange={(e) => setExpiryDays(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40 cursor-pointer"
                  >
                    <option value="30">{translateText('30 Days')}</option>
                    <option value="90">{translateText('90 Days (Recommended)')}</option>
                    <option value="365">{translateText('1 Year')}</option>
                    <option value="never">{translateText('Never Expire')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    {translateText('Permission Scopes')}
                  </label>
                  <div className="space-y-2 bg-slate-50/80 dark:bg-[#111827] p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs">
                    <label className="flex items-center gap-2.5 font-bold text-slate-900 dark:text-slate-100 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedPermissions.includes('*')}
                        onChange={(e) => setSelectedPermissions(e.target.checked ? ['*'] : [])}
                        className="rounded border-slate-300 dark:border-slate-600 text-[#2563EB] focus:ring-blue-500/40 cursor-pointer"
                      />
                      <span>{translateText('Full Access (All Microservices & Endpoints)')}</span>
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200/70 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={creating}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {translateText('Cancel')}
                  </button>
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.98 }}
                    disabled={creating}
                    className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs shadow-sm shadow-blue-600/25 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>
                      {creating
                        ? translateText('Generating...')
                        : translateText('Generate API Key')}
                    </span>
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
