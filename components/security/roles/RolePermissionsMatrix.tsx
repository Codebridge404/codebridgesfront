/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign RolePermissionsMatrix to match unique.md with Dark Mode & EN/KM
 */

'use client';

import React from 'react';
import { Check, Sparkles, RefreshCw, Key, Copy, Lock } from 'lucide-react';
import { useTranslation } from '@/components/common';
import { RoleItem } from './RolesListSidebar';

interface PermissionItem {
  id: string;
  name: string;
  group: string;
  description: string;
}

interface RolePermissionsMatrixProps {
  selectedRole: RoleItem | null;
  permissions: PermissionItem[];
  groupedPermissions: Record<string, PermissionItem[]>;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onTogglePermission: (id: string) => void;
  onSaveRolePermissions: () => void;
  saving: boolean;
  onCloneRole?: (role: RoleItem) => void;
}

export const RolePermissionsMatrix: React.FC<RolePermissionsMatrixProps> = ({
  selectedRole,
  permissions,
  groupedPermissions,
  activeTab,
  setActiveTab,
  onTogglePermission,
  onSaveRolePermissions,
  saving,
  onCloneRole,
}) => {
  const { translateText } = useTranslation();

  if (!selectedRole) {
    return (
      <div className="flex-1 min-w-0 w-full bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-12 text-center text-slate-400 flex flex-col items-center justify-center">
        <Key className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-3" />
        <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
          {translateText('Select a role to inspect permissions')}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {translateText(
            'Pick a role from the directory to review, grant, or revoke operational capabilities.'
          )}
        </p>
      </div>
    );
  }

  const permissionGroups = Object.keys(groupedPermissions);
  const currentRolePerms = selectedRole.permission_ids || [];

  const displayedGroups =
    activeTab === 'all'
      ? permissionGroups
      : permissionGroups.filter((g) => g.toLowerCase() === activeTab.toLowerCase());

  return (
    <div className="flex-1 min-w-0 w-full bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 flex flex-col gap-4 lg:h-full lg:overflow-hidden">
      {/* Role Header & Actions */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-50 tracking-tight">
              {selectedRole.name}
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                selectedRole.is_system
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {selectedRole.is_system
                ? translateText('System Role')
                : translateText('Custom Configured')}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {selectedRole.description ||
              translateText('Enterprise RBAC permission matrix for this access profile.')}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selectedRole.is_system ? (
            onCloneRole ? (
              <button
                type="button"
                onClick={() => onCloneRole(selectedRole)}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-blue-600/20 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{translateText('Clone as Custom Role')}</span>
              </button>
            ) : (
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl">
                {translateText('System Role (Protected)')}
              </span>
            )
          ) : (
            <button
              type="button"
              onClick={onSaveRolePermissions}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-50 text-white font-bold text-xs shadow-sm shadow-blue-600/20 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              {saving ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>
                {saving ? translateText('Saving Scope...') : translateText('Save Permissions')}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Protected Template Advisory for System Roles */}
      {selectedRole.is_system && (
        <div className="shrink-0 p-3 rounded-xl bg-amber-50/90 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/25 text-amber-900 dark:text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
            <span className="font-medium">
              {translateText(
                'This is a built-in system template. To customize permissions for your staff, create an organization role or clone this template.'
              )}
            </span>
          </div>
          {onCloneRole && (
            <button
              type="button"
              onClick={() => onCloneRole(selectedRole)}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-[11px] shrink-0 transition-colors cursor-pointer self-start sm:self-auto"
            >
              {translateText('Clone Template')}
            </button>
          )}
        </div>
      )}

      {/* Category Filter Tabs */}
      <div className="shrink-0 w-full min-w-0 flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'all'
              ? 'bg-blue-600 text-white shadow-xs shadow-blue-600/25'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
          }`}
        >
          {translateText('All Modules')} ({permissions.length})
        </button>
        {permissionGroups.map((grp) => (
          <button
            key={grp}
            type="button"
            onClick={() => setActiveTab(grp)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap capitalize cursor-pointer ${
              activeTab === grp
                ? 'bg-blue-600 text-white shadow-xs shadow-blue-600/25'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
            }`}
          >
            {grp} ({groupedPermissions[grp]?.length || 0})
          </button>
        ))}
      </div>

      {/* Scrollable Permissions Checkbox Grid */}
      <div className="space-y-5 overflow-y-auto custom-scrollbar flex-1 min-h-0 pr-1">
        {displayedGroups.map((grp) => {
          const pList = groupedPermissions[grp] || [];
          return (
            <div key={grp} className="space-y-2.5">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400" />
                <h4 className="font-extrabold text-xs text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                  {grp} {translateText('Module')}
                </h4>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-2.5">
                {pList.map((p) => {
                  const isChecked = currentRolePerms.includes(p.id);
                  const isInteractive = !selectedRole.is_system;

                  return (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => isInteractive && onTogglePermission(p.id)}
                      disabled={!isInteractive}
                      className={`p-3 rounded-xl border text-left flex items-start justify-between gap-3 transition-all ${
                        isInteractive ? 'cursor-pointer' : 'cursor-default opacity-85'
                      } ${
                        isChecked
                          ? 'bg-blue-50/70 dark:bg-blue-500/15 border-blue-500/35 text-blue-700 dark:text-blue-300'
                          : 'bg-slate-50/60 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-extrabold text-xs text-slate-900 dark:text-slate-50 leading-tight">
                          {p.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium line-clamp-2 mt-1">
                          {p.description}
                        </p>
                      </div>

                      <span
                        className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                          isChecked
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                        }`}
                      >
                        {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
