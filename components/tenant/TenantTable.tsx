/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: SuperAdmin Frontend Part B - Pass Trial & Domains actions through TenantTable
 */

'use client';

import React from 'react';
import { Building2, Plus } from 'lucide-react';
import { Tenant } from './types';
import { TenantTableRow } from './TenantTableRow';
import { useTranslation } from '@/components/common';

interface TenantTableProps {
  tenants: Tenant[];
  loading: boolean;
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
  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs hover:border-slate-300/80 transition-all overflow-hidden font-sans">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50/60 border-b border-slate-200/80 text-[10px] uppercase font-black text-slate-500 tracking-wider">
              <th className="px-5 py-3.5">{translateText('Store Organization')}</th>
              <th className="px-4 py-3.5">{translateText('Workspace Owner')}</th>
              <th className="px-4 py-3.5">{translateText('Client Tier')}</th>
              <th className="px-4 py-3.5">{translateText('Status')}</th>
              <th className="px-4 py-3.5">{translateText('Subscription')}</th>
              <th className="px-4 py-3.5">{translateText('Quotas (Stores/Reg/Users)')}</th>
              <th className="px-4 py-3.5 text-right">{translateText('Actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-transparent">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-slate-400 font-bold">
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-brand border-t-transparent rounded-full animate-spin" />
                    <span>{translateText('Loading tenant records from database...')}</span>
                  </div>
                </td>
              </tr>
            ) : tenants.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-16 text-center">
                  <div className="max-w-sm mx-auto space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-brand-subtle text-brand flex items-center justify-center mx-auto">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <div>
                       <h3 className="text-sm font-bold text-slate-800">{translateText('No organizations found')}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{translateText('Try adjusting your filters or register a new client.')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenCreateModal}
                      className="px-4 py-2 rounded-xl bg-brand text-white font-extrabold text-xs hover:bg-brand-hover shadow-md shadow-brand/25 transition-all inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{translateText('Create First Tenant')}</span>
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              tenants.map((tenant) => (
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
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      {!loading && tenants.length > 0 && (
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs text-slate-500">
          <span>{translateText('Showing')} <strong className="text-slate-800 font-bold">{tenants.length}</strong> {translateText('client organizations')}</span>
        </div>
      )}
    </div>
  );
}
