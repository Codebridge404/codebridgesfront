/**
 * Author: Antigravity Team
 * Date: 2026-12-27
 * Task: Platform Operator Control Plane & Internal Staff RBAC
 */

'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, RefreshCw, Plus } from 'lucide-react';
import {
  getRolesApi,
  getPermissionsApi,
  createRoleApi,
  updateRoleApi,
  deleteRoleApi,
} from '@/lib/api';
import { PLATFORM_OPERATOR_ROLE_SLUGS } from '@/lib/rbac';
import { RoleItem, RolesListSidebar } from './RolesListSidebar';
import { RolePermissionsMatrix } from './RolePermissionsMatrix';
import { RoleModal } from './RoleModal';
import { useConfirm, useToast, useTranslation } from '@/components/common';

function isPlatformScopedRole(role: RoleItem): boolean {
  return (
    role.scope?.toLowerCase() === 'platform' ||
    (PLATFORM_OPERATOR_ROLE_SLUGS as readonly string[]).includes((role.slug || '').toLowerCase())
  );
}

export const SuperAdminRolesView: React.FC = () => {
  const { translateText } = useTranslation();
  const toast = useToast();
  const confirm = useConfirm();

  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [groupedPermissions, setGroupedPermissions] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'platform' | 'tenant'>('all');
  const [selectedRole, setSelectedRole] = useState<RoleItem | null>(null);
  const [activeTab, setActiveTab] = useState<string>('all');

  const scopedRoles = useMemo(() => {
    if (scopeFilter === 'platform') return roles.filter(isPlatformScopedRole);
    if (scopeFilter === 'tenant') return roles.filter((r) => !isPlatformScopedRole(r));
    return roles;
  }, [roles, scopeFilter]);

  const platformRolesCount = useMemo(() => roles.filter(isPlatformScopedRole).length, [roles]);
  const tenantRolesCount = roles.length - platformRolesCount;

  const handleScopeChange = (nextScope: 'all' | 'platform' | 'tenant') => {
    setScopeFilter(nextScope);
    const nextList =
      nextScope === 'platform'
        ? roles.filter(isPlatformScopedRole)
        : nextScope === 'tenant'
          ? roles.filter((r) => !isPlatformScopedRole(r))
          : roles;
    if (selectedRole && !nextList.some((r) => r.id === selectedRole.id)) {
      setSelectedRole(nextList[0] ?? null);
    } else if (!selectedRole && nextList.length > 0) {
      setSelectedRole(nextList[0]);
    }
  };

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalRoleName, setModalRoleName] = useState('');
  const [modalDescription, setModalDescription] = useState('');
  const [modalSelectedPerms, setModalSelectedPerms] = useState<string[]>([]);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [rolesRes, permsRes] = await Promise.all([getRolesApi(), getPermissionsApi()]);
      if ((rolesRes?.success || rolesRes?.status === 'success') && rolesRes?.data) {
        setRoles(rolesRes.data);
        setSelectedRole((prev) => {
          if (!prev) return rolesRes.data[0] ?? null;
          return rolesRes.data.find((r: RoleItem) => r.id === prev.id) ?? rolesRes.data[0] ?? null;
        });
      }
      if (permsRes?.success || permsRes?.status === 'success') {
        setPermissions(permsRes.data || []);
        setGroupedPermissions(permsRes.grouped || {});
      }
    } catch (err) {
      console.error('Failed to load roles/permissions:', err);
      toast.error(translateText('Failed to load roles and permissions matrix.'));
    } finally {
      setLoading(false);
    }
  }, [toast, translateText]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleTogglePermission = (permId: string) => {
    if (!selectedRole) return;
    const currentPerms = selectedRole.permission_ids || [];
    const isAssigned = currentPerms.includes(permId);
    const updatedPermIds = isAssigned
      ? currentPerms.filter((id) => id !== permId)
      : [...currentPerms, permId];

    setSelectedRole({
      ...selectedRole,
      permission_ids: updatedPermIds,
      permissions_count: updatedPermIds.length,
    });
  };

  const handleSaveSelectedRolePermissions = async () => {
    if (!selectedRole) return;
    try {
      setSaving(true);
      const res = await updateRoleApi(selectedRole.id, {
        permission_ids: selectedRole.permission_ids,
      });
      if (res.success) {
        toast.success(
          `${translateText('Permissions updated for role')} "${selectedRole.name}".`
        );
        loadData();
      } else {
        toast.error(res.message || translateText('Failed to update role permissions.'));
      }
    } catch (err) {
      console.error('Error updating permissions:', err);
      toast.error(translateText('An error occurred while saving role permissions.'));
    } finally {
      setSaving(false);
    }
  };

  const handleOpenCreateModal = () => {
    setEditingRoleId(null);
    setModalRoleName('');
    setModalDescription('');
    setModalSelectedPerms([]);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (role: RoleItem) => {
    setEditingRoleId(role.id);
    setModalRoleName(role.name);
    setModalDescription(role.description || '');
    setModalSelectedPerms(role.permission_ids || []);
    setIsModalOpen(true);
  };

  const handleCloneRole = (role: RoleItem) => {
    setEditingRoleId(null);
    setModalRoleName(`${role.name} (${translateText('Custom')})`);
    setModalDescription(role.description || '');
    setModalSelectedPerms([...(role.permission_ids || [])]);
    setIsModalOpen(true);
  };

  const handleToggleModalPermission = (permId: string) => {
    setModalSelectedPerms((prev) =>
      prev.includes(permId) ? prev.filter((id) => id !== permId) : [...prev, permId]
    );
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalRoleName.trim()) {
      toast.error(translateText('Please enter a valid role name.'));
      return;
    }
    try {
      setSaving(true);
      const payload = {
        name: modalRoleName.trim(),
        description: modalDescription.trim(),
        permission_ids: modalSelectedPerms,
      };
      const res = editingRoleId
        ? await updateRoleApi(editingRoleId, payload)
        : await createRoleApi(payload);
      if (res.success) {
        toast.success(
          editingRoleId ? translateText('Role updated.') : translateText('New role created.')
        );
        setIsModalOpen(false);
        loadData();
      } else {
        toast.error(res.message || translateText('Failed to save role.'));
      }
    } catch (err) {
      console.error('Error saving role:', err);
      toast.error(translateText('An error occurred while saving role.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRole = async (role: RoleItem) => {
    if (role.is_system) {
      toast.error(translateText('System default roles cannot be deleted.'));
      return;
    }
    const confirmed = await confirm({
      title: translateText('Delete Custom Role'),
      description: `${translateText('Are you sure you want to delete custom role')} "${role.name}"?`,
      variant: 'danger',
      confirmText: translateText('Delete Role'),
      cancelText: translateText('Cancel'),
    });
    if (!confirmed) return;

    try {
      setSaving(true);
      const res = await deleteRoleApi(role.id);
      if (res.success) {
        toast.success(`${translateText('Role')} "${role.name}" ${translateText('deleted.')}`);
        if (selectedRole?.id === role.id) setSelectedRole(null);
        loadData();
      } else {
        toast.error(res.message || translateText('Failed to delete role.'));
      }
    } catch (err) {
      console.error('Error deleting role:', err);
      toast.error(translateText('An error occurred while deleting role.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 w-full font-sans md:h-[calc(100vh-5.5rem)] md:overflow-hidden pb-4 md:pb-0">
      {/* Pinned Top Compact Executive Header */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="shrink-0 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-[#111827] px-5 py-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.07),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_60%)]" />
        <div className="relative flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/25">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
                {translateText('Roles & Permissions')}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 tabular-nums">
                {roles.length} {translateText('Roles')} · {permissions.length}{' '}
                {translateText('Permissions')}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-relaxed">
              {translateText(
                'Define custom roles and toggle dynamic database-backed permissions across all enterprise modules.'
              )}
            </p>
          </div>
        </div>

        <div className="relative flex items-center gap-2 flex-wrap shrink-0">
          <div
            role="tablist"
            aria-label={translateText('Role Scope Filter')}
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800"
          >
            {(
              [
                { id: 'all', label: 'All', count: roles.length },
                { id: 'platform', label: 'Platform', count: platformRolesCount },
                { id: 'tenant', label: 'Tenant', count: tenantRolesCount },
              ] as const
            ).map((tab) => {
              const active = scopeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleScopeChange(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{translateText(tab.label)}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-60"
            title={translateText('Reload permissions schema')}
          >
            <RefreshCw
              className={`w-4 h-4 text-blue-600 dark:text-blue-400 ${
                loading ? 'animate-spin' : ''
              }`}
            />
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-blue-600/25 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{translateText('Create New Role')}</span>
          </button>
        </div>
      </motion.div>

      {/* Pinned Left Roles Directory + Independently Scrollable Right Permissions Matrix */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row items-stretch gap-3.5 lg:overflow-hidden">
        <RolesListSidebar
          roles={scopedRoles}
          search={search}
          setSearch={setSearch}
          selectedRole={selectedRole}
          onSelectRole={setSelectedRole}
          onOpenCreateModal={handleOpenCreateModal}
          onOpenEditModal={handleOpenEditModal}
          onDeleteRole={handleDeleteRole}
        />

        <RolePermissionsMatrix
          selectedRole={selectedRole}
          permissions={permissions}
          groupedPermissions={groupedPermissions}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onTogglePermission={handleTogglePermission}
          onSaveRolePermissions={handleSaveSelectedRolePermissions}
          saving={saving}
          onCloneRole={handleCloneRole}
        />
      </div>

      <RoleModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingRoleId={editingRoleId}
        roleName={modalRoleName}
        setRoleName={setModalRoleName}
        description={modalDescription}
        setDescription={setModalDescription}
        selectedPerms={modalSelectedPerms}
        onTogglePerm={handleToggleModalPermission}
        onSave={handleSaveModal}
        saving={saving}
        groupedPermissions={groupedPermissions}
      />
    </div>
  );
};
