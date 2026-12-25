/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Merge platform/users & security/users into unified Users view matching unique.md
 */

'use client';

import React from 'react';
import { Search, Filter, Building2, CheckCircle2, X } from 'lucide-react';
import { useTranslation } from '@/components/common';

interface UserFilterToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  selectedRole: string;
  onRoleChange: (role: string) => void;
  selectedStatus?: string;
  onStatusChange?: (status: string) => void;
  selectedTenant?: string;
  onTenantChange?: (tenant: string) => void;
  dynamicRoles: Array<{ id: string; name: string; slug: string; is_system?: boolean }>;
  tenants?: Array<{ id: string | number; name?: string; company_name?: string }>;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

const SELECT_CLASS =
  'w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/40 cursor-pointer transition-all';

export function UserFilterToolbar({
  search,
  onSearchChange,
  onSearchSubmit,
  selectedRole,
  onRoleChange,
  selectedStatus = 'all',
  onStatusChange,
  selectedTenant = 'all',
  onTenantChange,
  dynamicRoles,
  tenants = [],
}: UserFilterToolbarProps) {
  const { translateText } = useTranslation();

  return (
    <div className="px-3.5 py-3 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 font-sans">
      {/* Search Input Bar */}
      <form onSubmit={onSearchSubmit} className="relative flex-1 min-w-[230px]">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder={translateText('Search by name, email, phone...')}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all font-medium"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            aria-label={translateText('Clear search')}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </form>

      {/* Filter Selects */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Organization / Tenant Filter */}
        {tenants.length > 0 && onTenantChange && (
          <div className="flex items-center gap-1.5 min-w-[170px] flex-1 sm:flex-initial">
            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={selectedTenant}
              onChange={(e) => onTenantChange(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="all">{translateText('All Organizations')}</option>
              <option value="root">{translateText('CodeBridges Root (Platform)')}</option>
              {tenants.map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.name || t.company_name || `${translateText('Tenant')} #${t.id}`}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Role Filter Select */}
        <div className="flex items-center gap-1.5 min-w-[140px] flex-1 sm:flex-initial">
          <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <select
            value={selectedRole}
            onChange={(e) => onRoleChange(e.target.value)}
            className={`${SELECT_CLASS} capitalize`}
          >
            <option value="all">{translateText('All Roles')}</option>
            {dynamicRoles.length > 0 ? (
              dynamicRoles.map((r) => (
                <option key={r.id} value={r.slug}>
                  {r.name}
                </option>
              ))
            ) : (
              <>
                <option value="super_admin">{translateText('Super Admin')}</option>
                <option value="organization">{translateText('Organization')}</option>
                <option value="employee">{translateText('Employees (Staff)')}</option>
                <option value="cashier">{translateText('Cashier')}</option>
                <option value="inventory_clerk">{translateText('Stock Clerk')}</option>
                <option value="accountant">{translateText('Accountant')}</option>
                <option value="meeting_organizer">{translateText('Meeting Coordinator')}</option>
                <option value="outlet_manager">{translateText('Store Manager')}</option>
              </>
            )}
          </select>
        </div>

        {/* Status Filter Select */}
        {onStatusChange && (
          <div className="flex items-center gap-1.5 min-w-[130px] flex-1 sm:flex-initial">
            <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={selectedStatus}
              onChange={(e) => onStatusChange(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="all">{translateText('All Status')}</option>
              <option value="active">{translateText('Active Only')}</option>
              <option value="inactive">{translateText('Inactive / Suspended')}</option>
            </select>
          </div>
        )}
      </div>
    </div>
  );
}
