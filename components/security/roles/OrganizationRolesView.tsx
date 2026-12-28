/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShieldCheck, RefreshCw, Users, Building2, Plus } from 'lucide-react';
import {
  getRolesApi,
  getPermissionsApi,
  createRoleApi,
  updateRoleApi,
  cloneRoleApi,
  deleteRoleApi,
  getAuthUser,
} from '@/lib/api';
import { RoleItem, RolesListSidebar } from './RolesListSidebar';
import { RolePermissionsMatrix } from './RolePermissionsMatrix';
import { RoleModal } from './RoleModal';
import { useConfirm, useToast, useTranslation } from '@/components/common';

export const OrganizationRolesView: React.FC = () => {
  const confirm = useConfirm();
  const toast = useToast();
  const { translateText } = useTranslation();

  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [groupedPermissions, setGroupedPermissions] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState<RoleItem | null>(null);
  const [activeTab, setActiveTab] = useState<string>('all');
  const [orgName, setOrgName] = useState<string>('Primary Organization');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalRoleName, setModalRoleName] = useState('');
  const [modalDescription, setModalDescription] = useState('');
  const [modalSelectedPerms, setModalSelectedPerms] = useState<string[]>([]);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [cloningRole, setCloningRole] = useState<RoleItem | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [rolesRes, permsRes] = await Promise.all([getRolesApi(), getPermissionsApi()]);

      if ((rolesRes?.success || rolesRes?.status === 'success') && rolesRes?.data) {
        setRoles(rolesRes.data);
        if (rolesRes.data.length > 0 && !selectedRole) {
          setSelectedRole(rolesRes.data[0]);
        } else if (selectedRole) {
          const updated = rolesRes.data.find((r: RoleItem) => r.id === selectedRole.id);
          if (updated) setSelectedRole(updated);
        }
      }

      if (permsRes?.success || permsRes?.status === 'success') {
        setPermissions(permsRes.data || []);
        setGroupedPermissions(permsRes.grouped || {});
      }
    } catch (err) {
      console.error('Failed to load organization roles/permissions:', err);
      toast.error(translateText('Failed to load organization roles and permissions matrix.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const active =
        localStorage.getItem('active_org') ||
        localStorage.getItem('cb_active_org_name') ||
        getAuthUser()?.tenant_name ||
        getAuthUser()?.company_name ||
        'Primary Organization';
      setOrgName(active);
    }
    loadData();
     
  }, []);

  const broadcastRolesUpdated = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('cb_roles_updated', { detail: { timestamp: Date.now() } })
      );
    }
  };

  const handleTogglePermission = (permId: string) => {
    if (!selectedRole) return;
    if (selectedRole.is_system) {
      toast.warning(
        translateText(
          'System default roles are read-only templates. Clone or create a custom role to edit permissions.'
        )
      );
      return;
    }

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
    if (selectedRole.is_system) {
      toast.warning(translateText('System default roles are protected and cannot be modified.'));
      return;
    }

    try {
      setSaving(true);
      const res = await updateRoleApi(selectedRole.id, {
        permission_ids: selectedRole.permission_ids,
      });
      if (res.success || res.status === 'success') {
        toast.success(
          `${translateText('Permissions updated for custom role')} "${selectedRole.name}".`
        );
        broadcastRolesUpdated();
        await loadData();
      } else {
        toast.error(res.message || translateText('Failed to update role permissions.'));
      }
    } catch (err: any) {
      console.error('Error updating permissions:', err);
      toast.error(
        err?.message || translateText('An error occurred while saving role permissions.')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleOpenCreateModal = () => {
    setEditingRoleId(null);
    setCloningRole(null);
    setModalRoleName('');
    setModalDescription('');
    setModalSelectedPerms([]);
    setIsModalOpen(true);
  };

  const handleCloneRole = (role: RoleItem) => {
    setEditingRoleId(null);
    setCloningRole(role);
    setModalRoleName(`${role.name} (${translateText('Custom')})`);
    setModalDescription(
      role.description
        ? `${translateText('Customized based on')} ${role.name}`
        : `${translateText('Custom role based on')} ${role.name}`
    );
    setModalSelectedPerms(role.permission_ids ? [...role.permission_ids] : []);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (role: RoleItem) => {
    if (role.is_system) {
      toast.warning(
        translateText(
          'System default roles cannot be edited directly. Use "Clone as Custom Role" instead.'
        )
      );
      return;
    }
    setCloningRole(null);
    setEditingRoleId(role.id);
    setModalRoleName(role.name);
    setModalDescription(role.description || '');
    setModalSelectedPerms(role.permission_ids || []);
    setIsModalOpen(true);
  };

  const handleSaveModalRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalRoleName.trim()) {
      toast.error(translateText('Role name is required.'));
      return;
    }

    try {
      setSaving(true);
      if (editingRoleId) {
        const res = await updateRoleApi(editingRoleId, {
          name: modalRoleName.trim(),
          description: modalDescription.trim(),
          permission_ids: modalSelectedPerms,
        });
        if (res.success || res.status === 'success') {
          toast.success(
            `${translateText('Role')} "${modalRoleName}" ${translateText('updated successfully.')}`
          );
          setIsModalOpen(false);
          broadcastRolesUpdated();
          await loadData();
        } else {
          toast.error(res.message || translateText('Failed to update role.'));
        }
      } else if (cloningRole) {
        const cloneRes = await cloneRoleApi(cloningRole.id, {
          name: modalRoleName.trim(),
          description: modalDescription.trim(),
        });
        if (cloneRes.success || cloneRes.status === 'success') {
          const clonedId = cloneRes?.data?.id ?? cloneRes?.data?.uuid;
          const sourcePermSet = new Set((cloningRole.permission_ids || []).map(String));
          const selectedPermSet = new Set(modalSelectedPerms.map(String));
          const permsModified =
            sourcePermSet.size !== selectedPermSet.size ||
            Array.from(selectedPermSet).some((pid) => !sourcePermSet.has(pid));

          if (clonedId && permsModified) {
            await updateRoleApi(String(clonedId), {
              permission_ids: modalSelectedPerms,
            });
          }

          toast.success(
            `${translateText('Custom role')} "${modalRoleName}" ${translateText('cloned successfully.')}`
          );
          setCloningRole(null);
          setIsModalOpen(false);
          broadcastRolesUpdated();
          await loadData();
        } else {
          toast.error(cloneRes.message || translateText('Failed to clone role.'));
        }
      } else {
        const res = await createRoleApi({
          name: modalRoleName.trim(),
          description: modalDescription.trim(),
          permission_ids: modalSelectedPerms,
        });
        if (res.success || res.status === 'success') {
          toast.success(
            `${translateText('Custom role')} "${modalRoleName}" ${translateText('created successfully.')}`
          );
          setIsModalOpen(false);
          broadcastRolesUpdated();
          await loadData();
        } else {
          toast.error(res.message || translateText('Failed to create custom role.'));
        }
      }
    } catch (err: any) {
      console.error('Error saving role:', err);
      toast.error(err?.message || translateText('An error occurred while saving role.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRole = async (role: RoleItem) => {
    if (role.is_system) {
      toast.warning(translateText('System default roles are protected and cannot be deleted.'));
      return;
    }

    const confirmed = await confirm({
      title: translateText('Delete Custom Role'),
      description: translateText(
        'Are you sure you want to permanently delete this custom role? Staff currently assigned to this role will lose their granted permissions until reassigned.'
      ),
      variant: 'danger',
      confirmText: translateText('Delete Role'),
      cancelText: translateText('Cancel'),
    });
    if (!confirmed) return;

    try {
      setSaving(true);
      const res = await deleteRoleApi(role.id);
      if (res.success || res.status === 'success') {
        toast.success(
          `${translateText('Role')} "${role.name}" ${translateText('removed successfully.')}`
        );
        if (selectedRole?.id === role.id) {
          setSelectedRole(null);
        }
        broadcastRolesUpdated();
        await loadData();
      } else {
        toast.error(res.message || translateText('Failed to delete role.'));
      }
    } catch (err: any) {
      console.error('Error deleting role:', err);
      toast.error(err?.message || translateText('An error occurred while deleting role.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleModalPerm = (permId: string) => {
    setModalSelectedPerms((prev) =>
      prev.includes(permId) ? prev.filter((id) => id !== permId) : [...prev, permId]
    );
  };

  return (
    <div className="w-full max-w-full space-y-5 font-sans pb-12">
      {/* Compact Executive Header */}
      <header className="relative overflow-hidden rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 px-5 py-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.12)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(59,130,246,0.14)_0%,transparent_70%)]"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand to-indigo-600 text-white shadow-md shadow-brand/20 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 tracking-tight truncate">
                  {translateText('Dynamic Roles & RBAC')}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80">
                  <Building2 className="w-3 h-3 text-brand dark:text-blue-400" />
                  <span suppressHydrationWarning>{orgName}</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 line-clamp-1">
                {translateText(
                  'Define custom enterprise roles, configure granular permissions across business modules, and control staff register capabilities.'
                )}
              </p>
            </div>
          </div>

          {/* Action Controls & Navigation */}
          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto shrink-0">
            <Link
              href="/organization/staff"
              className="px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Users className="w-4 h-4 text-brand dark:text-blue-400" />
              <span>{translateText('Staff Directory')}</span>
            </Link>

            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              title={translateText('Refresh Roles & Permissions')}
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? 'animate-spin text-brand dark:text-blue-400' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="px-4 py-2.5 rounded-2xl bg-brand hover:bg-brand-hover text-white font-extrabold text-xs transition-all flex items-center gap-2 shadow-sm shadow-brand/20 cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>{translateText('Create Custom Role')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Studio View: Roles Sidebar + Permissions Matrix */}
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        <RolesListSidebar
          roles={roles}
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

      {/* Create / Edit Role Modal */}
      <RoleModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingRoleId={editingRoleId}
        roleName={modalRoleName}
        setRoleName={setModalRoleName}
        description={modalDescription}
        setDescription={setModalDescription}
        selectedPerms={modalSelectedPerms}
        onTogglePerm={handleToggleModalPerm}
        onSave={handleSaveModalRole}
        saving={saving}
        groupedPermissions={groupedPermissions}
      />
    </div>
  );
};
