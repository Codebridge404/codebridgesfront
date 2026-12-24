/**
 * Author: Antigravity Team
 * Date: 2026-12-23
 * Task: UX-SUPERADMIN-DASHBOARD-REDESIGN - Polished Executive Bento Dashboard with live telemetry & collapsible Emergency Controls
 */

'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  forceLogoutAllApi,
  getSuperAdminMaintenanceApi,
  sendEmergencyBroadcastApi,
  toggleFreezeCheckoutsApi,
} from '@/lib/api/maintenance';
import { PlatformKpiCards } from './PlatformKpiCards';
import { MicroserviceHealthMatrix } from './MicroserviceHealthMatrix';
import { ModuleAdoptionCard } from './ModuleAdoptionCard';
import { PlatformGrowthChart } from './PlatformGrowthChart';
import { TenantActivityFeed } from './TenantActivityFeed';
import { useSuperAdminDashboard } from './useSuperAdminDashboard';
import {
  Building2,
  Layers,
  Server,
  BarChart3,
  Zap,
  Loader2,
  RefreshCw,
  AlertCircle,
  ShieldAlert,
  LogOut,
  Lock,
  Megaphone,
  ChevronDown,
  TrendingUp,
} from 'lucide-react';
import { ConfirmDialog, useToast, useTranslation } from '@/components/common';

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

type DashboardTab = 'overview' | 'growth' | 'infra';

function SuperAdminDashboardContent() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const prefersReducedMotion = useReducedMotion();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as DashboardTab) || 'overview';

  const [activeTab, setActiveTab] = useState<DashboardTab>(initialTab);
  const [checkoutsFrozen, setCheckoutsFrozen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [broadcastText, setBroadcastText] = useState('');
  const [lockdownBusy, setLockdownBusy] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'logout' | 'freeze' | null>(null);

  const {
    stats,
    growthData,
    moduleStats,
    auditLogs,
    healthTelemetry,
    clusterSummary,
    isLoading,
    error,
    refetch,
  } = useSuperAdminDashboard();

  useEffect(() => {
    getSuperAdminMaintenanceApi()
      .then((res) => {
        if (res?.data) {
          const frozen = Boolean(res.data.enabled && res.data.block_mutations);
          setCheckoutsFrozen(frozen);
          if (frozen) setEmergencyOpen(true);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const paramTab = searchParams.get('tab') as DashboardTab | null;
    if (paramTab && ['overview', 'growth', 'infra'].includes(paramTab)) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  const fleetHealthy =
    clusterSummary.totalCount > 0 && clusterSummary.healthyCount === clusterSummary.totalCount;

  const tabs: { id: DashboardTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: translateText('Executive Overview'), icon: BarChart3 },
    { id: 'growth', label: translateText('MRR & Growth'), icon: TrendingUp },
    { id: 'infra', label: translateText('Microservice Health'), icon: Server },
  ];

  return (
    <div className="space-y-5 w-full max-w-[1600px] mx-auto px-3 sm:px-5 lg:px-6 py-4 pb-10">
      {/* 1. Refined Executive Header with Subtle Ambient Accent */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: SMOOTH_EASE }}
        className="relative overflow-hidden bg-white border border-slate-200/80 rounded-2xl px-5 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col xl:flex-row xl:items-center justify-between gap-4"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-brand via-blue-400 to-indigo-500"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 right-12 w-56 h-56 rounded-full bg-brand/[0.05] blur-3xl"
        />

        <div className="flex items-center gap-3.5 min-w-0 relative z-10">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand to-indigo-600 text-white shadow-md shadow-brand/20 flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                {translateText('Dashboard')}
              </h1>
              {clusterSummary.totalCount > 0 && (
                <span
                  className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border inline-flex items-center gap-1.5 tabular-nums ${
                    fleetHealthy
                      ? 'text-emerald-700 bg-emerald-50 border-emerald-200/80'
                      : 'text-amber-700 bg-amber-50 border-amber-200/80'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                      fleetHealthy ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                  {clusterSummary.healthyCount}/{clusterSummary.totalCount} {translateText('Nodes Online')}
                </span>
              )}
              {checkoutsFrozen && (
                <span className="text-[10px] font-black text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200 inline-flex items-center gap-1 uppercase">
                  <Lock className="w-2.5 h-2.5" />
                  {translateText('Checkouts Frozen')}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 font-medium truncate mt-0.5">
              {translateText('Multi-tenant orchestration, live telemetry, and revenue cohorts.')}
            </p>
          </div>
        </div>

        {/* Right Action Cluster */}
        <div className="flex flex-wrap items-center gap-2 shrink-0 relative z-10">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isLoading}
            className="px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-700 font-bold text-xs transition-all inline-flex items-center gap-1.5 cursor-pointer active:scale-[0.98] disabled:opacity-60"
            title={translateText('Refresh live platform telemetry')}
          >
            <RefreshCw className={`w-3.5 h-3.5 text-brand ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{translateText('Refresh')}</span>
          </button>

          <button
            type="button"
            onClick={() => setEmergencyOpen((prev) => !prev)}
            className={`px-3 py-2 rounded-xl border font-bold text-xs transition-all inline-flex items-center gap-1.5 cursor-pointer active:scale-[0.98] ${
              checkoutsFrozen || emergencyOpen
                ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100/80'
                : 'bg-white border-slate-200/80 text-slate-700 hover:bg-rose-50/70 hover:text-rose-700'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
            <span>{translateText('Emergency')}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${emergencyOpen ? 'rotate-180' : ''}`}
            />
          </button>

          <Link
            href="/super-admin/platform/modules"
            className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 font-bold text-xs transition-all inline-flex items-center gap-1.5 cursor-pointer active:scale-[0.98]"
          >
            <Layers className="w-3.5 h-3.5 text-slate-500" />
            <span>{translateText('Modules')}</span>
          </Link>

          <Link
            href="/super-admin/platform/tenants"
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-brand to-blue-600 hover:from-brand-hover hover:to-blue-700 text-white font-extrabold text-xs shadow-sm shadow-brand/25 transition-all inline-flex items-center gap-1.5 cursor-pointer active:scale-[0.98]"
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>{translateText('Manage Tenants')}</span>
          </Link>
        </div>
      </motion.div>

      {/* 2. Collapsible Emergency Lockdown & Command Panel */}
      <AnimatePresence initial={false}>
        {emergencyOpen && (
          <motion.div
            key="emergency-panel"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0, y: -6 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0, y: -6 }}
            transition={{ duration: 0.24, ease: SMOOTH_EASE }}
            className="overflow-hidden"
          >
            <div className="bg-gradient-to-r from-rose-50/70 via-white to-amber-50/40 dark:from-rose-950/40 dark:via-slate-900 dark:to-amber-950/30 border border-rose-200/80 dark:border-rose-800/60 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs font-extrabold text-rose-900">
                <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <span className="block">{translateText('Emergency Lockdown & Command Bar')}</span>
                  <span className="text-[11px] font-medium text-rose-700/80">
                    {translateText('Platform-wide broadcast, checkout freeze, and session revocation')}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!broadcastText.trim()) return;
                    try {
                      setLockdownBusy(true);
                      await sendEmergencyBroadcastApi(broadcastText.trim(), checkoutsFrozen);
                      toast.success(translateText('Emergency broadcast banner published.'));
                      setBroadcastText('');
                    } catch (err: any) {
                      toast.error(err?.message || translateText('Operation failed.'));
                    } finally {
                      setLockdownBusy(false);
                    }
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={broadcastText}
                    onChange={(e) => setBroadcastText(e.target.value)}
                    placeholder={translateText('Emergency banner message...')}
                    className="px-3 py-1.5 rounded-xl bg-white border border-rose-200/80 text-xs w-48 sm:w-64 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-400"
                  />
                  <button
                    type="submit"
                    disabled={lockdownBusy || !broadcastText.trim()}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    <Megaphone className="w-3.5 h-3.5" />
                    <span>{translateText('Broadcast')}</span>
                  </button>
                </form>

                <button
                  type="button"
                  disabled={lockdownBusy}
                  onClick={() => setConfirmAction('freeze')}
                  className={`px-3 py-1.5 rounded-xl font-bold inline-flex items-center gap-1 cursor-pointer border transition-colors ${
                    checkoutsFrozen
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{checkoutsFrozen ? translateText('Resume Checkouts') : translateText('Freeze Checkouts')}</span>
                </button>

                <button
                  type="button"
                  disabled={lockdownBusy}
                  onClick={() => setConfirmAction('logout')}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{translateText('Force Logout All')}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        onConfirm={async () => {
          if (!confirmAction) return;
          try {
            setLockdownBusy(true);
            if (confirmAction === 'logout') {
              await forceLogoutAllApi();
              toast.success(translateText('All non-admin user sessions have been terminated.'));
            } else {
              const nextFreeze = !checkoutsFrozen;
              await toggleFreezeCheckoutsApi(nextFreeze);
              setCheckoutsFrozen(nextFreeze);
              toast.success(
                nextFreeze
                  ? translateText('All platform checkouts & mutations are frozen.')
                  : translateText('Platform checkouts resumed.')
              );
            }
          } catch (err: any) {
            toast.error(err?.message || translateText('Operation failed.'));
          } finally {
            setLockdownBusy(false);
            setConfirmAction(null);
          }
        }}
        variant="danger"
        title={
          confirmAction === 'logout'
            ? translateText('Force Logout All Users')
            : checkoutsFrozen
              ? translateText('Resume Platform Checkouts')
              : translateText('Freeze All Checkouts')
        }
        description={
          confirmAction === 'logout'
            ? translateText('Terminate active sessions and tokens for all non-super-admin users immediately?')
            : checkoutsFrozen
              ? translateText('Lift the emergency read-only lock and resume mutations?')
              : translateText('Put the platform into read-only emergency freeze mode?')
        }
        confirmText={translateText('Confirm')}
      />

      {/* Error Banner if API Fails */}
      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-bold hover:bg-rose-700 transition-colors cursor-pointer shrink-0"
          >
            {translateText('Retry Connection')}
          </button>
        </div>
      )}

      {/* 3. Segmented Pill Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.03)] overflow-x-auto max-w-full">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-2 rounded-xl text-xs font-extrabold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  isActive ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="superAdminDashboardActiveTab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 bg-gradient-to-r from-brand to-blue-600 rounded-xl shadow-sm shadow-brand/25"
                  />
                )}
                <Icon className={`w-3.5 h-3.5 relative z-10 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {clusterSummary.hostCpuPercent !== null && clusterSummary.hostMemoryPercent !== null && (
          <div className="hidden md:flex items-center gap-3 text-[11px] font-bold text-slate-500 bg-white border border-slate-200/80 rounded-xl px-3 py-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.02)] tabular-nums">
            <span>
              CPU: <strong className="text-slate-800 font-mono">{clusterSummary.hostCpuPercent}%</strong>
            </span>
            <span className="text-slate-300">•</span>
            <span>
              RAM: <strong className="text-slate-800 font-mono">{clusterSummary.hostMemoryPercent}%</strong>
            </span>
          </div>
        )}
      </div>

      {/* 4. Bento Grid Tab Views */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={{ duration: 0.22, ease: SMOOTH_EASE }}
          className="space-y-5"
        >
          {activeTab === 'overview' && (
            <>
              <PlatformKpiCards stats={stats} isLoading={isLoading} />

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                <div className="xl:col-span-8 space-y-5">
                  <PlatformGrowthChart growthData={growthData} isLoading={isLoading} />
                  <MicroserviceHealthMatrix
                    telemetry={healthTelemetry}
                    summary={clusterSummary}
                    onRefresh={refetch}
                    isLoading={isLoading}
                  />
                </div>

                <div className="xl:col-span-4 space-y-5">
                  <ModuleAdoptionCard moduleStats={moduleStats} isLoading={isLoading} />
                  <TenantActivityFeed auditLogs={auditLogs} isLoading={isLoading} />
                </div>
              </div>
            </>
          )}

          {activeTab === 'growth' && (
            <>
              <PlatformKpiCards stats={stats} isLoading={isLoading} />
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                <div className="xl:col-span-8">
                  <PlatformGrowthChart growthData={growthData} isLoading={isLoading} />
                </div>
                <div className="xl:col-span-4">
                  <ModuleAdoptionCard moduleStats={moduleStats} isLoading={isLoading} />
                </div>
              </div>
            </>
          )}

          {activeTab === 'infra' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-8">
                <MicroserviceHealthMatrix
                  telemetry={healthTelemetry}
                  summary={clusterSummary}
                  onRefresh={refetch}
                  isLoading={isLoading}
                />
              </div>
              <div className="xl:col-span-4">
                <TenantActivityFeed auditLogs={auditLogs} isLoading={isLoading} />
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function SuperAdminDashboardFallback() {
  const { translateText } = useTranslation();
  return (
    <div className="p-12 flex items-center justify-center min-h-[400px]">
      <div className="flex items-center gap-2 text-slate-500 font-bold text-xs">
        <Loader2 className="w-5 h-5 animate-spin text-brand" />
        <span>{translateText('Loading Platform Operations Cockpit...')}</span>
      </div>
    </div>
  );
}

export function SuperAdminDashboard() {
  return (
    <Suspense fallback={<SuperAdminDashboardFallback />}>
      <SuperAdminDashboardContent />
    </Suspense>
  );
}

export const SuperAdminDashboardView = SuperAdminDashboard;
