/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 1 — Super Admin Frontend Enhancements (#46-#48)
 */

'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sliders,
  Building2,
  Users,
  Store,
  Monitor,
  Search,
  RefreshCw,
  X,
  Crown,
  User,
  LayoutGrid,
  Table2,
  AlertTriangle,
  CheckCircle2,
  SlidersHorizontal,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { apiFetch, checkQuotaOveragesApi, QuotaOverageCheckResult } from '@/lib/api';
import { Tenant, TIER_CONFIG, STATUS_CONFIG } from './types';
import { useToast, useTranslation } from '@/components/common';
import { getTierDefaultQuotas } from '@/lib/platformSettings';
import { Portal } from '@/components/ui/Portal';

function AnimatedCount({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    if (start === end) return;
    const duration = 420;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        prevRef.current = end;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  return <>{display.toLocaleString()}</>;
}

function getQuotaMetrics(t: Tenant) {
  const def = getTierDefaultQuotas(t.client_tier);
  const outUsed = typeof t.outlets_count === 'number' ? t.outlets_count : 0;
  const outMax = typeof t.max_outlets === 'number' && t.max_outlets > 0 ? t.max_outlets : def.maxOutlets;
  const usrUsed = typeof t.users_count === 'number' ? t.users_count : 0;
  const usrMax = typeof t.max_users === 'number' && t.max_users > 0 ? t.max_users : def.maxUsers;
  const regMax =
    typeof t.max_registers === 'number' && t.max_registers > 0 ? t.max_registers : def.maxRegisters;

  const outPct = outMax > 0 ? Math.min(100, Math.round((outUsed / outMax) * 100)) : 0;
  const usrPct = usrMax > 0 ? Math.min(100, Math.round((usrUsed / usrMax) * 100)) : 0;
  const peakPct = Math.max(outPct, usrPct);
  const isHighUsage = peakPct >= 80;

  return { outUsed, outMax, usrUsed, usrMax, regMax, outPct, usrPct, peakPct, isHighUsage };
}

function MeterBar({ pct }: { pct: number }) {
  const color =
    pct >= 90
      ? 'bg-rose-500'
      : pct >= 75
        ? 'bg-amber-500'
        : 'bg-blue-600 dark:bg-blue-400';

  return (
    <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-300 ${color}`}
        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
      />
    </div>
  );
}

const INPUT_CLASS =
  'w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-mono font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40';

export function TenantQuotaManagerView() {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedTier, setSelectedTier] = useState<string>('all');
  const [healthFilter, setHealthFilter] = useState<'all' | 'high_usage'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [editQuotasModalOpen, setEditQuotasModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [checkingOverages, setCheckingOverages] = useState(false);
  const [overageResult, setOverageResult] = useState<QuotaOverageCheckResult | null>(null);

  const [quotaForm, setQuotaForm] = useState({
    max_outlets: 1,
    max_registers: 2,
    max_users: 5,
  });

  const loadTenants = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/super-admin/tenants');
      const list = res?.data || res || [];
      setTenants(Array.isArray(list) ? list : []);
    } catch {
      toast.error(translateText('Failed to load tenant quotas from server.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTenants();
  }, []);

  useEffect(() => {
    if (!editQuotasModalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) setEditQuotasModalOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [editQuotasModalOpen, saving]);

  // Dynamic Telemetry Computations
  const stats = useMemo(() => {
    let totalOutletsUsed = 0;
    let totalOutletsMax = 0;
    let totalRegistersMax = 0;
    let totalUsersUsed = 0;
    let totalUsersMax = 0;
    let highUsageCount = 0;

    tenants.forEach((t) => {
      const m = getQuotaMetrics(t);
      totalOutletsUsed += m.outUsed;
      totalOutletsMax += m.outMax;
      totalRegistersMax += m.regMax;
      totalUsersUsed += m.usrUsed;
      totalUsersMax += m.usrMax;
      if (m.isHighUsage) highUsageCount += 1;
    });

    const outletRate =
      totalOutletsMax > 0 ? Math.round((totalOutletsUsed / totalOutletsMax) * 100) : 0;
    const userRate =
      totalUsersMax > 0 ? Math.round((totalUsersUsed / totalUsersMax) * 100) : 0;

    return {
      totalTenants: tenants.length,
      activeTenants: tenants.filter((t) => t.status === 'active').length,
      trialTenants: tenants.filter((t) => t.status === 'trial').length,
      totalOutletsUsed,
      totalOutletsMax,
      outletRate,
      totalRegistersMax,
      totalUsersUsed,
      totalUsersMax,
      userRate,
      highUsageCount,
      enterpriseCount: tenants.filter((t) => t.client_tier === 'enterprise_org').length,
      businessCount: tenants.filter((t) => t.client_tier === 'business_runner').length,
      personalCount: tenants.filter((t) => t.client_tier === 'free_personal').length,
    };
  }, [tenants]);

  const filteredTenants = useMemo(() => {
    return tenants.filter((t) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesSearch =
          t.name?.toLowerCase().includes(q) ||
          t.slug?.toLowerCase().includes(q) ||
          t.company_code?.toLowerCase().includes(q) ||
          t.email?.toLowerCase().includes(q);
        if (!matchesSearch) return false;
      }

      if (selectedTier !== 'all' && t.client_tier !== selectedTier) return false;

      if (healthFilter === 'high_usage') {
        const m = getQuotaMetrics(t);
        if (!m.isHighUsage) return false;
      }

      return true;
    });
  }, [tenants, search, selectedTier, healthFilter]);

  const handleOpenEditQuotas = (t: Tenant) => {
    const m = getQuotaMetrics(t);
    setSelectedTenant(t);
    setQuotaForm({
      max_outlets: m.outMax,
      max_registers: m.regMax,
      max_users: m.usrMax,
    });
    setEditQuotasModalOpen(true);
  };

  const handleApplyTierPreset = (tier: 'free_personal' | 'business_runner' | 'enterprise_org') => {
    const preset = getTierDefaultQuotas(tier);
    setQuotaForm({
      max_outlets: preset.maxOutlets,
      max_registers: preset.maxRegisters,
      max_users: preset.maxUsers,
    });
  };

  const handleRunOverageCheck = async () => {
    if (checkingOverages) return;
    setCheckingOverages(true);
    try {
      const res = await checkQuotaOveragesApi();
      if (res?.success && res.data) {
        setOverageResult(res.data);
        if (res.data.alerts_triggered > 0) {
          toast.success(
            `${translateText('Overage scan complete:')} ${res.data.alerts_triggered} ${translateText('alert(s) triggered across')} ${res.data.scanned_tenants} ${translateText('tenants.')}`
          );
        } else {
          toast.success(
            `${translateText('Overage scan complete:')} ${res.data.scanned_tenants} ${translateText('tenants scanned with 0 alerts.')}`
          );
        }
      } else {
        toast.error(translateText('Failed to run quota overage check.'));
      }
    } catch {
      toast.error(translateText('Error running quota overage check.'));
    } finally {
      setCheckingOverages(false);
    }
  };

  const handleSaveQuotas = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenant || saving) return;
    setSaving(true);
    try {
      const res = await apiFetch(`/super-admin/tenants/${selectedTenant.id}`, {
        method: 'PUT',
        body: JSON.stringify(quotaForm),
      });
      if (res?.success || res?.data) {
        toast.success(
          `${translateText('Quotas and limits updated for')} "${selectedTenant.name}"!`
        );
        setEditQuotasModalOpen(false);
        loadTenants();
      } else {
        toast.error(res?.message || translateText('Failed to update quota limits.'));
      }
    } catch {
      toast.error(translateText('Error saving quota limits to server.'));
    } finally {
      setSaving(false);
    }
  };

  const kpiCards = [
    {
      key: 'orgs',
      label: translateText('Organizations Managed'),
      value: stats.totalTenants,
      sub: `${stats.activeTenants} ${translateText('Active')} · ${stats.trialTenants} ${translateText('Trial')}`,
      icon: Building2,
      gradient: 'from-blue-600 to-indigo-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.22),transparent_65%)]',
      pill: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
      onClick: () => {
        setSelectedTier('all');
        setHealthFilter('all');
      },
      isCurrent: selectedTier === 'all' && healthFilter === 'all',
      ring: 'ring-blue-500/50 dark:ring-blue-400/50',
    },
    {
      key: 'outlets',
      label: translateText('Store Outlets Capacity'),
      value: stats.totalOutletsUsed,
      suffix: `/${stats.totalOutletsMax}`,
      sub: `${stats.outletRate}% ${translateText('used')}`,
      icon: Store,
      gradient: 'from-emerald-500 to-teal-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_65%)]',
      pill: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
      isCurrent: false,
      ring: '',
    },
    {
      key: 'users',
      label: translateText('Staff Seats Capacity'),
      value: stats.totalUsersUsed,
      suffix: `/${stats.totalUsersMax}`,
      sub: `${stats.userRate}% ${translateText('used')}`,
      icon: Users,
      gradient: 'from-violet-500 to-purple-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.22),transparent_65%)]',
      pill: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
      isCurrent: false,
      ring: '',
    },
    {
      key: 'alerts',
      label: translateText('High Usage Alerts'),
      value: stats.highUsageCount,
      sub:
        stats.highUsageCount === 0
          ? translateText('All Healthy')
          : translateText('≥ 80% Capacity'),
      icon: AlertTriangle,
      gradient:
        stats.highUsageCount > 0 ? 'from-amber-500 to-orange-600' : 'from-emerald-500 to-teal-600',
      glow:
        stats.highUsageCount > 0
          ? 'bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.15),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.22),transparent_65%)]'
          : 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_65%)]',
      pill:
        stats.highUsageCount > 0
          ? 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
      onClick: () => setHealthFilter((prev) => (prev === 'high_usage' ? 'all' : 'high_usage')),
      isCurrent: healthFilter === 'high_usage',
      ring: 'ring-amber-500/50 dark:ring-amber-400/50',
    },
  ];

  const tierChips = [
    { key: 'all', label: translateText('All Tiers'), count: stats.totalTenants, icon: Building2 },
    {
      key: 'enterprise_org',
      label: translateText('Enterprise'),
      count: stats.enterpriseCount,
      icon: Crown,
    },
    {
      key: 'business_runner',
      label: translateText('Biz Runner'),
      count: stats.businessCount,
      icon: Store,
    },
    {
      key: 'free_personal',
      label: translateText('Personal'),
      count: stats.personalCount,
      icon: User,
    },
  ];

  return (
    <div className="space-y-3 w-full font-sans pb-8">
      {/* 1. Compact Executive Header (no colored top strip) */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative overflow-hidden bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.07),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_60%)]" />
        <div className="relative flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/25">
            <Sliders className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
                {translateText('Quotas & Limits')}
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {translateText('Live Hard Caps')}
              </span>
              {stats.highUsageCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                  <AlertTriangle className="w-3 h-3" />
                  {stats.highUsageCount} {translateText('Near Limit')}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed mt-0.5">
              {translateText(
                'Inspect real-time capacity meters and configure multi-tenant hard quotas across physical store fleets, cashier registers, and staff seats.'
              )}
            </p>
          </div>
        </div>

        <div className="relative flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={handleRunOverageCheck}
            disabled={checkingOverages}
            className="px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-blue-600/25 flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
            title={translateText('Scan all tenants for quota overages')}
          >
            {checkingOverages ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5" />
            )}
            <span>
              {checkingOverages
                ? translateText('Scanning...')
                : translateText('Run Overage Check')}
            </span>
          </button>
          <button
            type="button"
            onClick={loadTenants}
            disabled={loading}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
            title={translateText('Refresh quotas')}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-blue-600 dark:text-blue-400 ${
                loading ? 'animate-spin' : ''
              }`}
            />
            <span>{translateText('Refresh')}</span>
          </button>
        </div>
      </motion.div>

      {/* 1b. Dismissible Quota Overage Scan Summary (#46) */}
      <AnimatePresence>
        {overageResult && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3"
          >
            <div className="flex items-start sm:items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5 flex-wrap">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    overageResult.alerts_triggered > 0
                      ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {overageResult.alerts_triggered > 0 ? (
                    <ShieldAlert className="w-4 h-4" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-50">
                    {translateText('Quota Overage Scan Summary')}
                  </h2>
                  <div className="flex items-center gap-2 flex-wrap mt-0.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 tabular-nums">
                      {overageResult.scanned_tenants} {translateText('Tenants Scanned')}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                        overageResult.alerts_triggered > 0
                          ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300'
                          : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {overageResult.alerts_triggered} {translateText('Alerts Triggered')}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOverageResult(null)}
                aria-label={translateText('Dismiss scan summary')}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {overageResult.alerts.length === 0 ? (
              <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/25 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {translateText(
                    'All scanned organizations are operating within safe quota thresholds.'
                  )}
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
                {overageResult.alerts.map((alert, idx) => {
                  const thresholdPill =
                    alert.threshold_pct >= 100
                      ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300 border-rose-200/80 dark:border-rose-500/30'
                      : alert.threshold_pct >= 95
                        ? 'bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300 border-orange-200/80 dark:border-orange-500/30'
                        : 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300 border-amber-200/80 dark:border-amber-500/30';

                  const resourceLabel =
                    alert.resource === 'outlets'
                      ? translateText('Outlets')
                      : alert.resource === 'users'
                        ? translateText('Users')
                        : alert.resource;

                  return (
                    <div
                      key={`${alert.tenant_id}-${alert.resource}-${idx}`}
                      className="flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                          {alert.tenant_name}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="font-semibold capitalize">{resourceLabel}</span>
                          <span>·</span>
                          <span className="font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                            {alert.usage_count} / {alert.limit_count}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border tabular-nums ${thresholdPill}`}
                      >
                        <AlertTriangle className="w-2.5 h-2.5" />
                        {alert.threshold_pct}%
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. 4 Sleek Compact Animated KPI Cards (~76px tall) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          const Tag = card.onClick ? motion.button : motion.div;
          return (
            <Tag
              key={card.key}
              type={card.onClick ? 'button' : undefined}
              onClick={card.onClick}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: idx * 0.04 }}
              whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
              className={`group relative overflow-hidden px-3.5 py-2.5 rounded-2xl border text-left bg-white dark:bg-[#111827] transition-shadow select-none shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] ${
                card.onClick ? 'cursor-pointer' : ''
              } ${
                card.isCurrent
                  ? `ring-2 ${card.ring} border-transparent`
                  : 'border-slate-200/80 dark:border-slate-800'
              }`}
            >
              <div className={`pointer-events-none absolute inset-0 ${card.glow}`} />
              <div className="relative flex items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                    {card.label}
                  </span>
                  <div className="mt-0.5 flex items-baseline gap-2 flex-wrap">
                    <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 tabular-nums tracking-tight leading-none">
                      {loading && tenants.length === 0 ? (
                        '—'
                      ) : (
                        <>
                          <AnimatedCount value={card.value} />
                          {card.suffix && (
                            <span className="text-sm font-bold text-slate-400 dark:text-slate-500">
                              {card.suffix}
                            </span>
                          )}
                        </>
                      )}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold truncate ${card.pill}`}
                    >
                      {card.sub}
                    </span>
                  </div>
                </div>
                <div
                  className={`w-8 h-8 rounded-xl bg-gradient-to-br ${card.gradient} text-white flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
            </Tag>
          );
        })}
      </div>

      {/* 3. Filter, Tier Chips, Alert Toggle & View Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-white dark:bg-[#111827] px-3.5 py-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-1.5 flex-wrap">
          {tierChips.map((chip) => {
            const ChipIcon = chip.icon;
            const active = selectedTier === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setSelectedTier(chip.key)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white shadow-xs shadow-blue-600/25'
                    : 'bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700/80'
                }`}
              >
                <ChipIcon className="w-3.5 h-3.5" />
                <span>{chip.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-md text-[10px] font-extrabold tabular-nums ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-white dark:bg-slate-900/70 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {chip.count}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() =>
              setHealthFilter((prev) => (prev === 'high_usage' ? 'all' : 'high_usage'))
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              healthFilter === 'high_usage'
                ? 'bg-amber-500 text-white shadow-xs shadow-amber-500/25'
                : 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/25'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>{translateText('High Usage (≥ 80%)')}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-1 xl:justify-end">
          <div className="relative flex-1 min-w-[210px] max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={translateText('Search organization, slug, code...')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 font-medium"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                aria-label={translateText('Clear search')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
              title={translateText('Cards View')}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{translateText('Cards')}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
              title={translateText('Table View')}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{translateText('Table')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Capacity Cards or Table */}
      {loading ? (
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-14 text-center">
          <div className="flex items-center justify-center gap-2.5 text-slate-500 dark:text-slate-400 text-xs font-bold">
            <div className="w-4 h-4 border-2 border-blue-600 dark:border-blue-400 border-t-transparent rounded-full animate-spin" />
            <span>{translateText('Loading quota telemetry...')}</span>
          </div>
        </div>
      ) : filteredTenants.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 px-6 py-16 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
            {healthFilter === 'high_usage'
              ? translateText('No organizations near capacity limits')
              : translateText('No organizations found')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {translateText('Try adjusting your tier or search filters.')}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredTenants.map((tenant) => {
            const tierConf = TIER_CONFIG[tenant.client_tier] || TIER_CONFIG.free_personal;
            const statusConf = STATUS_CONFIG[tenant.status] || STATUS_CONFIG.active;
            const TierIcon = tierConf.icon;
            const m = getQuotaMetrics(tenant);

            return (
              <motion.div
                key={tenant.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -2, transition: { type: 'spring', stiffness: 420, damping: 28 } }}
                className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] transition-shadow flex flex-col justify-between gap-4"
              >
                {/* Top Row */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <TierIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-slate-900 dark:text-slate-50 text-sm truncate">
                        {tenant.name}
                      </h3>
                      <p className="text-[11px] font-mono text-slate-400 dark:text-slate-500 truncate">
                        {tenant.company_code || `#${tenant.id}`} · {tenant.slug}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${tierConf.color}`}
                    >
                      {translateText(tierConf.label)}
                    </span>
                    {m.isHighUsage ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300">
                        <AlertTriangle className="w-2.5 h-2.5" />
                        {m.peakPct}% {translateText('Peak')}
                      </span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${statusConf.color}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${statusConf.dotColor}`} />
                        {translateText(statusConf.label)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Live Capacity Meters */}
                <div className="space-y-3 p-3 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-semibold">
                        <Store className="w-3.5 h-3.5 text-slate-400" />
                        {translateText('Stores')}
                      </span>
                      <span className="font-mono font-bold text-slate-900 dark:text-slate-50">
                        {m.outUsed} / {m.outMax}{' '}
                        <span className="text-[10px] text-slate-400">({m.outPct}%)</span>
                      </span>
                    </div>
                    <MeterBar pct={m.outPct} />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-semibold">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        {translateText('Users')}
                      </span>
                      <span className="font-mono font-bold text-slate-900 dark:text-slate-50">
                        {m.usrUsed} / {m.usrMax}{' '}
                        <span className="text-[10px] text-slate-400">({m.usrPct}%)</span>
                      </span>
                    </div>
                    <MeterBar pct={m.usrPct} />
                  </div>

                  <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/60 dark:border-slate-800 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-semibold">
                      <Monitor className="w-3.5 h-3.5 text-slate-400" />
                      {translateText('Max Registers')}
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-slate-50">
                      {m.regMax}
                    </span>
                  </div>
                </div>

                {/* Card Footer */}
                <button
                  type="button"
                  onClick={() => handleOpenEditQuotas(tenant)}
                  className="w-full py-2 px-3 rounded-xl bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-600 text-blue-700 dark:text-blue-300 hover:text-white font-bold text-xs transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{translateText('Adjust Quotas')}</span>
                </button>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/90 dark:bg-slate-900/80 border-b border-slate-200/80 dark:border-slate-800 text-[10px] uppercase font-extrabold text-slate-500 dark:text-slate-400 tracking-wider whitespace-nowrap">
                  <th className="px-4 py-3">{translateText('Store Organization')}</th>
                  <th className="px-3.5 py-3">{translateText('Client Tier')}</th>
                  <th className="px-3.5 py-3">{translateText('Status')}</th>
                  <th className="px-3.5 py-3 min-w-[160px]">{translateText('Stores')}</th>
                  <th className="px-3.5 py-3 min-w-[160px]">{translateText('Users')}</th>
                  <th className="px-3.5 py-3">{translateText('Max Registers')}</th>
                  <th className="px-3.5 py-3">{translateText('Capacity Health')}</th>
                  <th className="px-4 py-3 text-right">{translateText('Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredTenants.map((tenant) => {
                  const tierConf = TIER_CONFIG[tenant.client_tier] || TIER_CONFIG.free_personal;
                  const statusConf = STATUS_CONFIG[tenant.status] || STATUS_CONFIG.active;
                  const m = getQuotaMetrics(tenant);

                  return (
                    <tr
                      key={tenant.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/45 transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-extrabold text-slate-900 dark:text-slate-50">
                          {tenant.name}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                          {tenant.company_code || `#${tenant.id}`} · {tenant.slug}
                        </div>
                      </td>
                      <td className="px-3.5 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${tierConf.color}`}
                        >
                          {translateText(tierConf.label)}
                        </span>
                      </td>
                      <td className="px-3.5 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${statusConf.color}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusConf.dotColor}`} />
                          {translateText(statusConf.label)}
                        </span>
                      </td>
                      <td className="px-3.5 py-3.5">
                        <div className="space-y-1">
                          <div className="flex justify-between font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200">
                            <span>
                              {m.outUsed} / {m.outMax}
                            </span>
                            <span className="text-slate-400">{m.outPct}%</span>
                          </div>
                          <MeterBar pct={m.outPct} />
                        </div>
                      </td>
                      <td className="px-3.5 py-3.5">
                        <div className="space-y-1">
                          <div className="flex justify-between font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200">
                            <span>
                              {m.usrUsed} / {m.usrMax}
                            </span>
                            <span className="text-slate-400">{m.usrPct}%</span>
                          </div>
                          <MeterBar pct={m.usrPct} />
                        </div>
                      </td>
                      <td className="px-3.5 py-3.5 font-mono font-bold text-slate-800 dark:text-slate-200">
                        {m.regMax}
                      </td>
                      <td className="px-3.5 py-3.5 whitespace-nowrap">
                        {m.isHighUsage ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300">
                            <AlertTriangle className="w-3 h-3" />
                            {m.peakPct}% · {translateText('Near Limit')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="w-3 h-3" />
                            {translateText('Healthy')}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenEditQuotas(tenant)}
                          className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-600 text-blue-700 dark:text-blue-300 hover:text-white font-bold text-[11px] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>{translateText('Adjust Quotas')}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Adjust Quotas Modal (Full Light & Dark Mode) */}
      <Portal>
        <AnimatePresence>
          {editQuotasModalOpen && selectedTenant && (
            <div
              onClick={() => !saving && setEditQuotasModalOpen(false)}
              className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] font-sans"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ type: 'spring', damping: 26, stiffness: 320 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl w-full max-w-lg overflow-hidden"
              >
                <div className="relative overflow-hidden px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-center justify-between gap-3">
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.08),transparent_60%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.14),transparent_65%)]" />
                  <div className="relative flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm shadow-blue-600/25 shrink-0">
                      <SlidersHorizontal className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-black text-slate-900 dark:text-slate-50 text-sm sm:text-base truncate">
                        {translateText('Adjust Resource Quotas')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
                        {selectedTenant.name} · {selectedTenant.company_code}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => !saving && setEditQuotasModalOpen(false)}
                    disabled={saving}
                    aria-label={translateText('Close modal')}
                    className="relative p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveQuotas} className="p-5 space-y-4 text-xs">
                  {/* Tier Default Presets */}
                  <div className="space-y-2">
                    <label className="block font-bold text-slate-700 dark:text-slate-200">
                      {translateText('Apply Tier Default Preset')}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { key: 'free_personal', label: translateText('Personal') },
                          { key: 'business_runner', label: translateText('Biz Runner') },
                          { key: 'enterprise_org', label: translateText('Enterprise') },
                        ] as const
                      ).map((preset) => (
                        <button
                          key={preset.key}
                          type="button"
                          onClick={() => handleApplyTierPreset(preset.key)}
                          className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-500/15 text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-300 font-bold transition-colors cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Numeric Limits */}
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {translateText('Max Outlets')}
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={quotaForm.max_outlets}
                        onChange={(e) =>
                          setQuotaForm({
                            ...quotaForm,
                            max_outlets: parseInt(e.target.value, 10) || 1,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {translateText('Max Registers')}
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={quotaForm.max_registers}
                        onChange={(e) =>
                          setQuotaForm({
                            ...quotaForm,
                            max_registers: parseInt(e.target.value, 10) || 1,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                        {translateText('Max Users')}
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={quotaForm.max_users}
                        onChange={(e) =>
                          setQuotaForm({
                            ...quotaForm,
                            max_users: parseInt(e.target.value, 10) || 1,
                          })
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditQuotasModalOpen(false)}
                      disabled={saving}
                      className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {translateText('Cancel')}
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold shadow-sm shadow-blue-600/25 transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>
                        {saving ? translateText('Saving...') : translateText('Save Quotas')}
                      </span>
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </Portal>
    </div>
  );
}
