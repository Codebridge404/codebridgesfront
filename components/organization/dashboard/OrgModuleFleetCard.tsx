/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Store,
  ExternalLink,
  Power,
  Plus,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import {
  getAuthUser,
  getPlatformBillingSubscriptionApi,
  ModuleAccessItem,
} from '@/lib/api';
import { updateTenantModulesApi } from '@/lib/api/tenants';
import { getPlatformModulesApi } from '@/lib/api/modules';
import { ICON_MAP } from '@/components/platform/modules/PlatformModuleModal';
import { canonicalModuleId, fetchAndSyncModulesForOrg } from '@/lib/modules';
import { useConfirm, useTranslation } from '@/components/common';
import { ModuleCard } from '@/components/ui';
import { SubscriptionHubModal } from '@/components/ui/SubscriptionHubModal';
import { CatalogModule } from '@/components/launchpad/types';

interface OrgModuleFleetCardProps {
  orgName: string;
  enabledModules: string[];
  onModulesUpdated: (updated: string[]) => void;
  onOpenSubscriptionModal?: (moduleId?: string) => void;
}

export function OrgModuleFleetCard({
  orgName,
  enabledModules,
  onModulesUpdated,
  onOpenSubscriptionModal,
}: OrgModuleFleetCardProps) {
  const { translateText } = useTranslation();
  const confirm = useConfirm();
  const [modules, setModules] = useState<CatalogModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [moduleAccess, setModuleAccess] = useState<ModuleAccessItem[]>([]);
  const [hasPendingPayment, setHasPendingPayment] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [selectedSubscribeModuleId, setSelectedSubscribeModuleId] = useState<string | null>(null);

  const loadBillingAccess = useCallback(async () => {
    try {
      const billing = await getPlatformBillingSubscriptionApi();
      const data = billing?.data;
      setModuleAccess(Array.isArray(data?.module_access) ? data.module_access : []);
      const pending =
        data?.subscription?.status === 'pending' ||
        (Array.isArray(data?.subscriptions) &&
          data.subscriptions.some((sub) => sub.status === 'pending'));
      setHasPendingPayment(pending);
    } catch {
      setModuleAccess([]);
      setHasPendingPayment(false);
    }
  }, []);

  const loadModules = useCallback(async () => {
    try {
      setLoading(true);
      const records = await getPlatformModulesApi();
      const mapped: CatalogModule[] = records
        .filter(
          (r) =>
            r.is_active !== false && !['kds-kitchen', 'cfd-display', 'kds', 'cfd'].includes(r.id)
        )
        .map((r) => ({
          id: r.id,
          name: r.name,
          monogram: r.monogram,
          category: r.category,
          description: r.description,
          bgPill: r.bg_pill || 'bg-brand-subtle text-brand',
          cardBg: r.card_bg || undefined,
          icon: ICON_MAP[r.icon] || Store,
          logoUrl: r.logo_url || undefined,
          href: r.href,
          isCore: Boolean(r.is_core) && r.id !== 'pos-management' && r.id !== 'inventory-suite',
        }));
      setModules(mapped);
    } catch (err) {
      console.error('Failed to load platform modules for fleet card:', err);
      setModules([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setUser(getAuthUser());
    loadModules();
    loadBillingAccess();
  }, [loadModules, loadBillingAccess]);

  const openSubscribeForModule = useCallback(
    (moduleId?: string) => {
      if (onOpenSubscriptionModal) {
        onOpenSubscriptionModal(moduleId);
        return;
      }
      setSelectedSubscribeModuleId(moduleId ?? null);
      setShowSubscriptionModal(true);
    },
    [onOpenSubscriptionModal]
  );

  const handleToggleModule = async (module: CatalogModule) => {
    const moduleId = module.id;
    const isCurrentlyEnabled = enabledModules.some(
      (m) => canonicalModuleId(m) === canonicalModuleId(moduleId)
    );
    const willEnable = !isCurrentlyEnabled;

    const confirmed = await confirm.moduleToggle({
      moduleName: module.name,
      enable: willEnable,
      orgName,
      logoUrl: module.logoUrl || '/module/Workspace.svg',
      actionType: 'subscribe',
    });
    if (!confirmed) return;

    setTogglingId(moduleId);
    try {
      const updated = isCurrentlyEnabled
        ? enabledModules.filter((m) => canonicalModuleId(m) !== canonicalModuleId(moduleId))
        : Array.from(new Set([...enabledModules, canonicalModuleId(moduleId), moduleId]));

      await updateTenantModulesApi(updated, orgName);
      if (typeof window !== 'undefined') {
        localStorage.setItem(`cb_enabled_modules_${orgName}`, JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('cb_modules_changed', { detail: { orgName, updated } }));
      }
      onModulesUpdated(updated);
    } catch (err: any) {
      console.error('Failed to toggle module:', err);
      if (
        err?.status === 403 &&
        ['PAYMENT_REQUIRED', 'SUBSCRIPTION_EXPIRED', 'MODULE_NOT_SUBSCRIBED'].includes(err?.code)
      ) {
        openSubscribeForModule(module.id);
      }
    } finally {
      setTogglingId(null);
    }
  };

  const isSuperAdmin = user?.role === 'super_admin';

  const isModuleUnlockedAndEnabled = useCallback(
    (module: CatalogModule) => {
      const accessItem = moduleAccess.find(
        (a) => canonicalModuleId(a.module_id) === canonicalModuleId(module.id)
      );
      const isLockedByBilling =
        !isSuperAdmin && !module.isCore && accessItem?.unlocked !== true;
      if (isLockedByBilling) return false;
      return (
        module.isCore ||
        enabledModules.some((m) => canonicalModuleId(m) === canonicalModuleId(module.id))
      );
    },
    [moduleAccess, isSuperAdmin, enabledModules]
  );

  const activeModulesCount = modules.filter(isModuleUnlockedAndEnabled).length;

  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all space-y-4 select-none">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base font-black text-slate-900 dark:text-slate-50 tracking-tight">
              {translateText('Subscribed Modules Hub')}
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-subtle dark:bg-brand/20 text-brand dark:text-blue-300 border border-brand/20 dark:border-brand/30 tabular-nums">
              {activeModulesCount} {translateText('Subscribed')}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
            {translateText('Subscribe or unsubscribe to individual services dynamically for')}{' '}
            {orgName}
          </p>
        </div>
        <Link
          href="/organization/modules"
          className="text-xs font-extrabold text-brand dark:text-blue-400 hover:text-brand-hover dark:hover:text-blue-300 transition-colors inline-flex items-center gap-1"
        >
          <span>{translateText('Marketplace Hub')}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-400 dark:text-slate-500 bg-slate-50/70 dark:bg-slate-900/50 rounded-2xl border border-slate-200/70 dark:border-slate-800">
          <RefreshCw className="w-6 h-6 animate-spin text-brand" />
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
            {translateText('Loading ecosystem modules from cloud database...')}
          </span>
        </div>
      ) : modules.length === 0 ? (
        <div className="bg-slate-50/70 dark:bg-slate-900/50 rounded-2xl border border-slate-200/70 dark:border-slate-800 p-8 text-center space-y-2">
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText('No integrated platform services currently available in your catalog.')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {modules.map((module) => {
            const accessItem = moduleAccess.find(
              (a) => canonicalModuleId(a.module_id) === canonicalModuleId(module.id)
            );
            const isSuperAdmin = user?.role === 'super_admin';
            const isLockedByBilling =
              !isSuperAdmin && !module.isCore && accessItem?.unlocked !== true;
            const isEnabled =
              !isLockedByBilling &&
              (module.isCore ||
                enabledModules.some((m) => canonicalModuleId(m) === canonicalModuleId(module.id)));
            const isBusy = togglingId === module.id;

            return (
              <ModuleCard
                key={module.id}
                name={module.name}
                category={module.category}
                icon={module.icon}
                logoUrl={module.logoUrl}
                description={module.description}
                cardBg={module.cardBg}
                size="standard"
                statusDot={isEnabled}
                isSelected={isEnabled}
                footerSlot={
                  <>
                    {module.isCore ? (
                      <span className="text-[10px] font-black text-brand dark:text-blue-300 bg-brand-subtle dark:bg-brand/20 px-2.5 py-1 rounded-full border border-brand/20 dark:border-brand/30 flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3 text-brand dark:text-blue-400" />
                        <span>{translateText('Built-in Core')}</span>
                      </span>
                    ) : isLockedByBilling ? (
                      <span className="text-[10px] font-black text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 px-2.5 py-1 rounded-full border border-amber-200 dark:border-amber-500/30 flex items-center gap-1">
                        <Lock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                        <span>
                          {hasPendingPayment
                            ? translateText('Pending Payment')
                            : translateText('Subscribe')}
                        </span>
                      </span>
                    ) : isEnabled ? (
                      <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        <span>{translateText('Active')}</span>
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                        {translateText('Not Activated')}
                      </span>
                    )}

                    <div className="flex items-center gap-1.5">
                      {module.isCore ? (
                        <Link
                          href={module.href}
                          className="px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold text-xs transition-colors flex items-center gap-1 cursor-pointer shadow-xs active:scale-[0.98]"
                        >
                          <span>{translateText('Launch')}</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      ) : isLockedByBilling ? (
                        <button
                          type="button"
                          onClick={() => openSubscribeForModule(module.id)}
                          className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-500 text-amber-800 dark:text-amber-300 hover:text-white border border-amber-200 dark:border-amber-500/30 font-extrabold text-xs transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs active:scale-[0.98]"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>
                            {hasPendingPayment
                              ? translateText('Complete Payment')
                              : translateText('Subscribe')}
                          </span>
                        </button>
                      ) : isEnabled ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleModule(module)}
                            disabled={isBusy}
                            title={translateText('Deactivate Module')}
                            className="p-1.5 rounded-xl text-slate-400 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isBusy ? (
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Power className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <Link
                            href={module.href}
                            className="px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold text-xs transition-colors flex items-center gap-1 cursor-pointer shadow-xs active:scale-[0.98]"
                          >
                            <span>{translateText('Launch')}</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleModule(module)}
                          disabled={isBusy}
                          className="px-3 py-1.5 rounded-xl bg-brand-subtle dark:bg-brand/20 hover:bg-brand text-brand dark:text-blue-300 hover:text-white border border-brand/20 dark:border-brand/30 font-extrabold text-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-2xs active:scale-[0.98]"
                        >
                          {isBusy ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Plus className="w-3.5 h-3.5" />
                          )}
                          <span>{translateText('Enable Service')}</span>
                        </button>
                      )}
                    </div>
                  </>
                }
              />
            );
          })}
        </div>
      )}

      {!onOpenSubscriptionModal && (
        <SubscriptionHubModal
          isOpen={showSubscriptionModal}
          onClose={() => {
            setShowSubscriptionModal(false);
            setSelectedSubscribeModuleId(null);
            loadBillingAccess();
            if (orgName) {
              fetchAndSyncModulesForOrg(orgName)
                .then((mods) => {
                  if (Array.isArray(mods)) onModulesUpdated(mods);
                })
                .catch(() => {});
            }
          }}
          user={user}
          activeOrgName={orgName}
          initialModuleId={selectedSubscribeModuleId}
        />
      )}
    </div>
  );
}
