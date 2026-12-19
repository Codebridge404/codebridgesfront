/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: SuperAdmin Frontend Part B - Add Trial & Domains row actions (FE #8, #41)
 */

'use client';

import React from 'react';
import {
  UserCheck,
  Phone,
  Store,
  Monitor,
  Users,
  Eye,
  LogIn,
  Edit,
  CreditCard,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Layers,
  CalendarClock,
  Globe,
} from 'lucide-react';
import { Tenant, TIER_CONFIG, STATUS_CONFIG } from './types';
import { useTranslation } from '@/components/common';

interface TenantTableRowProps {
  tenant: Tenant;
  onOpenDrawer: (tenant: Tenant) => void;
  onOpenImpersonate: (tenant: Tenant) => void;
  onOpenEdit: (tenant: Tenant, e: React.MouseEvent) => void;
  onOpenSub: (tenant: Tenant, e: React.MouseEvent) => void;
  onOpenTrial: (tenant: Tenant, e: React.MouseEvent) => void;
  onOpenDomains: (tenant: Tenant, e: React.MouseEvent) => void;
  onToggleSuspend: (tenant: Tenant, e: React.MouseEvent) => void;
  onDelete: (tenant: Tenant, e: React.MouseEvent) => void;
}

export function TenantTableRow({
  tenant,
  onOpenDrawer,
  onOpenImpersonate,
  onOpenEdit,
  onOpenSub,
  onOpenTrial,
  onOpenDomains,
  onToggleSuspend,
  onDelete,
}: TenantTableRowProps) {
  const { translateText } = useTranslation();
  const tierConf = TIER_CONFIG[tenant.client_tier] || TIER_CONFIG.free_personal;
  const statusConf = STATUS_CONFIG[tenant.status] || STATUS_CONFIG.active;
  const TierIcon = tierConf.icon;

  let rawMods = tenant.enabled_modules;
  if (typeof rawMods === 'string') {
    try { rawMods = JSON.parse(rawMods); } catch { rawMods = []; }
  }
  const enabledCount = Array.isArray(rawMods) ? rawMods.length : 0;

  return (
    <tr
      onClick={() => onOpenDrawer(tenant)}
      className="hover:bg-slate-50/60 transition-colors border-b border-slate-100/80 cursor-pointer"
    >
      {/* Company Column */}
      <td className="px-5 py-3.5">
        <div className="flex flex-col gap-0.5">
          <span className="font-bold text-slate-900 flex items-center gap-1.5">
            <TierIcon className="w-4 h-4 text-brand" />
            {tenant.name}
          </span>
          <span className="text-slate-400 font-mono text-[10px]">{tenant.company_code} · {tenant.slug}</span>
        </div>
      </td>

      {/* Owner Column */}
      <td className="px-4 py-3.5">
        {tenant.owner ? (
          <div className="flex flex-col gap-0.5">
            <span className="font-extrabold text-slate-900 flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-brand shrink-0" />
              {tenant.owner.name}
            </span>
            <span className="text-slate-500 font-medium text-[10px] truncate max-w-[160px]">
              {tenant.owner.email}
            </span>
            {tenant.owner.phone && (
              <span className="text-slate-400 font-mono text-[9px] flex items-center gap-1">
                <Phone className="w-2.5 h-2.5 text-slate-400" />
                <span>{tenant.owner.phone}</span>
              </span>
            )}
          </div>
        ) : (
          <span className="text-slate-400 italic text-xs">
            {translateText('No assigned owner')}
          </span>
        )}
      </td>

      {/* Tier */}
      <td className="px-4 py-3.5">
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${tierConf.color}`}>
          {translateText(tierConf.label)}
        </span>
      </td>

      {/* Status */}
      <td className="px-4 py-3.5">
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${statusConf.color}`}>
          {translateText(statusConf.label)}
        </span>
      </td>

      {/* Subscription Plan & Licensed Modules */}
      <td className="px-4 py-3.5">
        <div>
          {tenant.subscription ? (
            <div>
              <div className="font-semibold text-slate-800 text-xs">{tenant.subscription.plan_name}</div>
              <div className="text-slate-400 font-mono text-[10px]">
                ${tenant.subscription.price}/{tenant.subscription.billing_cycle.slice(0, 2)}
              </div>
            </div>
          ) : (
            <span className="text-slate-400 text-xs">
              {translateText('Standard Tier')}
            </span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDrawer(tenant);
            }}
            className="mt-1 px-2 py-0.5 rounded-md bg-brand-subtle text-brand border border-brand/20 text-[10px] font-black flex items-center gap-1 hover:bg-brand hover:text-white transition-all cursor-pointer w-fit"
            title={translateText('Configure Licensed Modules')}
          >
            <Layers className="w-2.5 h-2.5" />
            <span>
              {enabledCount > 0
                ? `${enabledCount} ${translateText('Modules')}`
                : translateText('License Modules')}
            </span>
          </button>
        </div>
      </td>

      {/* Quotas */}
      <td className="px-4 py-3.5 text-slate-600 font-semibold text-xs">
        <div className="flex items-center gap-3">
          <span title={translateText('Max Outlets')} className="inline-flex items-center gap-1">
            <Store className="w-3.5 h-3.5 text-slate-400" />
            <span>{tenant.max_outlets}</span>
          </span>
          <span title={translateText('Max Registers')} className="inline-flex items-center gap-1">
            <Monitor className="w-3.5 h-3.5 text-slate-400" />
            <span>{tenant.max_registers}</span>
          </span>
          <span title={translateText('Max Users')} className="inline-flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            <span>{tenant.max_users}</span>
          </span>
        </div>
      </td>

      {/* Actions */}
      <td className="px-4 py-3.5">
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDrawer(tenant);
            }}
            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
            title={translateText('License Modules & Details')}
          >
            <Layers className="w-4 h-4 text-brand" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenImpersonate(tenant);
            }}
            className="p-1.5 rounded-lg text-brand hover:text-brand-hover hover:bg-brand-subtle transition-colors cursor-pointer"
            title={translateText('Login as Tenant')}
          >
            <LogIn className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => onOpenEdit(tenant, e)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-brand hover:bg-brand-subtle transition-colors cursor-pointer"
            title={translateText('Edit Quotas & Owner')}
          >
            <Edit className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => onOpenSub(tenant, e)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
            title={translateText('Subscription')}
            aria-label={translateText('Subscription')}
          >
            <CreditCard className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => onOpenTrial(tenant, e)}
            className="px-2 py-1 rounded-lg text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 text-[10px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
            title={translateText('Extend Trial / VIP Pass')}
            aria-label={translateText('Extend Trial')}
          >
            <CalendarClock className="w-3.5 h-3.5" />
            <span>{translateText('Trial')}</span>
          </button>

          <button
            type="button"
            onClick={(e) => onOpenDomains(tenant, e)}
            className="px-2 py-1 rounded-lg text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200/80 text-[10px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
            title={translateText('Manage Custom Domains & SSL')}
            aria-label={translateText('Manage Domains')}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{translateText('Domains')}</span>
          </button>

          <button
            type="button"
            onClick={(e) => onToggleSuspend(tenant, e)}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              tenant.status === 'suspended'
                ? 'text-emerald-600 hover:bg-emerald-50'
                : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
            }`}
            title={
              tenant.status === 'suspended'
                ? translateText('Reactivate')
                : translateText('Suspend')
            }
          >
            {tenant.status === 'suspended' ? <ShieldCheck className="w-4 h-4" /> : <ShieldOff className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={(e) => onDelete(tenant, e)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
            title={translateText('Delete Tenant')}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}
