/**
 * Author: Antigravity Team
 * Date: 2026-12-27
 * Task: Platform Operator Control Plane & Internal Staff RBAC
 */

'use client';

import React from 'react';
import { Search, Plus, Lock, Edit, Trash2, X } from 'lucide-react';
import { useTranslation } from '@/components/common';

export interface RoleItem {
  id: string;
  company_id?: string;
  name: string;
  slug: string;
  scope?: 'platform' | 'tenant' | string;
  description: string;
  is_system: boolean;
  permission_ids: string[];
  permissions_count: number;
}

interface RolesListSidebarProps {
  roles: RoleItem[];
  search: string;
  setSearch: (val: string) => void;
  selectedRole: RoleItem | null;
  onSelectRole: (role: RoleItem) => void;
  onOpenCreateModal: () => void;
  onOpenEditModal: (role: RoleItem) => void;
  onDeleteRole: (role: RoleItem) => void;
}

export const RolesListSidebar: React.FC<RolesListSidebarProps> = ({
  roles,
  search,
  setSearch,
  selectedRole,
  onSelectRole,
  onOpenCreateModal,
  onOpenEditModal,
  onDeleteRole,
}) => {
  const { translateText } = useTranslation();
  const filteredRoles = roles.filter(
    (r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.slug.toLowerCase().includes(search.toLowerCase()) ||
      (r.description && r.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <aside className="w-full lg:w-72 xl:w-80 bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 flex flex-col gap-3 shrink-0 lg:h-full lg:overflow-hidden">
      <div className="flex items-center justify-between shrink-0">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-50 flex items-center gap-2">
          <span>{translateText('Roles Directory')}</span>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold tabular-nums">
            {roles.length}
          </span>
        </h3>
        <button
          type="button"
          onClick={onOpenCreateModal}
          className="p-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer"
          title={translateText('Create New Role')}
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div className="relative shrink-0">
        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder={translateText('Filter roles by title...')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-8 pr-7 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="space-y-2 overflow-y-auto custom-scrollbar flex-1 min-h-0 pr-0.5">
        {filteredRoles.length === 0 ? (
          <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-6">
            {translateText('No roles found.')}
          </p>
        ) : (
          filteredRoles.map((r) => {
            const isSelected = selectedRole?.id === r.id;
            return (
              <div
                key={r.id}
                onClick={() => onSelectRole(r)}
                className={`p-3 rounded-xl border transition-all cursor-pointer flex flex-col gap-1.5 ${
                  isSelected
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-600/25'
                    : 'bg-slate-50/70 dark:bg-slate-900/60 border-slate-200/70 dark:border-slate-800 hover:bg-slate-100/90 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-extrabold text-xs tracking-tight min-w-0">
                    {r.is_system && (
                      <Lock
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                    )}
                    <span className="truncate">{r.name}</span>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {r.permission_ids?.length ?? r.permissions_count ?? 0} {translateText('perms')}
                  </span>
                </div>

                <p
                  className={`text-[11px] line-clamp-1 ${
                    isSelected ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {r.description || translateText('System access role template')}
                </p>

                <div
                  className={`flex items-center justify-between pt-1 border-t ${
                    isSelected ? 'border-white/15' : 'border-slate-200/60 dark:border-slate-800'
                  }`}
                >
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      isSelected ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {r.is_system
                      ? translateText('Built-in Template')
                      : translateText('Tenant Custom Role')}
                  </span>

                  {!r.is_system && (
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => onOpenEditModal(r)}
                        className={`p-1 rounded-md transition-colors cursor-pointer ${
                          isSelected
                            ? 'text-white hover:bg-white/15'
                            : 'text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-white dark:hover:bg-slate-800'
                        }`}
                        title={translateText('Edit metadata')}
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRole(r)}
                        className={`p-1 rounded-md transition-colors cursor-pointer ${
                          isSelected
                            ? 'text-white hover:bg-white/15'
                            : 'text-rose-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15'
                        }`}
                        title={translateText('Delete custom role')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
