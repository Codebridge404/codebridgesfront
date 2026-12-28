/**
 * Author: Antigravity Team
 * Date: 2026-12-27
 * Task: Platform Operator Control Plane & Internal Staff RBAC
 */
'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  getUsersApi,
  getRolesApi,
  createUserApi,
  updateUserApi,
  resetUserPasswordApi,
  deleteUserApi,
  getSuperAdminTenantsApi,
  getAuthUser,
} from '@/lib/api';
import { isPlatformOperator, isSuperAdmin } from '@/lib/rbac';
import { ShieldPlus } from 'lucide-react';
import {
  UserStatsHeader,
  UserFilterToolbar,
  UserTable,
  UserFormModal,
  UserFormData,
  UserDetailModal,
  ResetPasswordModal,
} from './index';
import type { UserSortField, UserSortOrder } from './UserTable';
import { useConfirm, useToast, useTranslation } from '@/components/common';

const INITIAL_FORM: UserFormData = {
  name: '',
  email: '',
  phone: '',
  avatar_url: '',
  password: '',
  role: 'admin',
  tenant_id: '',
  outlet_id: '',
  pin_code: '',
  is_active: true,
};

function escapeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function SuperAdminUsersView() {
  const confirm = useConfirm();
  const toast = useToast();
  const { translateText } = useTranslation();
  const searchParams = useSearchParams();
  const currentUser = useMemo(() => getAuthUser(), []);
  const currentUserId = currentUser?.id ?? null;
  const canManagePlatformStaff = isSuperAdmin(currentUser);

  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'platform' | 'tenant'>('all');
  const [selectedRole, setSelectedRole] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedTenant, setSelectedTenant] = useState('all');

  // Sorting
  const [sortField, setSortField] = useState<UserSortField>('created_at');
  const [sortOrder, setSortOrder] = useState<UserSortOrder>('desc');

  // Multi-select state
  const [selectedUserIds, setSelectedUserIds] = useState<Array<number | string>>([]);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [viewingUser, setViewingUser] = useState<any | null>(null);
  const [formData, setFormData] = useState<UserFormData>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const [selectedUserForReset, setSelectedUserForReset] = useState<any | null>(null);
  const [newPassword, setNewPassword] = useState('');

  // Keep search synced if user clicks a command-palette result while already on /super-admin/users
  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) setSearch(q);
  }, [searchParams]);

  // Fetch initial data
  const fetchData = useCallback(
    async (isSilentRefresh = false) => {
      try {
        if (isSilentRefresh) {
          setIsRefreshing(true);
        } else {
          setLoading(true);
        }

        const [usersRes, rolesRes, tenantsRes] = await Promise.allSettled([
          getUsersApi(undefined, undefined, 'all'),
          getRolesApi(),
          getSuperAdminTenantsApi(),
        ]);

        if (usersRes.status === 'fulfilled' && usersRes.value) {
          const d = usersRes.value.data ?? usersRes.value;
          setUsers(Array.isArray(d) ? d : d.users || []);
        }
        if (rolesRes.status === 'fulfilled' && rolesRes.value) {
          const r = rolesRes.value.data ?? rolesRes.value;
          setRoles(Array.isArray(r) ? r : r.roles || []);
        }
        if (tenantsRes.status === 'fulfilled' && tenantsRes.value) {
          const t = tenantsRes.value.data ?? tenantsRes.value;
          setTenants(Array.isArray(t) ? t : []);
        }
      } catch {
        toast.error(translateText('Failed to load user accounts and infrastructure data'));
        setUsers([]);
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [toast, translateText]
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const effectiveRoles = useMemo(() => {
    const builtInPlatformRoles = [
      { id: 'platform_billing', slug: 'platform_billing', name: 'Platform Billing Admin', scope: 'platform' },
      { id: 'platform_support', slug: 'platform_support', name: 'Platform Support Agent', scope: 'platform' },
      { id: 'platform_ops', slug: 'platform_ops', name: 'Platform Onboarding & Ops', scope: 'platform' },
      { id: 'platform_devops', slug: 'platform_devops', name: 'Platform DevOps / SRE', scope: 'platform' },
      { id: 'platform_auditor', slug: 'platform_auditor', name: 'Platform Security Auditor', scope: 'platform' },
    ];
    const existingSlugs = new Set(roles.map((r) => String(r.slug || '').toLowerCase()));
    const missing = builtInPlatformRoles.filter((r) => !existingSlugs.has(r.slug));
    return [...roles, ...missing];
  }, [roles]);

  // Tenant Map lookup for display
  const tenantMap = useMemo(() => {
    const map = new Map<string, string>();
    tenants.forEach((t) => {
      const name = t.name || t.company_name;
      if (t.id && name) {
        map.set(String(t.id), name);
      }
    });
    return map;
  }, [tenants]);

  // Filtered + Sorted Users Pipeline
  const filteredUsers = useMemo(() => {
    const filtered = users.filter((u) => {
      if (scopeFilter === 'platform' && !isPlatformOperator(u)) return false;
      if (scopeFilter === 'tenant' && isPlatformOperator(u)) return false;

      if (search.trim()) {
        const term = search.toLowerCase();
        const nameMatch = (u.name || '').toLowerCase().includes(term);
        const emailMatch = (u.email || '').toLowerCase().includes(term);
        const phoneMatch = (u.phone || '').toLowerCase().includes(term);
        if (!nameMatch && !emailMatch && !phoneMatch) return false;
      }

      if (selectedRole !== 'all') {
        const userRole = u.role || 'employee';
        if (
          userRole !== selectedRole &&
          u.role_name !== selectedRole &&
          u.role_slug !== selectedRole
        ) {
          return false;
        }
      }

      if (selectedStatus !== 'all') {
        const isActive = u.is_active === 1 || u.is_active === true;
        if (selectedStatus === 'active' && !isActive) return false;
        if ((selectedStatus === 'suspended' || selectedStatus === 'inactive') && isActive) {
          return false;
        }
      }

      if (selectedTenant !== 'all') {
        if (selectedTenant === 'platform' || selectedTenant === 'root') {
          if (u.tenant_id) return false;
        } else {
          if (String(u.tenant_id) !== String(selectedTenant)) return false;
        }
      }

      return true;
    });

    const dir = sortOrder === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortField === 'name') {
        return String(a.name || '').localeCompare(String(b.name || '')) * dir;
      }
      if (sortField === 'email') {
        return String(a.email || '').localeCompare(String(b.email || '')) * dir;
      }
      if (sortField === 'role') {
        return String(a.role_name || a.role || '').localeCompare(String(b.role_name || b.role || '')) * dir;
      }
      if (sortField === 'tenant') {
        const orgA = a.tenant_name || (a.tenant_id ? tenantMap.get(String(a.tenant_id)) : '') || '';
        const orgB = b.tenant_name || (b.tenant_id ? tenantMap.get(String(b.tenant_id)) : '') || '';
        return orgA.localeCompare(orgB) * dir;
      }
      if (sortField === 'status') {
        const activeA = a.is_active === 1 || a.is_active === true ? 1 : 0;
        const activeB = b.is_active === 1 || b.is_active === true ? 1 : 0;
        return (activeA - activeB) * dir;
      }
      const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
      return (timeA - timeB) * dir;
    });
  }, [
    users,
    scopeFilter,
    search,
    selectedRole,
    selectedStatus,
    selectedTenant,
    sortField,
    sortOrder,
    tenantMap,
  ]);

  const handleSort = (field: UserSortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder(field === 'created_at' ? 'desc' : 'asc');
    }
  };

  const handleExportCsv = () => {
    if (filteredUsers.length === 0) {
      toast.warning(translateText('No users to export.'));
      return;
    }
    const headers = [
      'ID',
      'UUID',
      'Name',
      'Email',
      'Phone',
      'Role',
      'Organization',
      'Outlet',
      'Email Verified',
      '2FA Enabled',
      'Language',
      'Status',
      'Registered At',
      'Last Updated',
    ];
    const rows = filteredUsers.map((u) => {
      const orgName =
        u.tenant_name ||
        (u.tenant_id ? tenantMap.get(String(u.tenant_id)) : null) ||
        (u.tenant_id ? `Organization #${u.tenant_id}` : 'CodeBridges Platform (Root)');
      const isActive = u.is_active === 1 || u.is_active === true;
      return [
        u.id,
        u.uuid || '',
        u.name || '',
        u.email || '',
        u.phone || '',
        u.role_name || u.role || 'employee',
        orgName,
        u.outlet_name || 'All Outlets',
        u.is_email_verified || u.email_verified_at ? 'Yes' : 'No',
        u.two_factor_enabled ? 'Yes' : 'No',
        (u.preferred_language || 'en').toUpperCase(),
        isActive ? 'Active' : 'Suspended',
        u.created_at || '',
        u.updated_at || '',
      ]
        .map(escapeCsvCell)
        .join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `codebridges-users-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`${translateText('Exported')} ${filteredUsers.length} ${translateText('users to CSV')}`);
  };

  // Calculated Stats Header Counts
  const totalUsers = users.length;
  const activeUsersCount = useMemo(
    () => users.filter((u) => u.is_active === 1 || u.is_active === true).length,
    [users]
  );
  const suspendedUsersCount = totalUsers - activeUsersCount;
  const superAdminsCount = useMemo(
    () => users.filter((u) => u.role === 'super_admin' || u.role_slug === 'super_admin').length,
    [users]
  );
  const platformStaffCount = useMemo(
    () => users.filter((u) => isPlatformOperator(u)).length,
    [users]
  );
  const tenantUsersCount = totalUsers - platformStaffCount;

  // Multi-select handlers
  const handleToggleSelectUser = (id: number | string) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (filteredUsers.length > 0 && selectedUserIds.length === filteredUsers.length) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(filteredUsers.map((u) => u.id));
    }
  };

  const handleClearSelection = () => {
    setSelectedUserIds([]);
  };

  // Bulk Activate
  const handleBulkActivate = async () => {
    if (selectedUserIds.length === 0) return;
    const confirmed = await confirm({
      title: translateText('Bulk Activate Users'),
      description: `${translateText('Are you sure you want to activate')} ${selectedUserIds.length} ${translateText('selected user accounts? They will immediately regain platform sign-in access.')}`,
      confirmText: translateText('Activate Selected'),
      variant: 'success',
    });
    if (!confirmed) return;

    try {
      const results = await Promise.allSettled(
        selectedUserIds.map((id) => updateUserApi(id, { is_active: true }))
      );
      const successful = results.filter((r) => r.status === 'fulfilled').length;
      toast.success(`Successfully activated ${successful} user accounts`);
      fetchData(true);
      setSelectedUserIds([]);
    } catch {
      toast.error('Failed to complete bulk activation');
    }
  };

  // Bulk Deactivate / Suspend
  const handleBulkDeactivate = async () => {
    const targetIds = selectedUserIds.filter(
      (id) => currentUserId == null || String(id) !== String(currentUserId)
    );
    if (targetIds.length === 0) {
      toast.warning('You cannot suspend your own active account.');
      return;
    }
    const confirmed = await confirm({
      title: translateText('Bulk Suspend Users'),
      description: `${translateText('Are you sure you want to suspend')} ${targetIds.length} ${translateText('selected user accounts? Their active sessions and sign-in abilities will be revoked.')}`,
      confirmText: translateText('Suspend Selected'),
      variant: 'warning',
    });
    if (!confirmed) return;

    try {
      const results = await Promise.allSettled(
        targetIds.map((id) => updateUserApi(id, { is_active: false }))
      );
      const successful = results.filter((r) => r.status === 'fulfilled').length;
      toast.success(`Successfully suspended ${successful} user accounts`);
      fetchData(true);
      setSelectedUserIds([]);
    } catch {
      toast.error('Failed to complete bulk suspension');
    }
  };

  // Bulk Delete
  const handleBulkDelete = async () => {
    const targetIds = selectedUserIds.filter(
      (id) => currentUserId == null || String(id) !== String(currentUserId)
    );
    if (targetIds.length === 0) {
      toast.warning('You cannot delete your own active account.');
      return;
    }
    const confirmed = await confirm({
      title: translateText('Bulk Delete Users'),
      description: `${translateText('Are you sure you want to permanently delete')} ${targetIds.length} ${translateText('selected user accounts? This action cannot be undone.')}`,
      confirmText: translateText('Delete Selected'),
      variant: 'danger',
    });
    if (!confirmed) return;

    try {
      const results = await Promise.allSettled(targetIds.map((id) => deleteUserApi(id)));
      const successful = results.filter((r) => r.status === 'fulfilled').length;
      toast.success(`Successfully deleted ${successful} user accounts`);
      setUsers((prev) => prev.filter((u) => !targetIds.includes(u.id)));
      setSelectedUserIds([]);
      fetchData(true);
    } catch {
      toast.error('Failed to complete bulk deletion');
    }
  };

  // Open Edit User Modal
  const handleEditUser = (user: any) => {
    setEditingUser(user);
    setFormData({
      name: user.name || '',
      email: user.email || '',
      phone: user.phone || '',
      avatar_url: user.avatar_url || user.avatar || user.photo_url || '',
      password: '',
      role: user.role_slug || user.role || 'employee',
      tenant_id: user.tenant_id ? Number(user.tenant_id) : undefined,
      outlet_id: user.outlet_id ? String(user.outlet_id) : '',
      pin_code: user.pin_code || '',
      is_active: user.is_active === 1 || user.is_active === true,
    });
  };

  const handleViewUser = (user: any) => {
    setViewingUser(user);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      toast.error('Name and Email are required.');
      return;
    }

    try {
      setSaving(true);
      const payload: any = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        role: formData.role,
        is_active: formData.is_active !== false,
      };

      if (formData.phone) payload.phone = formData.phone.trim();
      if (formData.avatar_url) payload.avatar_url = formData.avatar_url.trim();
      if (formData.tenant_id) payload.tenant_id = formData.tenant_id;
      if (formData.outlet_id) payload.outlet_id = formData.outlet_id;
      if (formData.pin_code) payload.pin_code = formData.pin_code;
      if (formData.password) payload.password = formData.password;

      if (editingUser) {
        await updateUserApi(editingUser.id, payload);
        toast.success(`User ${formData.name} updated successfully`);
        if (viewingUser && viewingUser.id === editingUser.id) {
          setViewingUser((prev: any) => ({ ...prev, ...payload }));
        }
      } else {
        await createUserApi(payload);
        toast.success(`User account for ${formData.name} created successfully`);
      }

      setShowCreateModal(false);
      setEditingUser(null);
      setFormData(INITIAL_FORM);
      fetchData(true);
    } catch (err: any) {
      toast.error(err.message || 'Failed to save user account');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (user: any) => {
    const currentActive = user.is_active === 1 || user.is_active === true;
    const nextActive = !currentActive;
    try {
      await updateUserApi(user.id, { is_active: nextActive });
      toast.success(`User ${user.name} has been ${nextActive ? 'activated' : 'suspended'}`);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, is_active: nextActive } : u))
      );
      if (viewingUser && viewingUser.id === user.id) {
        setViewingUser((prev: any) => ({ ...prev, is_active: nextActive }));
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update user status');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForReset) return;
    try {
      setSaving(true);
      await resetUserPasswordApi(selectedUserForReset.id, newPassword);
      toast.success(`Password reset successfully for ${selectedUserForReset.name}`);
      setSelectedUserForReset(null);
      setNewPassword('');
    } catch (err: any) {
      toast.error(err.message || 'Failed to reset password');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (id: number | string, name: string) => {
    if (currentUserId != null && String(id) === String(currentUserId)) {
      toast.warning('You cannot delete your own active account.');
      return;
    }
    const confirmed = await confirm({
      title: translateText('Delete User Account'),
      description: `${translateText('Are you sure you want to permanently delete')} "${name}"? ${translateText('This account will be removed from the platform and linked workspaces. This action cannot be undone.')}`,
      confirmText: translateText('Delete Permanently'),
      variant: 'danger',
    });

    if (!confirmed) return;

    try {
      await deleteUserApi(id);
      toast.success(`User account for ${name} has been permanently deleted`);
      setUsers((prev) => prev.filter((u) => u.id !== id));
      setSelectedUserIds((prev) => prev.filter((i) => i !== id));
      if (viewingUser && viewingUser.id === id) {
        setViewingUser(null);
      }
      fetchData(true);
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete user');
    }
  };

  return (
    <div className="space-y-3 w-full font-sans pb-6">
      {/* Header & Compact KPI Strip */}
      <UserStatsHeader
        totalUsers={totalUsers}
        activeUsersCount={activeUsersCount}
        suspendedUsersCount={suspendedUsersCount}
        superAdminsCount={superAdminsCount}
        selectedStatus={selectedStatus}
        selectedRole={selectedRole}
        loading={loading}
        isRefreshing={isRefreshing}
        onQuickFilter={({ status, role }) => {
          if (status !== undefined) setSelectedStatus(status);
          if (role !== undefined) setSelectedRole(role);
        }}
        onRefresh={() => fetchData(true)}
        onExportCsv={handleExportCsv}
        onOpenCreateModal={() => {
          setEditingUser(null);
          setFormData(INITIAL_FORM);
          setShowCreateModal(true);
        }}
      />

      {/* Scope Filter Pill Bar */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div
          role="tablist"
          aria-label={translateText('User Scope Filter')}
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
        >
          {(
            [
              { id: 'all', label: 'All', count: totalUsers },
              { id: 'platform', label: 'Platform Staff', count: platformStaffCount },
              { id: 'tenant', label: 'Tenant Users', count: tenantUsersCount },
            ] as const
          ).map((tab) => {
            const active = scopeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setScopeFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{translateText(tab.label)}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold tabular-nums ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {canManagePlatformStaff && (
          <button
            type="button"
            onClick={() => {
              setEditingUser(null);
              setFormData({
                ...INITIAL_FORM,
                role: 'platform_support',
                tenant_id: '',
                outlet_id: '',
              });
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer active:scale-95"
          >
            <ShieldPlus className="w-3.5 h-3.5" />
            <span>{translateText('Add Platform Staff')}</span>
          </button>
        )}
      </div>

      {/* Filter Toolbar */}
      <UserFilterToolbar
        search={search}
        onSearchChange={setSearch}
        onSearchSubmit={(e) => {
          e.preventDefault();
          fetchData(true);
        }}
        selectedRole={selectedRole}
        onRoleChange={setSelectedRole}
        selectedStatus={selectedStatus}
        onStatusChange={setSelectedStatus}
        selectedTenant={selectedTenant}
        onTenantChange={setSelectedTenant}
        dynamicRoles={roles}
        tenants={tenants}
      />

      {/* Sortable Users Table */}
      <UserTable
        users={filteredUsers}
        loading={loading}
        selectedUserIds={selectedUserIds}
        sortField={sortField}
        sortOrder={sortOrder}
        onSort={handleSort}
        onToggleSelectUser={handleToggleSelectUser}
        onSelectAll={handleSelectAll}
        onClearSelection={handleClearSelection}
        onBulkActivate={handleBulkActivate}
        onBulkDeactivate={handleBulkDeactivate}
        onBulkDelete={handleBulkDelete}
        onViewUser={handleViewUser}
        onEditUser={handleEditUser}
        onResetPassword={(u) => {
          setSelectedUserForReset(u);
          setNewPassword('');
        }}
        onToggleStatus={handleToggleStatus}
        onDeleteUser={handleDeleteUser}
        tenantMap={tenantMap}
        currentUserId={currentUserId}
      />

      {/* Create / Edit User Modal */}
      <UserFormModal
        isOpen={showCreateModal || Boolean(editingUser)}
        editingUser={editingUser}
        formData={formData}
        setFormData={setFormData}
        onClose={() => {
          setShowCreateModal(false);
          setEditingUser(null);
        }}
        onSubmit={handleSaveUser}
        saving={saving}
        dynamicRoles={effectiveRoles}
        tenants={tenants}
        existingUsers={users}
      />

      {/* User Detail Modal */}
      <UserDetailModal
        user={viewingUser}
        currentUserId={currentUserId}
        onClose={() => setViewingUser(null)}
        onEdit={(u) => {
          setViewingUser(null);
          handleEditUser(u);
        }}
        onResetPassword={(u) => {
          setSelectedUserForReset(u);
          setNewPassword('');
        }}
        onToggleStatus={handleToggleStatus}
        onDelete={(u) => handleDeleteUser(u.id, u.name)}
        tenantName={
          viewingUser?.tenant_id ? tenantMap.get(String(viewingUser.tenant_id)) : undefined
        }
      />

      {/* Reset Password Modal */}
      <ResetPasswordModal
        user={selectedUserForReset}
        newPasswordInput={newPassword}
        onPasswordChange={setNewPassword}
        onClose={() => setSelectedUserForReset(null)}
        onSubmit={handleResetPassword}
        saving={saving}
      />
    </div>
  );
}
