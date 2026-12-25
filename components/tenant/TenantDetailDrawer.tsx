/**
 * Author: Antigravity Team
 * Date: 2026-12-24
 * Task: Redesign TenantDetailDrawer to match unique.md with full tenant details & Dark Mode
 */

'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Building2,
  Users,
  CheckCircle2,
  Monitor,
  Briefcase,
  ExternalLink,
  LogIn,
  Calendar,
  Loader2,
  Store,
  Mail,
  Phone,
  MapPin,
  Coins,
  Globe2,
  UserCheck,
  CreditCard,
  CalendarClock,
  SlidersHorizontal,
  Layers,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { getPlatformModulesApi, PlatformModuleRecord } from '@/lib/api/modules';
import { ICON_MAP } from '@/components/platform/modules/PlatformModuleModal';
import { canonicalModuleId } from '@/lib/modules';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';
import { Tenant, TIER_CONFIG, STATUS_CONFIG } from './types';

interface TenantDetailDrawerProps {
  tenant: Tenant | null;
  isOpen: boolean;
  onClose: () => void;
  onImpersonate: (tenant: Tenant) => void;
  onToggleModule?: (tenantId: string, moduleKey: string, enabled: boolean) => void;
  onEditQuotas?: (tenant: Tenant) => void;
}

function formatDate(value?: string | null): string | null {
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

export function TenantDetailDrawer({
  tenant,
  isOpen,
  onClose,
  onImpersonate,
  onToggleModule,
  onEditQuotas,
}: TenantDetailDrawerProps) {
  const { translateText } = useTranslation();
  const [enabledModules, setEnabledModules] = useState<string[]>([]);
  const [availableModules, setAvailableModules] = useState<PlatformModuleRecord[]>([]);
  const [savingModuleId, setSavingModuleId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    getPlatformModulesApi()
      .then((records) => {
        if (!mounted) return;
        if (Array.isArray(records)) {
          setAvailableModules(
            records.filter(
              (r) =>
                r.is_active !== false &&
                !['kds-kitchen', 'cfd-display', 'kds', 'cfd'].includes(r.id)
            )
          );
        }
      })
      .catch(() => {
        if (mounted) setAvailableModules([]);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (tenant) {
      let mods = tenant.enabled_modules;
      if (typeof mods === 'string') {
        try {
          mods = JSON.parse(mods);
        } catch {
          mods = [];
        }
      }
      setEnabledModules(Array.isArray(mods) ? mods : []);
    }
  }, [tenant]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const handleModuleClick = async (modId: string) => {
    if (!tenant) return;
    const isCurrentlyEnabled = enabledModules.some(
      (m) => canonicalModuleId(m) === canonicalModuleId(modId)
    );
    const next = isCurrentlyEnabled
      ? enabledModules.filter((m) => canonicalModuleId(m) !== canonicalModuleId(modId))
      : Array.from(new Set([...enabledModules, canonicalModuleId(modId), modId]));
    setEnabledModules(next);
    setSavingModuleId(modId);
    try {
      await apiFetch('/tenants/modules', {
        method: 'PUT',
        body: JSON.stringify({ tenant_id: tenant.id, modules: next }),
      });
      onToggleModule?.(
        tenant.id,
        modId,
        next.some((m) => canonicalModuleId(m) === canonicalModuleId(modId))
      );
    } catch (err) {
      console.error('Failed to sync module entitlement:', err);
    } finally {
      setSavingModuleId(null);
    }
  };

  const tierConf = tenant ? TIER_CONFIG[tenant.client_tier] || TIER_CONFIG.free_personal : TIER_CONFIG.free_personal;
  const statusConf = tenant ? STATUS_CONFIG[tenant.status] || STATUS_CONFIG.active : STATUS_CONFIG.active;
  const TierIcon = tierConf.icon;

  const businessLabel = tenant ? formatBusinessType(tenant) : null;
  const joinedDate = tenant ? formatDate(tenant.created_at) : null;
  const trialEnd = tenant
    ? formatDate(tenant.trial_ends_at || tenant.subscription?.trial_ends_at)
    : null;
  const subExpires = tenant ? formatDate(tenant.subscription?.expires_at) : null;

  const enabledCount = availableModules.filter((mod) =>
    enabledModules.some((m) => canonicalModuleId(m) === canonicalModuleId(mod.id))
  ).length;

  const quotaItems = tenant
    ? [
        {
          label: translateText('Stores'),
          used: typeof tenant.outlets_count === 'number' ? tenant.outlets_count : null,
          max: tenant.max_outlets ?? 0,
          icon: Store,
          gradient: 'from-blue-600 to-indigo-600',
        },
        {
          label: translateText('Users'),
          used: typeof tenant.users_count === 'number' ? tenant.users_count : null,
          max: tenant.max_users ?? 0,
          icon: Users,
          gradient: 'from-emerald-500 to-teal-600',
        },
        {
          label: translateText('Registers'),
          used: null,
          max: tenant.max_registers ?? 0,
          icon: Monitor,
          gradient: 'from-violet-500 to-purple-600',
        },
      ]
    : [];

  return (
    <Portal>
      <AnimatePresence>
        {isOpen && tenant && (
          <div className="fixed inset-0 z-[9999] overflow-hidden flex justify-end font-sans">
            {/* Frosted Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onClose}
              className="absolute inset-0 bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px]"
            />

            {/* Slide-Over Panel */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="relative w-full max-w-2xl bg-white dark:bg-[#0F172A] h-full shadow-2xl border-l border-slate-200/80 dark:border-slate-800 flex flex-col z-10"
            >
              {/* Executive Drawer Header (no colored top strip) */}
              <div className="relative overflow-hidden px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-start justify-between gap-3 shrink-0">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.08),transparent_60%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.14),transparent_65%)]" />
                <div className="relative flex items-start gap-3.5 min-w-0">
                  {tenant.logo_url ? (
                    <img
                      src={tenant.logo_url}
                      alt={tenant.name}
                      className="w-11 h-11 rounded-2xl object-cover border border-slate-200/80 dark:border-slate-700 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm shadow-blue-600/25 shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base font-black text-slate-900 dark:text-slate-50 tracking-tight truncate">
                        {tenant.name}
                      </h2>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${statusConf.color}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${statusConf.dotColor}`} />
                        {translateText(statusConf.label)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${tierConf.color}`}
                      >
                        <TierIcon className="w-2.5 h-2.5" />
                        {translateText(tierConf.label)}
                      </span>
                    </div>
                    {tenant.legal_name && tenant.legal_name !== tenant.name && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
                        {tenant.legal_name}
                      </p>
                    )}
                    <div className="flex items-center flex-wrap gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      <span>{tenant.company_code || `#${tenant.id}`}</span>
                      <span>·</span>
                      <span>{tenant.slug}</span>
                      {joinedDate && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 font-sans">
                            <Calendar className="w-3 h-3" />
                            {translateText('Joined')} {joinedDate}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="relative p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                  aria-label={translateText('Close Drawer')}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Drawer Body */}
              <div className="p-5 space-y-5 flex-1 overflow-y-auto">
                {/* Audited Impersonation Callout */}
                <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200/70 dark:border-blue-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5 font-extrabold text-xs text-blue-700 dark:text-blue-300">
                      <LogIn className="w-4 h-4 shrink-0" />
                      <span>{translateText('Audited Account Impersonation')}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                      {translateText(
                        'Log in directly as this tenant to troubleshoot settings or view registers.'
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onImpersonate(tenant)}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-blue-600/25 transition-all shrink-0 cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <span>{translateText('Login as Tenant')}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Organization Profile & Contact Card */}
                <div className="space-y-2.5">
                  <h4 className="text-[11px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    {translateText('Store Organization')} &amp; {translateText('Contact & Location')}
                  </h4>
                  <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#111827] border border-slate-200/70 dark:border-slate-800 space-y-3 text-xs">
                    {/* Quick Profile Chips */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {businessLabel && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold">
                          <Briefcase className="w-3 h-3 text-slate-400" />
                          {businessLabel}
                        </span>
                      )}
                      {tenant.currency && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                          <Coins className="w-3 h-3" />
                          {tenant.currency}
                        </span>
                      )}
                      {tenant.country && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-semibold">
                          <Globe2 className="w-3 h-3 text-slate-400" />
                          {tenant.country}
                        </span>
                      )}
                      {trialEnd && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-semibold">
                          <CalendarClock className="w-3 h-3" />
                          {translateText('Trial ends')} {trialEnd}
                        </span>
                      )}
                    </div>

                    {/* Contact Rows */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-slate-200/60 dark:border-slate-800">
                      <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 min-w-0">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate font-medium">
                          {tenant.email || '—'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 font-mono">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{tenant.phone || '—'}</span>
                      </div>
                      <div className="sm:col-span-2 flex items-start gap-2 text-slate-600 dark:text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span className="leading-snug">
                          {tenant.address || translateText('No contact details')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2-Column Bento: Workspace Owner + Subscription */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Owner Card */}
                  <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#111827] border border-slate-200/70 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        {translateText('Account Ownership')}
                      </span>
                      {tenant.owner && (
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                            tenant.owner.is_active
                              ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              tenant.owner.is_active ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {tenant.owner.is_active
                            ? translateText('Active')
                            : translateText('Inactive')}
                        </span>
                      )}
                    </div>

                    {tenant.owner ? (
                      <div className="space-y-1.5 text-xs">
                        <div className="font-extrabold text-slate-900 dark:text-slate-50">
                          {tenant.owner.name}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 font-mono text-[11px] truncate">
                          {tenant.owner.email}
                        </div>
                        {tenant.owner.phone && (
                          <div className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                            {tenant.owner.phone}
                          </div>
                        )}
                        {tenant.owner.role && (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold uppercase tracking-wider">
                            {tenant.owner.role}
                          </span>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs italic text-slate-400 dark:text-slate-500">
                        {translateText('No assigned owner')}
                      </p>
                    )}
                  </div>

                  {/* Subscription Card */}
                  <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#111827] border border-slate-200/70 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        <CreditCard className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        {translateText('Subscription')}
                      </span>
                      {tenant.subscription?.status && (
                        <span className="px-1.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold uppercase">
                          {translateText(tenant.subscription.status)}
                        </span>
                      )}
                    </div>

                    {tenant.subscription ? (
                      <div className="space-y-1 text-xs">
                        <div className="font-extrabold text-slate-900 dark:text-slate-50">
                          {tenant.subscription.plan_name}
                        </div>
                        <div className="font-mono font-bold text-blue-600 dark:text-blue-400 text-sm">
                          ${Number(tenant.subscription.price ?? 0).toLocaleString()}
                          <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                            /{tenant.subscription.billing_cycle}
                          </span>
                        </div>
                        {subExpires && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {translateText('Expires')} {subExpires}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-1 text-xs">
                        <div className="font-bold text-slate-700 dark:text-slate-200">
                          {translateText('Standard Tier')}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {translateText(tierConf.label)}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Live Usage & Resource Quotas */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                      {translateText('Resource Limits & Quotas')}
                    </h4>
                    {onEditQuotas && (
                      <button
                        type="button"
                        onClick={() => onEditQuotas(tenant)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/15 transition-colors cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        <span>{translateText('Adjust Limits')}</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    {quotaItems.map((q) => {
                      const QIcon = q.icon;
                      const pct =
                        q.used !== null && q.max > 0
                          ? Math.min(100, Math.round((q.used / q.max) * 100))
                          : null;
                      return (
                        <div
                          key={q.label}
                          className="p-3 rounded-2xl bg-slate-50/80 dark:bg-[#111827] border border-slate-200/70 dark:border-slate-800 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
                              {q.label}
                            </span>
                            <div
                              className={`w-6 h-6 rounded-lg bg-gradient-to-br ${q.gradient} text-white flex items-center justify-center shrink-0`}
                            >
                              <QIcon className="w-3.5 h-3.5" />
                            </div>
                          </div>
                          <div className="text-lg font-black text-slate-900 dark:text-slate-50 tabular-nums leading-none">
                            {q.used !== null ? `${q.used} / ${q.max}` : q.max}
                          </div>
                          {pct !== null && (
                            <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  pct >= 90
                                    ? 'bg-rose-500'
                                    : pct >= 70
                                      ? 'bg-amber-500'
                                      : 'bg-blue-600 dark:bg-blue-400'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Module Entitlements */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h4 className="text-[11px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        {translateText('Module Entitlements')}
                      </h4>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 tabular-nums">
                        {enabledCount}/{availableModules.length}
                      </span>
                    </div>
                    {savingModuleId ? (
                      <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        {translateText('Saving...')}
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        {translateText('Click card to grant/revoke')}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {availableModules.map((mod) => {
                      const isEnabled = enabledModules.some(
                        (m) => canonicalModuleId(m) === canonicalModuleId(mod.id)
                      );
                      const isSavingThis = savingModuleId === mod.id;
                      const IconComp = ICON_MAP[mod.icon] || Store;
                      return (
                        <motion.button
                          key={mod.id}
                          type="button"
                          whileTap={{ scale: 0.985 }}
                          onClick={() => handleModuleClick(mod.id)}
                          className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2.5 cursor-pointer ${
                            isEnabled
                              ? 'border-blue-500/35 bg-blue-50/70 dark:bg-blue-500/15 ring-1 ring-blue-500/20'
                              : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#111827] hover:bg-slate-100/80 dark:hover:bg-slate-800/70 opacity-80 hover:opacity-100'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 p-1">
                              {mod.logo_url ? (
                                <img
                                  src={mod.logo_url}
                                  alt={mod.name}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <IconComp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                              )}
                            </div>
                            <span className="font-bold text-xs text-slate-800 dark:text-slate-100 truncate">
                              {mod.name}
                            </span>
                          </div>

                          <div
                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                              isEnabled
                                ? 'bg-blue-600 border-blue-600 text-white'
                                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                            }`}
                          >
                            {isSavingThis ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : isEnabled ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : null}
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Sticky Drawer Footer */}
              <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#111827] flex items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 font-bold text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  {translateText('Close Drawer')}
                </button>
                <button
                  type="button"
                  onClick={() => onImpersonate(tenant)}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-blue-600/25 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{translateText('Impersonate Tenant')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
