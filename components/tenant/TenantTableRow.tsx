/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Expand Super Admin Tenants data grid with dedicated columns for all tenant fields
 */

'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
  UserCheck,
  Phone,
  Mail,
  MapPin,
  Store,
  Monitor,
  Users,
  LogIn,
  Edit,
  CreditCard,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Layers,
  CalendarClock,
  Globe,
  Calendar,
  Briefcase,
  Coins,
} from 'lucide-react';
import { Tenant, TIER_CONFIG, STATUS_CONFIG } from './types';
import { useTranslation } from '@/components/common';

export interface TenantRowActionProps {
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

function parseModules(raw: Tenant['enabled_modules']): string[] {
  if (Array.isArray(raw)) return raw.filter(Boolean).map(String);
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(Boolean).map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function formatShortDate(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatBusinessType(tenant: Tenant): string | null {
  if (tenant.business_profile?.label && typeof tenant.business_profile.label === 'string') {
    return tenant.business_profile.label;
  }
  if (!tenant.business_type) return null;
  return tenant.business_type
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatModuleSlug(slug: string): string {
  return slug
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function QuotaCell({
  icon: Icon,
  used,
  max,
}: {
  icon: React.ComponentType<{ className?: string }>;
  used?: number;
  max: number;
}) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 0;
  const hasUsed = typeof used === 'number';
  const pct = hasUsed && safeMax > 0 ? Math.min(100, Math.round((used / safeMax) * 100)) : 0;
  const barColor =
    pct >= 90
      ? 'bg-rose-500'
      : pct >= 70
        ? 'bg-amber-500'
        : 'bg-blue-500 dark:bg-blue-400';

  return (
    <div className="min-w-[72px] space-y-1">
      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 tabular-nums">
        <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span>{hasUsed ? `${used}/${safeMax}` : safeMax}</span>
      </div>
      {hasUsed && safeMax > 0 && (
        <div className="h-1 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}

function QuotaRow({
  icon: Icon,
  label,
  used,
  max,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  used?: number;
  max: number;
}) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 0;
  const hasUsed = typeof used === 'number';
  const pct = hasUsed && safeMax > 0 ? Math.min(100, Math.round((used / safeMax) * 100)) : 0;
  const barColor =
    pct >= 90
      ? 'bg-rose-500'
      : pct >= 70
        ? 'bg-amber-500'
        : 'bg-blue-500 dark:bg-blue-400';

  return (
    <div className="space-y-0.5">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 font-medium">
          <Icon className="w-3 h-3 shrink-0" />
          <span>{label}</span>
        </span>
        <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
          {hasUsed ? `${used}/${safeMax}` : safeMax}
        </span>
      </div>
      {hasUsed && safeMax > 0 && (
        <div className="h-1 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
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
}: TenantRowActionProps) {
  const { translateText } = useTranslation();
  const tierConf = TIER_CONFIG[tenant.client_tier] || TIER_CONFIG.free_personal;
  const statusConf = STATUS_CONFIG[tenant.status] || STATUS_CONFIG.active;
  const TierIcon = tierConf.icon;

  const modules = parseModules(tenant.enabled_modules);
  const businessLabel = formatBusinessType(tenant);
  const joinedDate = formatShortDate(tenant.created_at);
  const trialEnd = formatShortDate(tenant.trial_ends_at || tenant.subscription?.trial_ends_at);
  const subExpires = formatShortDate(tenant.subscription?.expires_at);
  const subStatusConf =
    tenant.subscription?.status &&
    STATUS_CONFIG[tenant.subscription.status as keyof typeof STATUS_CONFIG];

  return (
    <tr
      onClick={() => onOpenDrawer(tenant)}
      className="group hover:bg-slate-50/90 dark:hover:bg-slate-800/45 transition-colors border-b border-slate-100 dark:border-slate-800/80 cursor-pointer align-top"
    >
      {/* 1. Store Organization */}
      <td className="px-4 py-3.5 min-w-[210px]">
        <div className="flex items-start gap-2.5">
          {tenant.logo_url ? (
            <img
              src={tenant.logo_url}
              alt={tenant.name}
              className="w-8 h-8 rounded-xl object-cover border border-slate-200/80 dark:border-slate-700 shrink-0 mt-0.5"
            />
          ) : (
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
              <TierIcon className="w-4 h-4" />
            </div>
          )}
          <div className="min-w-0 space-y-0.5">
            <div className="font-extrabold text-slate-900 dark:text-slate-50 text-xs leading-snug">
              {tenant.name}
            </div>
            {tenant.legal_name && tenant.legal_name !== tenant.name && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate max-w-[175px]">
                {tenant.legal_name}
              </div>
            )}
            <div className="text-slate-400 dark:text-slate-500 font-mono text-[10px] truncate max-w-[180px]">
              {tenant.company_code || `#${tenant.id}`} · {tenant.slug}
            </div>
          </div>
        </div>
      </td>

      {/* 2. Business Type */}
      <td className="px-3.5 py-3.5 whitespace-nowrap">
        {businessLabel ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold">
            <Briefcase className="w-3 h-3 text-slate-400" />
            {businessLabel}
          </span>
        ) : (
          <span className="text-slate-400 dark:text-slate-500">—</span>
        )}
      </td>

      {/* 3. Contact (Email & Phone) */}
      <td className="px-3.5 py-3.5 min-w-[175px]">
        <div className="space-y-1 text-[11px]">
          {tenant.email && (
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium">
              <Mail className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate max-w-[160px]" title={tenant.email}>
                {tenant.email}
              </span>
            </div>
          )}
          {tenant.phone && (
            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-mono">
              <Phone className="w-3 h-3 text-slate-400 shrink-0" />
              <span>{tenant.phone}</span>
            </div>
          )}
          {!tenant.email && !tenant.phone && (
            <span className="text-slate-400 dark:text-slate-500">—</span>
          )}
        </div>
      </td>

      {/* 4. Location (Address & Country) */}
      <td className="px-3.5 py-3.5 min-w-[160px]">
        <div className="space-y-1 text-[11px]">
          {tenant.address ? (
            <div
              className="flex items-start gap-1.5 text-slate-600 dark:text-slate-300 leading-snug"
              title={tenant.address}
            >
              <MapPin className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
              <span className="line-clamp-2 max-w-[155px]">{tenant.address}</span>
            </div>
          ) : null}
          {tenant.country ? (
            <span className="inline-block px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold">
              {tenant.country}
            </span>
          ) : null}
          {!tenant.address && !tenant.country && (
            <span className="text-slate-400 dark:text-slate-500">—</span>
          )}
        </div>
      </td>

      {/* 5. Currency */}
      <td className="px-3 py-3.5 whitespace-nowrap">
        {tenant.currency ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50/80 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
            <Coins className="w-3 h-3" />
            {tenant.currency}
          </span>
        ) : (
          <span className="text-slate-400 dark:text-slate-500">—</span>
        )}
      </td>

      {/* 6. Workspace Owner */}
      <td className="px-3.5 py-3.5 min-w-[175px]">
        {tenant.owner ? (
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="font-bold text-slate-900 dark:text-slate-100 text-xs truncate max-w-[130px]">
                {tenant.owner.name}
              </span>
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  tenant.owner.is_active ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
                title={
                  tenant.owner.is_active ? translateText('Active') : translateText('Inactive')
                }
              />
            </div>
            <div
              className="text-slate-500 dark:text-slate-400 text-[11px] truncate max-w-[165px]"
              title={tenant.owner.email}
            >
              {tenant.owner.email}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {tenant.owner.phone && (
                <span className="text-slate-400 dark:text-slate-500 font-mono text-[10px]">
                  {tenant.owner.phone}
                </span>
              )}
              {tenant.owner.role && (
                <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[9px] font-bold uppercase">
                  {tenant.owner.role}
                </span>
              )}
            </div>
          </div>
        ) : (
          <span className="text-slate-400 dark:text-slate-500 italic text-xs">
            {translateText('No assigned owner')}
          </span>
        )}
      </td>

      {/* 7. Client Tier */}
      <td className="px-3 py-3.5 whitespace-nowrap">
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${tierConf.color}`}
        >
          <TierIcon className="w-2.5 h-2.5" />
          {translateText(tierConf.label)}
        </span>
      </td>

      {/* 8. Status */}
      <td className="px-3 py-3.5 whitespace-nowrap">
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${statusConf.color}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${statusConf.dotColor}`} />
          {translateText(statusConf.label)}
        </span>
      </td>

      {/* 9. Trial Ends */}
      <td className="px-3 py-3.5 whitespace-nowrap">
        {trialEnd ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 px-2 py-0.5 rounded-md font-mono">
            <CalendarClock className="w-3 h-3 shrink-0" />
            <span>{trialEnd}</span>
          </span>
        ) : (
          <span className="text-slate-400 dark:text-slate-500">—</span>
        )}
      </td>

      {/* 10. Subscription Plan */}
      <td className="px-3.5 py-3.5 min-w-[165px]">
        {tenant.subscription ? (
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-slate-900 dark:text-slate-100 text-xs">
                {tenant.subscription.plan_name}
              </span>
              {tenant.subscription.status === 'active' && tenant.subscription.cancel_at_period_end ? (
                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase border bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30">
                  {translateText('Cancellation Scheduled')}
                </span>
              ) : subStatusConf ? (
                <span
                  className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase border ${subStatusConf.color}`}
                >
                  {translateText(subStatusConf.label)}
                </span>
              ) : null}
            </div>
            <div className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
              ${Number(tenant.subscription.price ?? 0).toLocaleString()}/
              {tenant.subscription.billing_cycle}
            </div>
            {subExpires && (
              <div
                className={`text-[10px] ${
                  tenant.subscription.status === 'active' && tenant.subscription.cancel_at_period_end
                    ? 'text-amber-600 dark:text-amber-400 font-semibold'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {tenant.subscription.status === 'active' && tenant.subscription.cancel_at_period_end
                  ? translateText('Access ends on')
                  : translateText('Expires')}{' '}
                {subExpires}
              </div>
            )}
          </div>
        ) : (
          <span className="text-slate-400 dark:text-slate-500 text-xs font-medium">
            {translateText('Standard Tier')}
          </span>
        )}
      </td>

      {/* 11. Licensed Modules */}
      <td className="px-3.5 py-3.5 min-w-[185px]">
        <div className="flex flex-wrap items-center gap-1">
          {modules.slice(0, 3).map((mod) => (
            <span
              key={mod}
              className="px-1.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-semibold"
            >
              {formatModuleSlug(mod)}
            </span>
          ))}
          {modules.length > 3 && (
            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
              +{modules.length - 3}
            </span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDrawer(tenant);
            }}
            className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white text-[10px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
            title={translateText('Configure Licensed Modules')}
          >
            <Layers className="w-2.5 h-2.5" />
            <span>
              {modules.length > 0
                ? `${modules.length} ${translateText('Modules')}`
                : translateText('License Modules')}
            </span>
          </button>
        </div>
      </td>

      {/* 12. Stores */}
      <td className="px-3 py-3.5 whitespace-nowrap">
        <QuotaCell icon={Store} used={tenant.outlets_count} max={tenant.max_outlets} />
      </td>

      {/* 13. Users */}
      <td className="px-3 py-3.5 whitespace-nowrap">
        <QuotaCell icon={Users} used={tenant.users_count} max={tenant.max_users} />
      </td>

      {/* 14. Registers */}
      <td className="px-3 py-3.5 whitespace-nowrap">
        <QuotaCell icon={Monitor} max={tenant.max_registers} />
      </td>

      {/* 15. Joined Date */}
      <td className="px-3 py-3.5 whitespace-nowrap">
        {joinedDate ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
            <Calendar className="w-3 h-3 text-slate-400" />
            <span>{joinedDate}</span>
          </span>
        ) : (
          <span className="text-slate-400 dark:text-slate-500">—</span>
        )}
      </td>

      {/* 16. Actions (Sticky Right) */}
      <td className="px-4 py-3.5 sticky right-0 z-10 bg-white dark:bg-[#111827] group-hover:bg-slate-50 dark:group-hover:bg-slate-800/95 border-l border-slate-100 dark:border-slate-800/80 shadow-[-6px_0_12px_-8px_rgba(15,23,42,0.12)] transition-colors">
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenDrawer(tenant);
              }}
              className="p-1.5 rounded-lg text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/15 transition-colors cursor-pointer"
              title={translateText('License Modules & Details')}
            >
              <Layers className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenImpersonate(tenant);
              }}
              className="p-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 transition-colors cursor-pointer"
              title={translateText('Login as Tenant')}
            >
              <LogIn className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={(e) => onOpenEdit(tenant, e)}
              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/15 transition-colors cursor-pointer"
              title={translateText('Edit Quotas & Owner')}
            >
              <Edit className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={(e) => onOpenSub(tenant, e)}
              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 transition-colors cursor-pointer"
              title={translateText('Subscription')}
              aria-label={translateText('Subscription')}
            >
              <CreditCard className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={(e) => onToggleSuspend(tenant, e)}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                tenant.status === 'suspended'
                  ? 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/15'
                  : 'text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15'
              }`}
              title={
                tenant.status === 'suspended'
                  ? translateText('Reactivate')
                  : translateText('Suspend')
              }
            >
              {tenant.status === 'suspended' ? (
                <ShieldCheck className="w-4 h-4" />
              ) : (
                <ShieldOff className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={(e) => onDelete(tenant, e)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
              title={translateText('Delete Tenant')}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={(e) => onOpenTrial(tenant, e)}
              className="px-2 py-1 rounded-lg text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 text-[10px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
              title={translateText('Extend Trial / VIP Pass')}
              aria-label={translateText('Extend Trial')}
            >
              <CalendarClock className="w-3 h-3" />
              <span>{translateText('Trial')}</span>
            </button>

            <button
              type="button"
              onClick={(e) => onOpenDomains(tenant, e)}
              className="px-2 py-1 rounded-lg text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-500/15 hover:bg-sky-100 dark:hover:bg-sky-500/25 text-[10px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
              title={translateText('Manage Custom Domains & SSL')}
              aria-label={translateText('Manage Domains')}
            >
              <Globe className="w-3 h-3" />
              <span>{translateText('Domains')}</span>
            </button>
          </div>
        </div>
      </td>
    </tr>
  );
}

export function TenantGridCard({
  tenant,
  onOpenDrawer,
  onOpenImpersonate,
  onOpenEdit,
  onOpenSub,
  onOpenTrial,
  onOpenDomains,
  onToggleSuspend,
  onDelete,
}: TenantRowActionProps) {
  const { translateText } = useTranslation();
  const tierConf = TIER_CONFIG[tenant.client_tier] || TIER_CONFIG.free_personal;
  const statusConf = STATUS_CONFIG[tenant.status] || STATUS_CONFIG.active;
  const TierIcon = tierConf.icon;

  const modules = parseModules(tenant.enabled_modules);
  const businessLabel = formatBusinessType(tenant);
  const joinedDate = formatShortDate(tenant.created_at);
  const trialEnd = formatShortDate(tenant.trial_ends_at || tenant.subscription?.trial_ends_at);
  const subExpires = formatShortDate(tenant.subscription?.expires_at);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2, transition: { type: 'spring', stiffness: 420, damping: 28 } }}
      onClick={() => onOpenDrawer(tenant)}
      className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] transition-shadow cursor-pointer flex flex-col justify-between gap-3.5"
    >
      {/* Top Row: Identity + Tier & Status */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          {tenant.logo_url ? (
            <img
              src={tenant.logo_url}
              alt={tenant.name}
              className="w-10 h-10 rounded-xl object-cover border border-slate-200/80 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <TierIcon className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <h3 className="font-extrabold text-slate-900 dark:text-slate-50 text-sm truncate">
              {tenant.name}
            </h3>
            {tenant.legal_name && tenant.legal_name !== tenant.name && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {tenant.legal_name}
              </p>
            )}
            <p className="text-[11px] font-mono text-slate-400 dark:text-slate-500 truncate">
              {tenant.company_code || `#${tenant.id}`} · {tenant.slug}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1 shrink-0">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${statusConf.color}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${statusConf.dotColor}`} />
            {translateText(statusConf.label)}
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${tierConf.color}`}
          >
            {translateText(tierConf.label)}
          </span>
        </div>
      </div>

      {/* Meta Pills: Business Type, Currency, Country, Joined, Trial */}
      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
        {businessLabel && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
            <Briefcase className="w-2.5 h-2.5" />
            {businessLabel}
          </span>
        )}
        {tenant.currency && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold">
            <Coins className="w-2.5 h-2.5" />
            {tenant.currency}
          </span>
        )}
        {tenant.country && (
          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-semibold">
            {tenant.country}
          </span>
        )}
        {joinedDate && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 font-medium">
            <Calendar className="w-2.5 h-2.5" />
            {translateText('Joined')} {joinedDate}
          </span>
        )}
        {trialEnd && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold">
            <CalendarClock className="w-2.5 h-2.5" />
            {translateText('Trial ends')} {trialEnd}
          </span>
        )}
      </div>

      {/* 2-Column Info Grid: Contact + Owner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80 text-[11px]">
        <div className="space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {translateText('Contact & Location')}
          </div>
          {tenant.email && (
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 truncate">
              <Mail className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate">{tenant.email}</span>
            </div>
          )}
          {tenant.phone && (
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-mono">
              <Phone className="w-3 h-3 text-slate-400 shrink-0" />
              <span>{tenant.phone}</span>
            </div>
          )}
          {tenant.address && (
            <div className="flex items-start gap-1.5 text-slate-500 dark:text-slate-400">
              <MapPin className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
              <span className="line-clamp-2">{tenant.address}</span>
            </div>
          )}
          {!tenant.email && !tenant.phone && !tenant.address && (
            <span className="italic text-slate-400">{translateText('No contact details')}</span>
          )}
        </div>

        <div className="space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {translateText('Workspace Owner')}
          </div>
          {tenant.owner ? (
            <>
              <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
                <UserCheck className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                <span className="truncate">{tenant.owner.name}</span>
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    tenant.owner.is_active ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
              </div>
              <div className="text-slate-500 dark:text-slate-400 truncate">{tenant.owner.email}</div>
              {tenant.owner.phone && (
                <div className="text-slate-400 dark:text-slate-500 font-mono text-[10px]">
                  {tenant.owner.phone}
                </div>
              )}
              {tenant.owner.role && (
                <span className="inline-block px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold uppercase">
                  {tenant.owner.role}
                </span>
              )}
            </>
          ) : (
            <span className="italic text-slate-400">{translateText('No assigned owner')}</span>
          )}
        </div>
      </div>

      {/* Subscription, Modules & Quotas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {translateText('Subscription & Modules')}
          </div>
          {tenant.subscription ? (
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-bold text-slate-900 dark:text-slate-100 text-xs">
                  {tenant.subscription.plan_name}{' '}
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    (${Number(tenant.subscription.price ?? 0).toLocaleString()}/
                    {tenant.subscription.billing_cycle})
                  </span>
                </span>
                {tenant.subscription.status === 'active' && tenant.subscription.cancel_at_period_end && (
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase border bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30">
                    {translateText('Cancellation Scheduled')}
                  </span>
                )}
              </div>
              {subExpires && (
                <div
                  className={`text-[10px] ${
                    tenant.subscription.status === 'active' && tenant.subscription.cancel_at_period_end
                      ? 'text-amber-600 dark:text-amber-400 font-semibold'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {tenant.subscription.status === 'active' && tenant.subscription.cancel_at_period_end
                    ? translateText('Access ends on')
                    : translateText('Expires')}{' '}
                  {subExpires}
                </div>
              )}
            </div>
          ) : (
            <div className="text-slate-500 dark:text-slate-400">{translateText('Standard Tier')}</div>
          )}
          <div className="flex flex-wrap gap-1">
            {modules.slice(0, 4).map((mod) => (
              <span
                key={mod}
                className="px-1.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-semibold"
              >
                {formatModuleSlug(mod)}
              </span>
            ))}
            {modules.length > 4 && (
              <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
                +{modules.length - 4}
              </span>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {translateText('Usage & Quotas')}
          </div>
          <QuotaRow
            icon={Store}
            label={translateText('Stores')}
            used={tenant.outlets_count}
            max={tenant.max_outlets}
          />
          <QuotaRow
            icon={Users}
            label={translateText('Users')}
            used={tenant.users_count}
            max={tenant.max_users}
          />
          <QuotaRow
            icon={Monitor}
            label={translateText('Registers')}
            max={tenant.max_registers}
          />
        </div>
      </div>

      {/* Footer Actions */}
      <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => onOpenTrial(tenant, e)}
            className="px-2 py-1 rounded-lg text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 text-[10px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <CalendarClock className="w-3 h-3" />
            <span>{translateText('Trial')}</span>
          </button>
          <button
            type="button"
            onClick={(e) => onOpenDomains(tenant, e)}
            className="px-2 py-1 rounded-lg text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-500/15 hover:bg-sky-100 dark:hover:bg-sky-500/25 text-[10px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Globe className="w-3 h-3" />
            <span>{translateText('Domains')}</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDrawer(tenant);
            }}
            className="p-1.5 rounded-lg text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/15 transition-colors cursor-pointer"
            title={translateText('License Modules & Details')}
          >
            <Layers className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenImpersonate(tenant);
            }}
            className="p-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 transition-colors cursor-pointer"
            title={translateText('Login as Tenant')}
          >
            <LogIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => onOpenEdit(tenant, e)}
            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/15 transition-colors cursor-pointer"
            title={translateText('Edit Quotas & Owner')}
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => onOpenSub(tenant, e)}
            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 transition-colors cursor-pointer"
            title={translateText('Subscription')}
          >
            <CreditCard className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => onToggleSuspend(tenant, e)}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              tenant.status === 'suspended'
                ? 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/15'
                : 'text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15'
            }`}
            title={
              tenant.status === 'suspended'
                ? translateText('Reactivate')
                : translateText('Suspend')
            }
          >
            {tenant.status === 'suspended' ? (
              <ShieldCheck className="w-4 h-4" />
            ) : (
              <ShieldOff className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={(e) => onDelete(tenant, e)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
            title={translateText('Delete Tenant')}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
