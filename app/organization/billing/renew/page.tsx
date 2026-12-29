'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  getAuthUser,
  getPlatformBillingSubscriptionApi,
  ModuleAccessItem,
  PlatformSubscriptionRecord,
} from '@/lib/api';
import { canonicalModuleId, fetchAndSyncModulesForOrg } from '@/lib/modules';
import { useTranslation } from '@/components/common';
import { SubscriptionHubModal } from '@/components/ui/SubscriptionHubModal';

function RenewSubscriptionContent() {
  const { translateText } = useTranslation();
  const searchParams = useSearchParams();
  const requestedModuleParam = searchParams.get('module');

  const [user, setUser] = useState<any>(null);
  const [orgName, setOrgName] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [subscriptions, setSubscriptions] = useState<PlatformSubscriptionRecord[]>([]);
  const [moduleAccess, setModuleAccess] = useState<ModuleAccessItem[]>([]);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);

  const loadBilling = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await getPlatformBillingSubscriptionApi();
      const data = res?.data;
      setSubscriptions(Array.isArray(data?.subscriptions) ? data.subscriptions : []);
      setModuleAccess(Array.isArray(data?.module_access) ? data.module_access : []);
    } catch (err: any) {
      setSubscriptions([]);
      setModuleAccess([]);
      setLoadError(err?.message || 'Unable to verify live subscription status right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const authUser = getAuthUser();
    setUser(authUser);
    const active =
      typeof window !== 'undefined'
        ? localStorage.getItem('active_org') ||
          localStorage.getItem('cb_active_org_name') ||
          authUser?.tenant_name ||
          ''
        : authUser?.tenant_name || '';
    setOrgName(active);
    loadBilling();
  }, [loadBilling]);

  const openPayAgain = (moduleId?: string | null) => {
    setSelectedModuleId(moduleId ? canonicalModuleId(moduleId) : null);
    setShowSubscriptionModal(true);
  };

  const expiredOrSuspendedSubs = subscriptions.filter((sub) =>
    ['suspended', 'expired', 'past_due', 'cancelled'].includes(String(sub.status || '').toLowerCase())
  );
  const lockedModules = moduleAccess.filter((m) => !m.unlocked);
  const unlockedModules = moduleAccess.filter((m) => m.unlocked);
  const requestedModuleItem = requestedModuleParam
    ? moduleAccess.find(
        (m) => canonicalModuleId(m.module_id) === canonicalModuleId(requestedModuleParam)
      )
    : null;

  return (
    <div className="space-y-5 w-full font-sans pb-10">
      {/* Header */}
      <header className="relative overflow-hidden rounded-3xl bg-white dark:bg-[#111827] border border-amber-200/90 dark:border-amber-500/30 px-5 py-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
                  {translateText('Renew & Pay Subscription')}
                </h1>
                {orgName && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    {orgName}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
                {requestedModuleItem && !requestedModuleItem.unlocked
                  ? `${requestedModuleItem.name} ${translateText(
                      'is locked because its subscription expired or has not been paid. Complete payment below to restore access immediately.'
                    )}`
                  : translateText(
                      'Expired or unpaid modules are automatically disabled to protect your workspace. Renew an individual module or activate a Family Plan to unlock access immediately.'
                    )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/organization/modules"
              className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{translateText('Modules Hub')}</span>
            </Link>
            <button
              type="button"
              onClick={() => openPayAgain(requestedModuleParam)}
              className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold shadow-sm inline-flex items-center gap-1.5 cursor-pointer transition-all active:scale-[0.98]"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{translateText('Pay Again / Renew Family Plan')}</span>
            </button>
          </div>
        </div>
      </header>

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-2 bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/80 dark:border-slate-800 text-slate-400">
          <RefreshCw className="w-6 h-6 animate-spin text-brand" />
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
            {translateText('Checking live subscription status...')}
          </span>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Expired / Past-Due Contracts Alert */}
          {expiredOrSuspendedSubs.length > 0 && (
            <section className="rounded-3xl bg-rose-50/70 dark:bg-rose-500/10 border border-rose-200/90 dark:border-rose-500/25 p-5 space-y-3">
              <div className="flex items-center gap-2 text-rose-800 dark:text-rose-200">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <h2 className="text-sm font-black">
                  {translateText('Expired or Past-Due Subscriptions')} ({expiredOrSuspendedSubs.length})
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {expiredOrSuspendedSubs.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-rose-200/80 dark:border-rose-500/30 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-900 dark:text-slate-50 truncate">
                        {sub.plan_name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                        <CalendarClock className="w-3 h-3" />
                        <span>
                          {sub.expires_at
                            ? `${translateText('Expired')}: ${new Date(sub.expires_at).toLocaleDateString()}`
                            : translateText('Payment required')}
                        </span>
                      </p>
                      <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300">
                        {sub.status}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openPayAgain(
                          sub.plan_type === 'module' && Array.isArray(sub.module_ids) && sub.module_ids[0]
                            ? sub.module_ids[0]
                            : null
                        )
                      }
                      className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer shrink-0 transition-colors"
                    >
                      {translateText('Pay Again')}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Locked / Disabled Modules */}
          <section className="rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-slate-50 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-600" />
                  <span>
                    {translateText('Disabled / Locked Modules')} ({lockedModules.length})
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {translateText('Choose any locked module to pay monthly or yearly, or unlock all with a Family Plan.')}
                </p>
              </div>
            </div>

            {loadError ? (
              <div className="p-6 rounded-2xl bg-rose-50/70 dark:bg-rose-500/10 border border-rose-200/80 dark:border-rose-500/25 flex flex-wrap items-center justify-between gap-3 text-rose-800 dark:text-rose-200">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <p className="text-xs font-bold">
                    {translateText('Billing status could not be loaded.')} {loadError}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadBilling}
                  className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer transition-colors"
                >
                  {translateText('Retry')}
                </button>
              </div>
            ) : lockedModules.length === 0 ? (
              <div className="p-6 rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/25 flex items-center gap-3 text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <p className="text-xs font-bold">
                  {translateText('All platform modules are currently unlocked and active for your workspace.')}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {lockedModules.map((mod) => (
                  <div
                    key={mod.module_id}
                    className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-900 dark:text-slate-50 truncate">
                        {mod.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {mod.category}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openPayAgain(mod.module_id)}
                      className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-500 text-amber-800 dark:text-amber-300 hover:text-white border border-amber-200 dark:border-amber-500/30 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-all"
                    >
                      <Lock className="w-3 h-3" />
                      <span>{translateText('Pay Again')}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Active / Unlocked Modules */}
          {unlockedModules.length > 0 && (
            <section className="rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
              <h2 className="text-sm font-black text-slate-900 dark:text-slate-50 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>
                  {translateText('Active Modules')} ({unlockedModules.length})
                </span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {unlockedModules.map((mod) => (
                  <div
                    key={mod.module_id}
                    className="p-3.5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/25 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-900 dark:text-slate-50 truncate">
                        {mod.name}
                      </p>
                      <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        {mod.expires_at
                          ? `${translateText('Valid until')} ${new Date(mod.expires_at).toLocaleDateString()}`
                          : translateText('Active')}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 shrink-0">
                      {mod.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <SubscriptionHubModal
        isOpen={showSubscriptionModal}
        onClose={() => {
          setShowSubscriptionModal(false);
          setSelectedModuleId(null);
          loadBilling();
          if (orgName) {
            fetchAndSyncModulesForOrg(orgName).catch(() => {});
          }
        }}
        user={user}
        activeOrgName={orgName}
        initialModuleId={selectedModuleId}
      />
    </div>
  );
}

export default function RenewSubscriptionPage() {
  return (
    <Suspense fallback={null}>
      <RenewSubscriptionContent />
    </Suspense>
  );
}
