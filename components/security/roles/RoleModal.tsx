/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign RoleModal to match unique.md with frosted backdrop, Dark Mode & EN/KM
 */

'use client';

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldCheck, Check, Sparkles, RefreshCw } from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';

interface PermissionItem {
  id: string;
  name: string;
  group: string;
  description: string;
}

interface RoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingRoleId: string | null;
  roleName: string;
  setRoleName: (name: string) => void;
  description: string;
  setDescription: (desc: string) => void;
  selectedPerms: string[];
  onTogglePerm: (id: string) => void;
  onSave: (e: React.FormEvent) => void;
  saving: boolean;
  groupedPermissions: Record<string, PermissionItem[]>;
}

export const RoleModal: React.FC<RoleModalProps> = ({
  isOpen,
  onClose,
  editingRoleId,
  roleName,
  setRoleName,
  description,
  setDescription,
  selectedPerms,
  onTogglePerm,
  onSave,
  saving,
  groupedPermissions,
}) => {
  const { translateText } = useTranslation();

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, saving, onClose]);

  return (
    <Portal>
      <AnimatePresence>
        {isOpen && (
          <div
            onClick={() => !saving && onClose()}
            className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 font-sans"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Header */}
              <div className="relative overflow-hidden px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-[#111827] shrink-0">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.08),transparent_60%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.14),transparent_65%)]" />
                <div className="relative flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/25 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </span>
                  <h3 className="font-black text-sm sm:text-base text-slate-900 dark:text-slate-50">
                    {editingRoleId
                      ? translateText('Edit Role Metadata & Scope')
                      : translateText('Create Custom Enterprise Role')}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => !saving && onClose()}
                  disabled={saving}
                  aria-label={translateText('Close modal')}
                  className="relative p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={onSave} className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase mb-1">
                    {translateText('Role Title / Name *')}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={translateText('e.g. Senior Shift Supervisor')}
                    value={roleName}
                    onChange={(e) => setRoleName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-semibold text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase mb-1">
                    {translateText('Role Description & Scope')}
                  </label>
                  <textarea
                    rows={2}
                    placeholder={translateText(
                      'Briefly describe what duties and department this role oversees...'
                    )}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase mb-2">
                    {translateText('Initial Permissions Grant')} ({selectedPerms.length}{' '}
                    {translateText('Selected')})
                  </label>
                  <div className="space-y-4 max-h-64 overflow-y-auto custom-scrollbar pr-1.5 border border-slate-200/70 dark:border-slate-800 rounded-xl p-3 bg-slate-50/60 dark:bg-[#111827]">
                    {Object.entries(groupedPermissions).map(([grp, pList]) => (
                      <div key={grp} className="space-y-1.5">
                        <h5 className="font-extrabold text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          {grp}
                        </h5>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {pList.map((p) => {
                            const isChecked = selectedPerms.includes(p.id);
                            return (
                              <button
                                type="button"
                                key={p.id}
                                onClick={() => onTogglePerm(p.id)}
                                className={`p-2.5 rounded-xl border text-left flex items-start justify-between gap-2 transition-all cursor-pointer ${
                                  isChecked
                                    ? 'bg-blue-50/80 dark:bg-blue-500/15 border-blue-500/35 text-blue-700 dark:text-blue-300 font-bold'
                                    : 'bg-white dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold text-xs text-slate-900 dark:text-slate-100 leading-tight">
                                    {p.name}
                                  </p>
                                  <p className="text-[10px] text-slate-400 dark:text-slate-500 line-clamp-1 mt-0.5">
                                    {p.description}
                                  </p>
                                </div>
                                <span
                                  className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                                    isChecked
                                      ? 'bg-blue-600 text-white'
                                      : 'border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                                  }`}
                                >
                                  {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={saving}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {translateText('Cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold shadow-sm shadow-blue-600/25 flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {saving ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {saving
                        ? translateText('Saving...')
                        : editingRoleId
                          ? translateText('Save Changes')
                          : translateText('Create Role')}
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
};
