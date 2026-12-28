/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Launchpad UI Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Users, Search, UserPlus, ShieldCheck, ExternalLink } from 'lucide-react';
import {
  getUsersApi,
  updateUserApi,
  deleteUserApi,
  getOutletsApi,
  getRolePermissionsApi,
} from '@/lib/api';
import { modalContent, scrimFade } from '@/lib/animations';
import { useConfirm, useToast, useTranslation } from '@/components/common';
import { UserFormModal, PermissionsMatrixModal, UserFormData } from '@/components/security/users';
import { WorkspaceStaffDirectory } from './staff/WorkspaceStaffDirectory';
import { WorkspaceStaffInviteSearch } from './staff/WorkspaceStaffInviteSearch';
import { WorkspaceStaffCreateForm, AVAILABLE_ROLES } from './staff/WorkspaceStaffCreateForm';
import { Portal } from '@/components/ui/Portal';

interface WorkspaceStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeOrgName: string;
  isHrmEnabled: boolean;
  onStaffUpdated?: () => void;
}

export function WorkspaceStaffModal({
  isOpen,
  onClose,
  activeOrgName,
  isHrmEnabled,
  onStaffUpdated,
}: WorkspaceStaffModalProps) {
  const { translateText } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();

  const [tab, setTab] = useState<'directory' | 'search' | 'add'>('directory');
  const [staff, setStaff] = useState<any[]>([]);
  const [outlets, setOutlets] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Security UI Components Integration: Edit & Permissions
  const [editingStaff, setEditingStaff] = useState<any | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editFormData, setEditFormData] = useState<UserFormData>({
    name: '',
    email: '',
    password: '',
    role: 'cashier',
    outlet_id: '',
    pin_code: '',
  });

  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [permissionsMatrix, setPermissionsMatrix] = useState<any>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [usersRes, outletsRes] = await Promise.allSettled([
        getUsersApi('all', undefined, 'staff'),
        getOutletsApi(),
      ]);

      if (usersRes.status === 'fulfilled') {
        const d = usersRes.value?.data ?? usersRes.value;
        setStaff(Array.isArray(d) ? d : []);
      }
      if (outletsRes.status === 'fulfilled') {
        const d = outletsRes.value?.data ?? outletsRes.value;
        setOutlets(Array.isArray(d) ? d : []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
      setTab('directory');
      setEditingStaff(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !showPermissionsModal && !editingStaff) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, showPermissionsModal, editingStaff, onClose]);

  const handleToggleStatus = async (user: any) => {
    try {
      const newStatus = !user.is_active;
      await updateUserApi(user.id, { is_active: newStatus });
      setStaff((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, is_active: newStatus } : u))
      );
      onStaffUpdated?.();
      toast.success(
        `${user.name} ${translateText(newStatus ? 'is now active.' : 'is now disabled.')}`
      );
    } catch {
      toast.error(translateText('Failed to update user status.'));
    }
  };

  const handleDeleteStaff = async (id: number | string, name: string) => {
    const confirmed = await confirm({
      title: translateText('Remove Staff Member'),
      description: `${translateText('Are you sure you want to remove')} "${name}" ${translateText(
        'from your workspace? They will immediately lose access to all store registers and assigned business modules.'
      )}`,
      variant: 'danger',
      confirmText: translateText('Remove Staff'),
      cancelText: translateText('Cancel'),
    });
    if (!confirmed) return;

    try {
      await deleteUserApi(id);
      setStaff((prev) => prev.filter((u) => u.id !== id));
      onStaffUpdated?.();
      toast.success(`${name} ${translateText('was successfully removed from workspace.')}`);
    } catch {
      toast.error(translateText('Failed to remove user account.'));
    }
  };

  const handleOpenEdit = (user: any) => {
    setEditingStaff(user);
    setEditFormData({
      name: user.name || '',
      email: user.email || '',
      password: '',
      role: user.role_slug || user.role || 'cashier',
      outlet_id: user.outlet_id ? String(user.outlet_id) : '',
      pin_code: user.pin_code || '',
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    setSavingEdit(true);
    try {
      const payload: any = {
        name: editFormData.name,
        email: editFormData.email,
        role: editFormData.role,
        outlet_id: editFormData.outlet_id || null,
        pin_code: editFormData.role === 'cashier' ? editFormData.pin_code || '1234' : null,
      };
      if (editFormData.password) payload.password = editFormData.password;

      const res = await updateUserApi(editingStaff.id, payload);
      if (res?.status === 'success') {
        toast.success(`${editFormData.name} ${translateText('updated successfully!')}`);
        setEditingStaff(null);
        await loadData();
        onStaffUpdated?.();
      } else {
        toast.error(res?.message || translateText('Failed to update staff account.'));
      }
    } catch (err: any) {
      toast.error(err.message || translateText('Error updating staff account.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleOpenPermissions = async () => {
    if (!permissionsMatrix) {
      try {
        const res = await getRolePermissionsApi();
        setPermissionsMatrix(res?.data ?? res);
      } catch {
        setPermissionsMatrix(null);
      }
    }
    setShowPermissionsModal(true);
  };

  const handleSubSuccess = (msg: string) => {
    toast.success(msg);
    loadData();
    onStaffUpdated?.();
    setTimeout(() => setTab('directory'), 1000);
  };

  if (!isOpen) return null;

  return (
    <Portal>
      {/* Existing Security Modal: Permissions Matrix */}
      <PermissionsMatrixModal
        isOpen={showPermissionsModal}
        permissionsMatrix={permissionsMatrix}
        onClose={() => setShowPermissionsModal(false)}
      />

      {/* Existing Security Modal: Edit User Role & Profile */}
      <UserFormModal
        isOpen={!!editingStaff}
        editingUser={editingStaff}
        formData={editFormData}
        setFormData={setEditFormData}
        onClose={() => setEditingStaff(null)}
        onSubmit={handleSaveEdit}
        saving={savingEdit}
        dynamicRoles={[]}
      />

      <AnimatePresence>
        <motion.div
          variants={scrimFade}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <motion.div
            variants={modalContent}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-3xl rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4 bg-slate-50/70 dark:bg-slate-900/50">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-brand/10 dark:bg-brand/20 text-brand dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight truncate">
                      {translateText('Workspace Staff & Access')}
                    </h2>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-brand/10 dark:bg-brand/20 text-brand dark:text-blue-300 border border-brand/20 dark:border-blue-500/30">
                      {staff.length} {translateText('Active')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate mt-0.5">
                    {translateText('Manage accounts, cashier credentials, and outlet access for')}{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {activeOrgName}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={translateText('Close')}
                className="p-2 rounded-xl text-slate-400 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 active:scale-[0.92] hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Dynamic Context Banner */}
            {isHrmEnabled && (
              <div className="px-6 py-2.5 bg-brand-subtle/60 dark:bg-blue-950/40 border-b border-brand/15 dark:border-blue-500/20 flex items-center justify-between gap-3 text-xs font-medium text-brand dark:text-blue-300">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-brand dark:text-blue-400 shrink-0" />
                  <span>{translateText('HR & Workforce Suite is enabled for this workspace.')}</span>
                </span>
                <Link
                  href="/hrm/dashboard"
                  onClick={onClose}
                  className="inline-flex items-center gap-1 font-bold underline hover:text-brand-hover dark:hover:text-blue-200 shrink-0"
                >
                  {translateText('Payroll & Leaves')} <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            )}

            {/* Tab Selection */}
            <div className="px-6 pt-3 flex items-center gap-1 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-x-auto">
              <button
                type="button"
                onClick={() => setTab('directory')}
                className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  tab === 'directory'
                    ? 'border-brand text-brand dark:border-blue-400 dark:text-blue-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>
                  {translateText('Staff Directory')} ({staff.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => setTab('search')}
                className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  tab === 'search'
                    ? 'border-brand text-brand dark:border-blue-400 dark:text-blue-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                <span>{translateText('Find & Invite Existing')}</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('add')}
                className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  tab === 'add'
                    ? 'border-brand text-brand dark:border-blue-400 dark:text-blue-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{translateText('Create Account')}</span>
              </button>
            </div>

            {/* Content Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4 bg-white dark:bg-[#111827]">
              {tab === 'directory' && (
                <WorkspaceStaffDirectory
                  staff={staff}
                  loading={loading}
                  activeOrgName={activeOrgName}
                  outlets={outlets}
                  onToggleStatus={handleToggleStatus}
                  onDeleteStaff={handleDeleteStaff}
                  onEditStaff={handleOpenEdit}
                  onOpenPermissionsMatrix={handleOpenPermissions}
                  onOpenAddTab={() => setTab('add')}
                  onOpenSearchTab={() => setTab('search')}
                />
              )}

              {tab === 'search' && (
                <WorkspaceStaffInviteSearch
                  outlets={outlets}
                  availableRoles={AVAILABLE_ROLES}
                  onSuccess={handleSubSuccess}
                  onOpenCreateNew={() => setTab('add')}
                />
              )}

              {tab === 'add' && (
                <WorkspaceStaffCreateForm
                  outlets={outlets}
                  availableRoles={AVAILABLE_ROLES}
                  onSuccess={handleSubSuccess}
                  onCancel={() => setTab('directory')}
                />
              )}
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </Portal>
  );
}
