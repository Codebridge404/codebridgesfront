/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Users,
  Search,
  UserPlus,
  RefreshCw,
  ShieldCheck,
  Store,
  KeyRound,
  Building2,
  Lock,
  Sparkles,
  AlertCircle,
  X,
} from 'lucide-react';
import {
  getUsersApi,
  updateUserApi,
  deleteUserApi,
  getOutletsApi,
  getRolePermissionsApi,
  getRolesApi,
  getAuthUser,
  getPlatformBillingSubscriptionApi,
  TenantBillingUsage,
} from '@/lib/api';
import { UserFormModal, PermissionsMatrixModal, UserFormData } from '@/components/security/users';
import { useConfirm, useToast, useTranslation } from '@/components/common';
import { WorkspaceStaffDirectory } from '@/components/launchpad/staff/WorkspaceStaffDirectory';
import { WorkspaceStaffInviteSearch } from '@/components/launchpad/staff/WorkspaceStaffInviteSearch';
import {
  WorkspaceStaffCreateForm,
  AVAILABLE_ROLES,
} from '@/components/launchpad/staff/WorkspaceStaffCreateForm';
import { PendingInvitationsCard } from '@/components/organization/staff/PendingInvitationsCard';
import { OrgStaffTransferPanel } from '@/components/organization/suite/OrgStaffTransferPanel';
import { Portal } from '@/components/ui/Portal';
import { SubscriptionHubModal } from '@/components/ui/SubscriptionHubModal';

export default function OrganizationStaffPage() {
  const confirm = useConfirm();
  const toast = useToast();
  const { translateText } = useTranslation();

  const [staff, setStaff] = useState<any[]>([]);
  const [outlets, setOutlets] = useState<any[]>([]);
  const [billingUsage, setBillingUsage] = useState<TenantBillingUsage | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [loading, setLoading] = useState(true);

  // Add Staff Popup Modal State (with 2 options: Create or Invite)
  const [showAddModal, setShowAddModal] = useState(false);
  const [addModalTab, setAddModalTab] = useState<'create' | 'invite'>('create');

  // Security UI Components: Edit & Permissions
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
  const [dynamicRoles, setDynamicRoles] = useState<any[]>([]);
  const [orgName, setOrgName] = useState<string>('Primary Organization');

  const loadData = async () => {
    setLoading(true);
    try {
      const [usersRes, outletsRes, rolesRes, billingRes] = await Promise.allSettled([
        getUsersApi('all', undefined, 'staff'),
        getOutletsApi(),
        getRolesApi(),
        getPlatformBillingSubscriptionApi(),
      ]);
      if (usersRes.status === 'fulfilled') {
        const d = usersRes.value?.data ?? usersRes.value;
        setStaff(Array.isArray(d) ? d : []);
      }
      if (outletsRes.status === 'fulfilled') {
        const d = outletsRes.value?.data ?? outletsRes.value;
        setOutlets(Array.isArray(d) ? d : []);
      }
      if (rolesRes.status === 'fulfilled') {
        const rd = rolesRes.value?.data ?? rolesRes.value;
        if (Array.isArray(rd)) {
          setDynamicRoles(rd);
        }
      }
      if (billingRes.status === 'fulfilled' && billingRes.value?.data?.usage) {
        setBillingUsage(billingRes.value.data.usage);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const active =
        localStorage.getItem('active_org') ||
        localStorage.getItem('cb_active_org_name') ||
        'Primary Organization';
      setOrgName(active);
    }
    loadData();

    const handleRolesUpdated = () => {
      setPermissionsMatrix(null);
      loadData();
    };

    window.addEventListener('cb_roles_updated', handleRolesUpdated);
    return () => {
      window.removeEventListener('cb_roles_updated', handleRolesUpdated);
    };
  }, []);

  useEffect(() => {
    if (!showAddModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowAddModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showAddModal]);

  const availableRolesList = useMemo(() => {
    if (dynamicRoles.length > 0) {
      return dynamicRoles.map((r: any) => ({
        value: r.slug || r.name.toLowerCase().replace(/\s+/g, '_'),
        label: r.name,
        description:
          r.description ||
          (r.is_system
            ? translateText('System role template')
            : translateText('Tenant custom role')),
      }));
    }
    return AVAILABLE_ROLES;
  }, [dynamicRoles, translateText]);

  const activeCount = useMemo(() => staff.filter((u) => u.is_active !== false).length, [staff]);
  const disabledCount = useMemo(() => staff.filter((u) => u.is_active === false).length, [staff]);
  const cashierCount = useMemo(() => staff.filter((u) => u.role === 'cashier').length, [staff]);
  const managerCount = useMemo(
    () =>
      staff.filter((u) =>
        ['owner', 'admin', 'organization', 'super_admin', 'outlet_manager', 'supervisor'].includes(
          (u.role || '').toLowerCase()
        )
      ).length,
    [staff]
  );

  const handleToggleStatus = async (user: any) => {
    const current = getAuthUser();
    if (
      current &&
      (current.id === user.id ||
        (current.email && user.email && current.email.toLowerCase() === user.email.toLowerCase()))
    ) {
      toast.warning(translateText('You cannot disable your own active account.'));
      return;
    }
    try {
      const newStatus = !user.is_active;
      await updateUserApi(user.id, { is_active: newStatus });
      setStaff((prev) => prev.map((u) => (u.id === user.id ? { ...u, is_active: newStatus } : u)));
      toast.success(
        `${user.name} ${translateText(newStatus ? 'is now active.' : 'is now disabled.')}`
      );
    } catch {
      toast.error(translateText('Failed to update user status.'));
    }
  };

  const handleDeleteStaff = async (id: number | string, name: string) => {
    const current = getAuthUser();
    if (current && String(current.id) === String(id)) {
      toast.warning(translateText('You cannot remove your own account from the workspace.'));
      return;
    }
    const confirmed = await confirm({
      title: translateText('Remove Staff Member'),
      description: `${translateText('Are you sure you want to remove')} "${name}" ${translateText('from your workspace? They will immediately lose access to all store registers and assigned business modules.')}`,
      variant: 'danger',
      confirmText: translateText('Remove Staff'),
      cancelText: translateText('Cancel'),
    });
    if (!confirmed) return;

    try {
      await deleteUserApi(id);
      setStaff((prev) => prev.filter((u) => u.id !== id));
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
      role: user.role || 'cashier',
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
    try {
      const res = await getRolePermissionsApi();
      setPermissionsMatrix(res?.data ?? res);
    } catch {
      setPermissionsMatrix(null);
    }
    setShowPermissionsModal(true);
  };

  const handleSubSuccess = (msg: string) => {
    toast.success(msg);
    loadData();
    setShowAddModal(false);
  };

  return (
    <div className="space-y-5 w-full font-sans pb-16">
      {/* Security Modals */}
      <PermissionsMatrixModal
        isOpen={showPermissionsModal}
        permissionsMatrix={permissionsMatrix}
        onClose={() => setShowPermissionsModal(false)}
      />
      <UserFormModal
        isOpen={!!editingStaff}
        editingUser={editingStaff}
        formData={editFormData}
        setFormData={setEditFormData}
        onClose={() => setEditingStaff(null)}
        onSubmit={handleSaveEdit}
        saving={savingEdit}
        dynamicRoles={
          dynamicRoles.length > 0
            ? dynamicRoles.map((r) => ({
                id: String(r.id || r.slug || r.name),
                name: r.name,
                slug: r.slug || r.name.toLowerCase().replace(/\s+/g, '_'),
                is_system: r.is_system ?? false,
              }))
            : AVAILABLE_ROLES.map((r) => ({
                id: r.value,
                name: r.label,
                slug: r.value,
                is_system: true,
              }))
        }
      />

      {/* Add Staff Popup Modal (Create or Invite) */}
      {showAddModal && (
        <Portal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={translateText('Add Staff Member')}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowAddModal(false);
            }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] animate-fade-in"
          >
            <div className="bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-scale-up">
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/60">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand to-indigo-600 text-white shadow-md shadow-brand/20 flex items-center justify-center shrink-0">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-50 truncate">
                      {translateText('Add Staff Member')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
                      {translateText(
                        'Configure a new employee profile or invite an existing registered user'
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  aria-label={translateText('Close modal')}
                  className="p-2 rounded-xl text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* 2 Options Switcher */}
              <div className="px-6 pt-4 pb-3 border-b border-slate-200/70 dark:border-slate-800">
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setAddModalTab('create')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      addModalTab === 'create'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs font-black'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <UserPlus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{translateText('Create New Account')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddModalTab('invite')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      addModalTab === 'invite'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs font-black'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <Search className="w-4 h-4 text-brand dark:text-blue-400" />
                    <span>{translateText('Invite Existing User')}</span>
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto flex-1">
                {addModalTab === 'create' ? (
                  <WorkspaceStaffCreateForm
                    outlets={outlets}
                    availableRoles={availableRolesList}
                    onSuccess={handleSubSuccess}
                    onCancel={() => setShowAddModal(false)}
                  />
                ) : (
                  <WorkspaceStaffInviteSearch
                    outlets={outlets}
                    availableRoles={availableRolesList}
                    onSuccess={handleSubSuccess}
                    onOpenCreateNew={() => setAddModalTab('create')}
                  />
                )}
              </div>
            </div>
          </div>
        </Portal>
      )}

      {/* 1. Compact Executive Header */}
      <header className="relative overflow-hidden rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 px-5 py-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.12)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(59,130,246,0.14)_0%,transparent_70%)]"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand to-indigo-600 text-white shadow-md shadow-brand/20 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 tracking-tight truncate">
                  {translateText('Staff Directory')}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80">
                  <Building2 className="w-3 h-3 text-brand dark:text-blue-400" />
                  <span suppressHydrationWarning>{orgName}</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 line-clamp-1">
                {translateText(
                  'Centralized management for employee accounts, frontline register PIN credentials, RBAC module capabilities, and store branch assignments.'
                )}
              </p>
            </div>
          </div>

          {/* Header Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto shrink-0">
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              title={translateText('Refresh Staff Directory')}
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? 'animate-spin text-brand dark:text-blue-400' : ''}`}
              />
            </button>

            <Link
              href="/organization/roles"
              className="px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors flex items-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-brand dark:text-blue-400" />
              <span>{translateText('Dynamic Roles & RBAC')}</span>
            </Link>

            <button
              type="button"
              onClick={handleOpenPermissions}
              className="px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors flex items-center gap-2 cursor-pointer"
              title={translateText('View Capabilities Matrix')}
            >
              <span>{translateText('Matrix')}</span>
            </button>

            <button
              type="button"
              disabled={
                billingUsage !== null &&
                billingUsage.max_staff > 0 &&
                (billingUsage.staff_used ?? staff.length) >= billingUsage.max_staff
              }
              onClick={() => {
                setAddModalTab('create');
                setShowAddModal(true);
              }}
              className={`px-4 py-2.5 rounded-2xl font-extrabold text-xs transition-all flex items-center gap-2 ${
                billingUsage !== null &&
                billingUsage.max_staff > 0 &&
                (billingUsage.staff_used ?? staff.length) >= billingUsage.max_staff
                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                  : 'bg-brand hover:bg-brand-hover text-white shadow-sm shadow-brand/20 cursor-pointer active:scale-95'
              }`}
            >
              {billingUsage !== null &&
              billingUsage.max_staff > 0 &&
              (billingUsage.staff_used ?? staff.length) >= billingUsage.max_staff ? (
                <>
                  <Lock className="w-4 h-4" />
                  <span>
                    {translateText('Seat Limit Reached')} ({billingUsage.staff_used ?? staff.length}/
                    {billingUsage.max_staff})
                  </span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>{translateText('Add Staff Member')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Subscription Staff Limit Banner */}
      {billingUsage !== null &&
        billingUsage.max_staff > 0 &&
        (billingUsage.staff_used ?? staff.length) >= billingUsage.max_staff && (
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/90 dark:border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold text-amber-900 dark:text-amber-200">
                  {translateText('Staff Seat Limit Reached')} ({billingUsage.staff_used ?? staff.length} /{' '}
                  {billingUsage.max_staff})
                </p>
                <p className="text-amber-800/90 dark:text-amber-300/90 font-medium">
                  {translateText('Your current subscription plan allows up to')}{' '}
                  <strong>{billingUsage.max_staff}</strong>{' '}
                  {translateText('team member(s). Upgrade your plan to invite more staff.')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowUpgradeModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{translateText('Upgrade Plan')}</span>
            </button>
          </div>
        )}

      {/* 2. Standard Compact KPI Ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {/* Card 1: Total Staff */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ type: 'spring', stiffness: 400, damping: 28 }}
          className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between gap-3"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -right-10 w-24 h-24 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.12)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(59,130,246,0.16)_0%,transparent_70%)]"
          />
          <div className="relative min-w-0 space-y-0.5">
            <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
              {translateText('Total Staff')}
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-black tabular-nums text-slate-900 dark:text-slate-50">
                {billingUsage?.max_staff
                  ? `${billingUsage.staff_used ?? staff.length} / ${billingUsage.max_staff}`
                  : staff.length}
              </span>
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-1.5 py-0.5 rounded-md border border-emerald-200/80 dark:border-emerald-500/30">
                {activeCount} {translateText('active')}
              </span>
            </div>
            <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 truncate">
              {disabledCount > 0
                ? `${disabledCount} ${translateText('disabled accounts')}`
                : translateText('All team accounts operational')}
            </p>
          </div>
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-brand to-indigo-600 text-white shadow-sm shadow-brand/20 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
        </motion.div>

        {/* Card 2: POS Cashiers */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ type: 'spring', stiffness: 400, damping: 28 }}
          className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between gap-3"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -right-10 w-24 h-24 rounded-full bg-[radial-gradient(circle,rgba(217,119,6,0.12)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(245,158,11,0.16)_0%,transparent_70%)]"
          />
          <div className="relative min-w-0 space-y-0.5">
            <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
              {translateText('POS Cashiers')}
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-black tabular-nums text-slate-900 dark:text-slate-50">
                {cashierCount}
              </span>
              <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 px-1.5 py-0.5 rounded-md border border-amber-200/80 dark:border-amber-500/30">
                {translateText('Live PINs')}
              </span>
            </div>
            <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 truncate">
              {translateText('Frontline cashier register access')}
            </p>
          </div>
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm shadow-amber-500/20 flex items-center justify-center shrink-0">
            <KeyRound className="w-4 h-4" />
          </div>
        </motion.div>

        {/* Card 3: Store Outlets */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ type: 'spring', stiffness: 400, damping: 28 }}
          className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between gap-3"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -right-10 w-24 h-24 rounded-full bg-[radial-gradient(circle,rgba(5,150,105,0.12)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(16,185,129,0.16)_0%,transparent_70%)]"
          />
          <div className="relative min-w-0 space-y-0.5">
            <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
              {translateText('Store Outlets')}
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-black tabular-nums text-slate-900 dark:text-slate-50">
                {outlets.length}
              </span>
              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-1.5 py-0.5 rounded-md border border-emerald-200/80 dark:border-emerald-500/30">
                {translateText('Branches')}
              </span>
            </div>
            <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 truncate">
              {translateText('Physical stores & warehouses')}
            </p>
          </div>
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-500/20 flex items-center justify-center shrink-0">
            <Store className="w-4 h-4" />
          </div>
        </motion.div>

        {/* Card 4: Managers & Admin */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ type: 'spring', stiffness: 400, damping: 28 }}
          className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between gap-3"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -right-10 w-24 h-24 rounded-full bg-[radial-gradient(circle,rgba(124,58,237,0.12)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(139,92,246,0.16)_0%,transparent_70%)]"
          />
          <div className="relative min-w-0 space-y-0.5">
            <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
              {translateText('Managers & Admin')}
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-black tabular-nums text-slate-900 dark:text-slate-50">
                {managerCount}
              </span>
              <span className="text-[10px] font-bold text-violet-800 dark:text-violet-300 bg-violet-50 dark:bg-violet-500/15 px-1.5 py-0.5 rounded-md border border-violet-200/80 dark:border-violet-500/30">
                {translateText('Elevated')}
              </span>
            </div>
            <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 truncate">
              {translateText('Supervisors & workspace admins')}
            </p>
          </div>
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-sm shadow-violet-500/20 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </motion.div>
      </div>

      {/* 3. Direct Staff Directory Canvas */}
      <div className="w-full space-y-5">
        <PendingInvitationsCard />
        <OrgStaffTransferPanel />
        <WorkspaceStaffDirectory
          staff={staff}
          loading={loading}
          activeOrgName={orgName}
          outlets={outlets}
          onToggleStatus={handleToggleStatus}
          onDeleteStaff={handleDeleteStaff}
          onEditStaff={handleOpenEdit}
          onOpenPermissionsMatrix={handleOpenPermissions}
          onOpenAddTab={() => {
            setAddModalTab('create');
            setShowAddModal(true);
          }}
          onOpenSearchTab={() => {
            setAddModalTab('invite');
            setShowAddModal(true);
          }}
        />
      </div>
      <SubscriptionHubModal
        isOpen={showUpgradeModal}
        onClose={() => {
          setShowUpgradeModal(false);
          loadData();
        }}
        user={getAuthUser()}
        activeOrgName={orgName}
        initialTab="plans"
      />
    </div>
  );
}
