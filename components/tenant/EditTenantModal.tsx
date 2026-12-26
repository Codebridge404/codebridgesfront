/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Tenant Action modals to match unique.md with Dark Mode & full fields
 */

'use client';

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Edit, X, UserCheck, Building2, SlidersHorizontal, Loader2 } from 'lucide-react';
import { Tenant, TenantEditFormData } from './types';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';

interface EditTenantModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedTenant: Tenant | null;
  editForm: TenantEditFormData;
  setEditForm: (val: TenantEditFormData) => void;
  onSubmit: (e: React.FormEvent) => void;
  actionLoading: boolean;
}

const INPUT_CLASS =
  'w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40';

export function EditTenantModal({
  isOpen,
  onClose,
  selectedTenant,
  editForm,
  setEditForm,
  onSubmit,
  actionLoading,
}: EditTenantModalProps) {
  const { translateText } = useTranslation();

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !actionLoading) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, actionLoading, onClose]);

  const handleClose = () => {
    if (actionLoading) return;
    onClose();
  };

  return (
    <Portal>
      <AnimatePresence>
        {isOpen && selectedTenant && (
          <div
            onClick={handleClose}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] font-sans"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden"
            >
              {/* Executive Modal Header */}
              <div className="relative overflow-hidden px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-center justify-between gap-3 shrink-0">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.08),transparent_60%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.14),transparent_65%)]" />
                <div className="relative flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm shadow-blue-600/25 shrink-0">
                    <Edit className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-black text-slate-900 dark:text-slate-50 text-sm sm:text-base truncate">
                      {translateText('Edit Organization & Owner')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
                      {selectedTenant.name} · {selectedTenant.company_code}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={actionLoading}
                  aria-label={translateText('Close modal')}
                  className="relative p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={onSubmit} className="p-5 space-y-5 text-xs overflow-y-auto flex-1">
                {/* Organization Profile */}
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <h4 className="font-extrabold uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400">
                      {translateText('Organization Settings')}
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {translateText('Company / Store Name *')}
                      </label>
                      <input
                        type="text"
                        required
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {translateText('Client Tier *')}
                      </label>
                      <select
                        value={editForm.client_tier}
                        onChange={(e) => setEditForm({ ...editForm, client_tier: e.target.value })}
                        className={`${INPUT_CLASS} cursor-pointer`}
                      >
                        <option value="free_personal">
                          {translateText('Personal Solopreneur Free')}
                        </option>
                        <option value="business_runner">
                          {translateText('Business Runner Pro')}
                        </option>
                        <option value="enterprise_org">
                          {translateText('Enterprise Organization')}
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {translateText('Account Status')}
                      </label>
                      <select
                        value={editForm.status}
                        onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                        className={`${INPUT_CLASS} cursor-pointer`}
                      >
                        <option value="active">{translateText('Active')}</option>
                        <option value="trial">{translateText('Trial')}</option>
                        <option value="suspended">{translateText('Suspended')}</option>
                        <option value="expired">{translateText('Expired')}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {translateText('Contact Email')}
                      </label>
                      <input
                        type="email"
                        value={editForm.email}
                        onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                        placeholder="contact@company.com"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {translateText('Contact Phone')}
                      </label>
                      <input
                        type="text"
                        value={editForm.phone}
                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                        placeholder="+855 12 345 678"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {translateText('Business Address')}
                    </label>
                    <input
                      type="text"
                      value={editForm.address}
                      onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                      placeholder={translateText('Street, city, country')}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                {/* Resource Quotas */}
                <div className="space-y-3 pt-4 border-t border-slate-200/70 dark:border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <h4 className="font-extrabold uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400">
                      {translateText('Resource Limits & Quotas')}
                    </h4>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {translateText('Max Outlets')}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={editForm.max_outlets}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            max_outlets: parseInt(e.target.value, 10) || 1,
                          })
                        }
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {translateText('Max Registers')}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={editForm.max_registers}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            max_registers: parseInt(e.target.value, 10) || 1,
                          })
                        }
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {translateText('Max Users')}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={editForm.max_users}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            max_users: parseInt(e.target.value, 10) || 1,
                          })
                        }
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </div>
                  </div>
                </div>

                {/* Owner Profile Section */}
                <div className="space-y-3 pt-4 border-t border-slate-200/70 dark:border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <h4 className="font-extrabold uppercase tracking-wider text-[11px] text-slate-500 dark:text-slate-400">
                      {translateText('Workspace Owner & Administrator')}
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {translateText('Owner Name')}
                      </label>
                      <input
                        type="text"
                        value={editForm.owner_name}
                        onChange={(e) => setEditForm({ ...editForm, owner_name: e.target.value })}
                        placeholder={translateText('Owner name')}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {translateText('Owner Email')}
                      </label>
                      <input
                        type="email"
                        value={editForm.owner_email}
                        onChange={(e) => setEditForm({ ...editForm, owner_email: e.target.value })}
                        placeholder="owner@company.com"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {translateText('Owner Phone')}
                      </label>
                      <input
                        type="text"
                        value={editForm.owner_phone}
                        onChange={(e) => setEditForm({ ...editForm, owner_phone: e.target.value })}
                        placeholder="012 345 678"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-200/70 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={actionLoading}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {translateText('Cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold shadow-sm shadow-blue-600/25 transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>
                      {actionLoading
                        ? translateText('Saving...')
                        : translateText('Update Organization')}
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
