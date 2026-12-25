/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Expand Super Admin Tenants data grid with dedicated columns for all tenant fields
 */

'use client';

import React from 'react';
import { Building2, Plus } from 'lucide-react';
import { Tenant } from './types';
import { TenantTableRow, TenantGridCard } from './TenantTableRow';
import { useTranslation } from '@/components/common';

interface TenantTableProps {
  tenants: Tenant[];
  loading: boolean;
  viewMode: 'table' | 'grid';
  onOpenCreateModal: () => void;
  onOpenDrawer: (tenant: Tenant) => void;
  onOpenImpersonate: (tenant: Tenant) => void;
  onOpenEdit: (tenant: Tenant, e: React.MouseEvent) => void;
  onOpenSub: (tenant: Tenant, e: React.MouseEvent) => void;
  onOpenTrial: (tenant: Tenant, e: React.MouseEvent) => void;
  onOpenDomains: (tenant: Tenant, e: React.MouseEvent) => void;
  onToggleSuspend: (tenant: Tenant, e: React.MouseEvent) => void;
  onDelete: (tenant: Tenant, e: React.MouseEvent) => void;
}

export function TenantTable({
  tenants,
  loading,
  viewMode,
  onOpenCreateModal,
  onOpenDrawer,
  onOpenImpersonate,
  onOpenEdit,
  onOpenSub,
  onOpenTrial,
  onOpenDomains,
  onToggleSuspend,
  onDelete,
}: TenantTableProps) {
  const { translateText } = useTranslation();

  if (loading) {
    return (
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-12 text-center">
        <div className="flex items-center justify-center gap-2.5 text-slate-500 dark:text-slate-400 text-xs font-bold">
          <div className="w-4 h-4 border-2 border-blue-600 dark:border-blue-400 border-t-transparent rounded-full animate-spin" />
          <span>{translateText('Loading tenant records from database...')}</span>
        </div>
      </div>
    );
  }

  if (tenants.length === 0) {
    return (
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] px-6 py-16 text-center">
        <div className="max-w-sm mx-auto space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {translateText('No organizations found')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {translateText('Try adjusting your filters or register a new client.')}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm shadow-blue-600/25 transition-all inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{translateText('Create First Tenant')}</span>
          </button>
        </div>
      </div>
    );
  }

  if (viewMode === 'grid') {
    return (
      <div className="space-y-3 font-sans">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {tenants.map((tenant) => (
            <TenantGridCard
              key={tenant.id}
              tenant={tenant}
              onOpenDrawer={onOpenDrawer}
              onOpenImpersonate={onOpenImpersonate}
              onOpenEdit={onOpenEdit}
              onOpenSub={onOpenSub}
              onOpenTrial={onOpenTrial}
              onOpenDomains={onOpenDomains}
              onToggleSuspend={onToggleSuspend}
              onDelete={onDelete}
            />
          ))}
        </div>

        <div className="px-4 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>
            {translateText('Showing')}{' '}
            <strong className="text-slate-900 dark:text-slate-100 font-bold">
              {tenants.length}
            </strong>{' '}
            {translateText('client organizations')}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all overflow-hidden font-sans">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1850px] text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50/90 dark:bg-slate-900/80 border-b border-slate-200/80 dark:border-slate-800 text-[10px] uppercase font-extrabold text-slate-500 dark:text-slate-400 tracking-wider whitespace-nowrap">
              <th className="px-4 py-3">{translateText('Store Organization')}</th>
              <th className="px-3.5 py-3">{translateText('Business Type')}</th>
              <th className="px-3.5 py-3">{translateText('Contact')}</th>
              <th className="px-3.5 py-3">{translateText('Location')}</th>
              <th className="px-3 py-3">{translateText('Currency')}</th>
              <th className="px-3.5 py-3">{translateText('Workspace Owner')}</th>
              <th className="px-3 py-3">{translateText('Client Tier')}</th>
              <th className="px-3 py-3">{translateText('Status')}</th>
              <th className="px-3 py-3">{translateText('Trial Ends')}</th>
              <th className="px-3.5 py-3">{translateText('Subscription')}</th>
              <th className="px-3.5 py-3">{translateText('Licensed Modules')}</th>
              <th className="px-3 py-3">{translateText('Stores')}</th>
              <th className="px-3 py-3">{translateText('Users')}</th>
              <th className="px-3 py-3">{translateText('Registers')}</th>
              <th className="px-3 py-3">{translateText('Joined')}</th>
              <th className="px-4 py-3 text-right sticky right-0 z-10 bg-slate-50 dark:bg-slate-900 border-l border-slate-200/70 dark:border-slate-800 shadow-[-6px_0_12px_-8px_rgba(15,23,42,0.12)]">
                {translateText('Actions')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 bg-transparent">
            {tenants.map((tenant) => (
              <TenantTableRow
                key={tenant.id}
                tenant={tenant}
                onOpenDrawer={onOpenDrawer}
                onOpenImpersonate={onOpenImpersonate}
                onOpenEdit={onOpenEdit}
                onOpenSub={onOpenSub}
                onOpenTrial={onOpenTrial}
                onOpenDomains={onOpenDomains}
                onToggleSuspend={onToggleSuspend}
                onDelete={onDelete}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>
          {translateText('Showing')}{' '}
          <strong className="text-slate-900 dark:text-slate-100 font-bold">
            {tenants.length}
          </strong>{' '}
          {translateText('client organizations')}
        </span>
      </div>
    </div>
  );
}
