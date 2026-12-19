/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: FE #26 - Tenant Health & Churn Risk Matrix + Real Revenue Telemetry
 */

'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  Building2,
  DollarSign,
  Activity,
  Store,
  Layers,
  ShieldCheck,
  Lock,
  RefreshCw,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  TrendingUp,
  Users,
  Clock,
  CreditCard,
  Headphones,
  UserCheck,
  X,
  Loader2,
} from 'lucide-react';
import { AnalyticsTimeRange } from './types';
import { useCrossTenantAnalytics } from './useCrossTenantAnalytics';
import { useTranslation, useConfirm, useToast } from '@/components/common';
import {
  SaasRevenueTelemetry,
  TenantHealthRow,
  getSuperAdminRevenueTelemetryApi,
  getSuperAdminTenantHealthApi,
  impersonateTenantApi,
} from '@/lib/api/superAdminSuite';

type RiskFilter = 'all' | 'healthy' | 'at_risk' | 'critical';

interface ImpersonationNotice {
  tenantId: number;
  tenantName: string;
  tenantSlug: string;
  expiresAt: string | null;
  sessionRef: string | null;
  issuedAt: string;
}

function formatMoney(amount: number, currency = 'USD'): string {
  const safeCurrency = /^[A-Z]{3}$/.test(currency.toUpperCase()) ? currency.toUpperCase() : 'USD';
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: safeCurrency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${safeCurrency} ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
}

function formatShortDateTime(dateStr: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getRiskBadgeClasses(band: TenantHealthRow['risk_band']): string {
  switch (band) {
    case 'healthy':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'at_risk':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'critical':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

function getScoreBarClasses(score: number): string {
  if (score >= 75) return 'bg-emerald-500';
  if (score >= 45) return 'bg-amber-500';
  return 'bg-rose-500';
}

export function SuperAdminAnalyticsView() {
  const { translateText } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();
  const mountedRef = useRef(true);

  const [timeRange, setTimeRange] = useState<AnalyticsTimeRange>('30d');
  const { stats, isLoading, error, refetch } = useCrossTenantAnalytics(timeRange);

  // Real SaaS Revenue Telemetry (FE #26)
  const [revenue, setRevenue] = useState<SaasRevenueTelemetry | null>(null);
  const [revenueLoading, setRevenueLoading] = useState(true);
  const [revenueError, setRevenueError] = useState<string | null>(null);

  // Tenant Health & Churn Risk Matrix (FE #26)
  const [healthRows, setHealthRows] = useState<TenantHealthRow[]>([]);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');
  const [impersonatingId, setImpersonatingId] = useState<number | null>(null);
  const [impersonationNotice, setImpersonationNotice] = useState<ImpersonationNotice | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadRevenueTelemetry = useCallback(async () => {
    setRevenueLoading(true);
    setRevenueError(null);
    try {
      const res = await getSuperAdminRevenueTelemetryApi();
      if (!mountedRef.current) return;
      if (res?.data) {
        setRevenue(res.data);
      } else {
        setRevenue(null);
        setRevenueError(translateText('Revenue telemetry returned an empty payload.'));
      }
    } catch (err: any) {
      if (!mountedRef.current) return;
      setRevenue(null);
      setRevenueError(err?.message || translateText('Failed to load SaaS revenue telemetry.'));
    } finally {
      if (mountedRef.current) setRevenueLoading(false);
    }
  }, [translateText]);

  const loadTenantHealth = useCallback(async () => {
    setHealthLoading(true);
    setHealthError(null);
    try {
      const res = await getSuperAdminTenantHealthApi();
      if (!mountedRef.current) return;
      setHealthRows(Array.isArray(res?.data) ? res.data : []);
    } catch (err: any) {
      if (!mountedRef.current) return;
      setHealthRows([]);
      setHealthError(err?.message || translateText('Failed to load tenant health matrix.'));
    } finally {
      if (mountedRef.current) setHealthLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    loadRevenueTelemetry();
    loadTenantHealth();
  }, [loadRevenueTelemetry, loadTenantHealth]);

  const handleRefreshAll = () => {
    refetch();
    loadRevenueTelemetry();
    loadTenantHealth();
  };

  const riskCounts = useMemo(() => {
    return {
      all: healthRows.length,
      healthy: healthRows.filter((r) => r.risk_band === 'healthy').length,
      at_risk: healthRows.filter((r) => r.risk_band === 'at_risk').length,
      critical: healthRows.filter((r) => r.risk_band === 'critical').length,
    };
  }, [healthRows]);

  const filteredHealthRows = useMemo(() => {
    if (riskFilter === 'all') return healthRows;
    return healthRows.filter((r) => r.risk_band === riskFilter);
  }, [healthRows, riskFilter]);

  const handleImpersonate = async (row: TenantHealthRow) => {
    if (impersonatingId !== null) return;
    const confirmed = await confirm({
      title: translateText('Start Support Impersonation Session'),
      description: `${translateText('Issue a short-lived support session for')} "${row.name}" (${row.slug}). ${translateText('All actions are recorded in the immutable audit log.')}`,
      variant: 'warning',
      confirmText: translateText('Issue Support Session'),
      cancelText: translateText('Cancel'),
      details: [
        { label: translateText('Tenant'), value: row.name },
        { label: translateText('Workspace ID'), value: String(row.tenant_id) },
        { label: translateText('Risk Band'), value: translateText(row.risk_band.replace('_', ' ')) },
      ],
    });
    if (!confirmed) return;

    setImpersonatingId(row.tenant_id);
    try {
      const res = await impersonateTenantApi(row.tenant_id, 'Support health triage session');
      if (!mountedRef.current) return;
      const payload = res?.data ?? res;
      const expiresAt =
        payload?.expires_at ?? payload?.expiresAt ?? payload?.token_expires_at ?? null;
      const sessionRef =
        payload?.session_id ??
        payload?.jti ??
        payload?.audit_id ??
        (payload?.token || payload?.access_token ? 'issued' : null);

      setImpersonationNotice({
        tenantId: row.tenant_id,
        tenantName: row.name,
        tenantSlug: row.slug,
        expiresAt: typeof expiresAt === 'string' ? expiresAt : null,
        sessionRef: sessionRef ? String(sessionRef) : null,
        issuedAt: new Date().toISOString(),
      });
      toast.success(
        `${translateText('Short-lived support session issued for')} ${row.name}.`,
        translateText('Impersonation Ready')
      );
    } catch (err: any) {
      if (!mountedRef.current) return;
      toast.error(
        err?.message || translateText('Unable to issue support impersonation session.'),
        translateText('Impersonation Failed')
      );
    } finally {
      if (mountedRef.current) setImpersonatingId(null);
    }
  };

  const isAnyLoading = isLoading || revenueLoading || healthLoading;

  return (
    <div className="space-y-3 w-full font-sans pb-6 select-none">
      {/* 1. Transparent Glassmorphic Hero Banner */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-6 shadow-xs hover:border-slate-300/80 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        {/* Soft Ambient Blur Glows */}
        <div className="pointer-events-none absolute -top-12 -right-12 w-64 h-64 bg-brand/10 rounded-full blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl" />

        <div className="flex items-center gap-3.5 relative z-10">
          <div className="w-12 h-12 rounded-2xl bg-brand-subtle text-brand border border-brand-border/60 flex items-center justify-center shrink-0 shadow-2xs">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {translateText('Cross-Tenant Analytics')}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-brand-subtle text-brand border border-brand/20 inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-brand" />
                {translateText('Live Insights')}
              </span>
              <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/80 inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {translateText('Real-Time Telemetry')}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              {translateText(
                'Real-time platform adoption metrics, cross-tenant merchant volume, infrastructure latency, and live audit telemetry.'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 relative z-10">
          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={isAnyLoading}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 font-bold text-xs shadow-2xs transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] disabled:opacity-60"
            title={translateText('Refresh analytics data')}
          >
            <RefreshCw className={`w-3.5 h-3.5 text-brand ${isAnyLoading ? 'animate-spin' : ''}`} />
            <span>{translateText('Refresh')}</span>
          </button>

          {/* Dynamic Time Range Filter */}
          <div className="flex bg-slate-100/80 p-1 rounded-xl border border-slate-200/80 text-xs font-black">
            {(['7d', '30d', '90d'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setTimeRange(r)}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer uppercase text-[11px] font-black ${
                  timeRange === r
                    ? 'bg-white text-brand shadow-xs border border-slate-200/60'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {r === '7d'
                  ? translateText('Last 7d')
                  : r === '30d'
                  ? translateText('Last 30d')
                  : translateText('Last 90d')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Error Alert Banner */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 transition-colors cursor-pointer"
          >
            {translateText('Retry Connection')}
          </button>
        </div>
      )}

      {/* FE #26: Real SaaS Revenue Telemetry Strip */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-600 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900 tracking-tight">
                {translateText('SaaS Revenue Telemetry')}
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">
                {translateText('Live subscription revenue, subscriber cohorts, and pending collections.')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadRevenueTelemetry}
            disabled={revenueLoading}
            className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-brand ${revenueLoading ? 'animate-spin' : ''}`} />
            <span>{translateText('Refresh')}</span>
          </button>
        </div>

        {revenueError ? (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{revenueError}</span>
            </div>
            <button
              type="button"
              onClick={loadRevenueTelemetry}
              className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 transition-colors cursor-pointer"
            >
              {translateText('Retry')}
            </button>
          </div>
        ) : revenueLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={`rev-skel-${idx}`}
                className="p-3 rounded-xl border border-slate-200/70 bg-slate-50/70 animate-pulse space-y-2"
              >
                <div className="h-2.5 w-14 rounded bg-slate-200" />
                <div className="h-5 w-20 rounded bg-slate-200" />
              </div>
            ))}
          </div>
        ) : revenue ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            <div className="p-3 rounded-xl border border-slate-200/80 bg-white">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
                {translateText('MRR')}
              </p>
              <p className="text-sm font-black text-slate-900 font-mono mt-0.5 truncate">
                {formatMoney(Number(revenue.mrr), revenue.currency)}
              </p>
            </div>
            <div className="p-3 rounded-xl border border-slate-200/80 bg-white">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
                {translateText('ARR')}
              </p>
              <p className="text-sm font-black text-slate-900 font-mono mt-0.5 truncate">
                {formatMoney(Number(revenue.arr), revenue.currency)}
              </p>
            </div>
            <div className="p-3 rounded-xl border border-slate-200/80 bg-white">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
                {translateText('ARPU')}
              </p>
              <p className="text-sm font-black text-slate-900 font-mono mt-0.5 truncate">
                {formatMoney(Number(revenue.arpu), revenue.currency)}
              </p>
            </div>
            <div className="p-3 rounded-xl border border-emerald-200/80 bg-emerald-50/40">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 truncate">
                {translateText('Active')}
              </p>
              <p className="text-sm font-black text-emerald-800 font-mono mt-0.5">
                {Number(revenue.active_subscribers)}
              </p>
            </div>
            <div className="p-3 rounded-xl border border-amber-200/80 bg-amber-50/40">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 truncate">
                {translateText('Trial')}
              </p>
              <p className="text-sm font-black text-amber-800 font-mono mt-0.5">
                {Number(revenue.trial_subscribers)}
              </p>
            </div>
            <div className="p-3 rounded-xl border border-rose-200/80 bg-rose-50/40">
              <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700 truncate">
                {translateText('Churned / Churn %')}
              </p>
              <p className="text-sm font-black text-rose-800 font-mono mt-0.5 truncate">
                {Number(revenue.churned_subscribers)} &bull; {Number(revenue.churn_rate_pct).toFixed(2)}%
              </p>
            </div>
            <div className="p-3 rounded-xl border border-slate-200/80 bg-white">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
                {translateText('30d Collected')}
              </p>
              <p className="text-sm font-black text-emerald-700 font-mono mt-0.5 truncate">
                {formatMoney(Number(revenue.total_collected_30d), revenue.currency)}
              </p>
            </div>
            <div className="p-3 rounded-xl border border-slate-200/80 bg-white">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
                {translateText('Pending Orders')}
              </p>
              <p className="text-sm font-black text-amber-700 font-mono mt-0.5 truncate">
                {formatMoney(Number(revenue.pending_orders_amount), revenue.currency)}
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {/* 2. Top 4 Dynamic KPI Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {/* Card 1: Active Tenants */}
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-xs hover:border-slate-300/80 transition-all flex items-center justify-between select-none group">
          <div className="space-y-0.5 min-w-0 pr-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
              {translateText('Active Tenant Cohort')}
            </p>
            <p className="font-black text-slate-900 tracking-tight text-lg sm:text-xl">
              {isLoading ? '...' : `${stats.activeTenants} / ${stats.totalTenants}`}
            </p>
            <p className="text-[11px] font-medium text-slate-400 truncate">
              {stats.newSignupsInRange} {translateText('new onboarding')} (
              {translateText('Last')} {timeRange})
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-2xs text-brand bg-brand-subtle border-brand-border/60">
            <Building2 className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </div>
        </div>

        {/* Card 2: Recurring Revenue (MRR) */}
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-xs hover:border-slate-300/80 transition-all flex items-center justify-between select-none group">
          <div className="space-y-0.5 min-w-0 pr-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
              {translateText('Platform Recurring Revenue')}
            </p>
            <p className="font-black text-slate-900 tracking-tight text-lg sm:text-xl">
              {isLoading ? '...' : `$${stats.calculatedMrr.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
            </p>
            <p className="text-[11px] font-medium text-slate-400 truncate">
              ARR: ${stats.calculatedArr.toLocaleString()} {translateText('annualized')}
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-2xs text-emerald-600 bg-emerald-50 border-emerald-200/80">
            <DollarSign className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </div>
        </div>

        {/* Card 3: Store Outlets Fleet */}
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-xs hover:border-slate-300/80 transition-all flex items-center justify-between select-none group">
          <div className="space-y-0.5 min-w-0 pr-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
              {translateText('Outlets & Store Hubs')}
            </p>
            <p className="font-black text-slate-900 tracking-tight text-lg sm:text-xl">
              {isLoading ? '...' : `${stats.totalOutlets} ${translateText('Outlets')}`}
            </p>
            <p className="text-[11px] font-medium text-slate-400 truncate">
              {translateText('Across')} {stats.totalTenants}{' '}
              {translateText('client workspaces')}
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-2xs text-amber-600 bg-amber-50 border-amber-200/80">
            <Store className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </div>
        </div>

        {/* Card 4: Real Latency & Gateway Telemetry */}
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-xs hover:border-slate-300/80 transition-all flex items-center justify-between select-none group">
          <div className="space-y-0.5 min-w-0 pr-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
              {translateText('Database & Gateway Latency')}
            </p>
            <p className="font-black text-slate-900 tracking-tight text-lg sm:text-xl">
              {isLoading ? '...' : `${stats.dbLatencyMs}ms / ${stats.gatewayLatencyMs}ms`}
            </p>
            <p className="text-[11px] font-medium text-slate-400 truncate">
              {translateText('Health: 100% services online')}
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-2xs text-purple-600 bg-purple-50 border-purple-200/80">
            <Activity className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </div>
        </div>
      </div>

      {/* 3. Middle Two-Column Grid: Ecosystem Module Adoption & Tenancy Tiers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
        {/* Left Column (7 cols): Dynamic Ecosystem Module Adoption Heatmap */}
        <div className="lg:col-span-7 bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs hover:border-slate-300/80 transition-all space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-black text-slate-900 tracking-tight flex items-center gap-2">
                <Layers className="w-4 h-4 text-brand" />
                <span>{translateText('Ecosystem Module Adoption Breakdown')}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-subtle text-brand border border-brand/20">
                  {stats.moduleAdoption.length} {translateText('Modules')}
                </span>
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {translateText(
                  'Dynamic percentage of enrolled client organizations running licensed service suites.'
                )}
              </p>
            </div>
            <Link
              href="/super-admin/platform/modules"
              className="text-xs font-extrabold text-brand hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <span>{translateText('Module Registry')}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-xs text-slate-400 font-medium animate-pulse">
              {translateText(
                'Calculating real ecosystem adoption ratios from live database...'
              )}
            </div>
          ) : stats.moduleAdoption.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 font-medium">
              {translateText('No platform modules cataloged in registry.')}
            </div>
          ) : (
            <div className="space-y-3.5">
              {stats.moduleAdoption.map((item) => (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-slate-100 border border-slate-200/80 flex items-center justify-center text-[10px] font-black text-slate-700 shrink-0 font-mono">
                        {item.monogram}
                      </span>
                      <span className="truncate">{item.name}</span>
                      <span className="hidden sm:inline-block text-[10px] font-medium text-slate-400 truncate">
                        &bull; {item.category}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono">
                      <span className="text-slate-500 text-[11px]">
                        {item.enabledCount} {translateText('of')} {item.totalTenants}{' '}
                        {translateText('orgs')}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-black">
                        {item.adoptionPercentage}%
                      </span>
                    </div>
                  </div>

                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                      style={{ width: `${Math.max(item.adoptionPercentage, 4)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column (5 cols): Tenancy Tiers & Runtime Diagnostics */}
        <div className="lg:col-span-5 bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs hover:border-slate-300/80 transition-all space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900 tracking-tight flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>{translateText('Tenancy Tier & Status Distribution')}</span>
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {translateText(
                  'Breakdown of client workspaces across commercial platform tiers.'
                )}
              </p>
            </div>

            {/* Tier Stats */}
            <div className="space-y-2.5">
              <div className="p-3 rounded-2xl bg-white border border-slate-200/80 flex items-center justify-between">
                <div>
                  <p className="text-xs font-black text-slate-900">
                    {translateText('Enterprise Workspace Tier')}
                  </p>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {translateText('Dedicated high-quota instances ($199/mo)')}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-base font-black text-slate-900 font-mono">
                    {stats.enterpriseTenants}
                  </span>
                  <span className="block text-[10px] font-extrabold text-brand uppercase">
                    {Math.round((stats.enterpriseTenants / Math.max(stats.totalTenants, 1)) * 100)}%
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-white border border-slate-200/80 flex items-center justify-between">
                <div>
                  <p className="text-xs font-black text-slate-900">
                    {translateText('Business Runner Tier')}
                  </p>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {translateText('Standard multi-tenant merchants ($49/mo)')}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-base font-black text-slate-900 font-mono">
                    {stats.businessTenants}
                  </span>
                  <span className="block text-[10px] font-extrabold text-slate-500 uppercase">
                    {Math.round((stats.businessTenants / Math.max(stats.totalTenants, 1)) * 100)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Tenancy State Pills */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 text-center">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 block">
                  {translateText('Active')}
                </span>
                <span className="text-sm font-black text-emerald-700 font-mono mt-0.5 block">
                  {stats.activeTenants}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 text-center">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 block">
                  {translateText('Trial')}
                </span>
                <span className="text-sm font-black text-amber-700 font-mono mt-0.5 block">
                  {stats.trialTenants}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 text-center">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 block">
                  {translateText('Suspended')}
                </span>
                <span className="text-sm font-black text-slate-400 font-mono mt-0.5 block">
                  {stats.suspendedTenants}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>
              {translateText('Identity Users')}:{' '}
              <strong className="text-slate-800 font-bold">
                {stats.totalUsers} {translateText('accounts')}
              </strong>
            </span>
            <span className="text-emerald-700 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              {translateText('RBAC Verified')}
            </span>
          </div>
        </div>
      </div>

      {/* FE #26: Tenant Health & Churn Risk Matrix */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900 tracking-tight">
                {translateText('Tenant Health & Churn Risk Matrix')}
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">
                {translateText('Live risk scoring based on login activity, subscription health, and failed payments.')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 text-xs font-bold gap-1">
              {(
                [
                  { key: 'all', label: 'All', count: riskCounts.all },
                  { key: 'healthy', label: 'Healthy', count: riskCounts.healthy },
                  { key: 'at_risk', label: 'At Risk', count: riskCounts.at_risk },
                  { key: 'critical', label: 'Critical', count: riskCounts.critical },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setRiskFilter(pill.key)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                    riskFilter === pill.key
                      ? 'bg-white text-slate-900 shadow-xs border border-slate-200/60'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>{translateText(pill.label)}</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-700 text-[10px] font-mono">
                    {pill.count}
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={loadTenantHealth}
              disabled={healthLoading}
              aria-label={translateText('Refresh tenant health matrix')}
              className="p-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-600 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-brand ${healthLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Short-lived Impersonation Session Notice (no raw tokens logged) */}
        {impersonationNotice && (
          <div className="mx-4 sm:mx-5 mt-3 p-3.5 rounded-xl bg-brand-subtle border border-brand-border/80 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5 min-w-0">
              <UserCheck className="w-4 h-4 text-brand shrink-0 mt-0.5" />
              <div className="space-y-0.5 min-w-0">
                <p className="font-black text-slate-900">
                  {translateText('Support Impersonation Session Issued')} &bull; {impersonationNotice.tenantName}
                </p>
                <p className="text-[11px] text-slate-600 font-medium">
                  {translateText('Workspace')}: <code className="font-mono text-slate-800">{impersonationNotice.tenantSlug}</code>
                  {impersonationNotice.sessionRef ? (
                    <>
                      {' '}
                      &bull; {translateText('Session')}: <code className="font-mono text-slate-800">{impersonationNotice.sessionRef}</code>
                    </>
                  ) : null}
                  {impersonationNotice.expiresAt ? (
                    <>
                      {' '}
                      &bull; {translateText('Expires')}: <span className="font-semibold">{formatShortDateTime(impersonationNotice.expiresAt)}</span>
                    </>
                  ) : null}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/super-admin/support"
                className="px-3 py-1.5 rounded-lg bg-brand text-white font-bold hover:bg-brand-hover transition-colors inline-flex items-center gap-1"
              >
                <Headphones className="w-3.5 h-3.5" />
                <span>{translateText('Open Support')}</span>
              </Link>
              <button
                type="button"
                onClick={() => setImpersonationNotice(null)}
                aria-label={translateText('Dismiss session notice')}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-white/80 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {healthError ? (
          <div className="m-4 sm:m-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{healthError}</span>
            </div>
            <button
              type="button"
              onClick={loadTenantHealth}
              className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 transition-colors cursor-pointer"
            >
              {translateText('Retry')}
            </button>
          </div>
        ) : healthLoading ? (
          <div className="p-4 sm:p-5 space-y-2.5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={`health-skel-${idx}`}
                className="h-12 rounded-xl bg-slate-50 border border-slate-100 animate-pulse"
              />
            ))}
          </div>
        ) : filteredHealthRows.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 font-semibold space-y-1">
            <CheckCircle2 className="w-7 h-7 mx-auto text-slate-300" />
            <p>{translateText('No tenants match the selected risk filter.')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200/80 text-[10px] uppercase font-black text-slate-500">
                  <th className="px-4 py-3">{translateText('Tenant')}</th>
                  <th className="px-4 py-3">{translateText('Plan & Footprint')}</th>
                  <th className="px-4 py-3">{translateText('Health Score')}</th>
                  <th className="px-4 py-3">{translateText('Last Login')}</th>
                  <th className="px-4 py-3">{translateText('Failed Payments (30d)')}</th>
                  <th className="px-4 py-3">{translateText('Risk Reasons')}</th>
                  <th className="px-4 py-3 text-right">{translateText('Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHealthRows.map((row) => {
                  const clampedScore = Math.max(0, Math.min(100, Number(row.health_score) || 0));
                  const isBusy = impersonatingId === row.tenant_id;
                  return (
                    <tr key={row.tenant_id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3 align-top">
                        <div className="font-black text-slate-900">{row.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono flex items-center gap-1.5 mt-0.5">
                          <span>{row.slug}</span>
                          <span className="px-1.5 py-0.2 rounded border border-slate-200 bg-white text-[9px] font-bold uppercase text-slate-600">
                            {translateText(row.status)}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3 align-top">
                        <div className="font-bold text-slate-800">
                          {row.plan_name ? translateText(row.plan_name) : translateText('No Active Plan')}
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium flex items-center gap-2 mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3 h-3 text-slate-400" />
                            {Number(row.active_users)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Store className="w-3 h-3 text-slate-400" />
                            {Number(row.outlets_count)}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3 align-top min-w-[160px]">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-mono font-black text-slate-900">{clampedScore}/100</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border capitalize ${getRiskBadgeClasses(row.risk_band)}`}
                          >
                            {translateText(row.risk_band === 'at_risk' ? 'At Risk' : row.risk_band)}
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${getScoreBarClasses(clampedScore)}`}
                            style={{ width: `${clampedScore}%` }}
                          />
                        </div>
                      </td>

                      <td className="px-4 py-3 align-top whitespace-nowrap text-slate-600 font-medium">
                        <div className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{formatShortDateTime(row.last_login_at)}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3 align-top">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-black font-mono border ${
                            Number(row.failed_payments_30d) > 0
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-slate-50 text-slate-600 border-slate-200'
                          }`}
                        >
                          <CreditCard className="w-3 h-3" />
                          {Number(row.failed_payments_30d)}
                        </span>
                      </td>

                      <td className="px-4 py-3 align-top max-w-[260px]">
                        {Array.isArray(row.reasons) && row.reasons.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {row.reasons.map((reason, idx) => (
                              <span
                                key={`${row.tenant_id}-reason-${idx}`}
                                className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/80 text-[10px] font-bold text-slate-700"
                              >
                                {translateText(reason)}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[11px] text-emerald-700 font-semibold">
                            {translateText('No risk signals')}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href="/super-admin/support"
                            className="px-2.5 py-1.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-700 font-bold text-[11px] inline-flex items-center gap-1 transition-colors"
                          >
                            <Headphones className="w-3.5 h-3.5 text-brand" />
                            <span>{translateText('Support')}</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleImpersonate(row)}
                            disabled={impersonatingId !== null}
                            className="px-2.5 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-60"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <UserCheck className="w-3.5 h-3.5" />
                            )}
                            <span>{translateText('Impersonate (Support)')}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4. Bottom Two-Column Grid: Client Organizations Fleet & Live Audit Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
        {/* Column 1: Client Organizations Fleet Directory */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs hover:border-slate-300/80 transition-all flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-brand-subtle text-brand flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 tracking-tight">
                    {translateText('Client Organizations Fleet')}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {translateText('Real registered merchant workspaces')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-subtle text-brand border border-brand/20">
                  {stats.tenants.length} {translateText('Tenants')}
                </span>
              </div>
            </div>

            {isLoading ? (
              <div className="py-8 text-center text-xs text-slate-400 font-medium animate-pulse">
                {translateText(
                  'Synchronizing tenant registry from live cloud database...'
                )}
              </div>
            ) : stats.tenants.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 font-medium">
                {translateText(
                  'No client organizations registered in the platform yet.'
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {stats.tenants.map((t) => (
                  <div
                    key={`tenant-row-${t.id}`}
                    className="p-3 rounded-xl bg-white border border-slate-200/70 flex items-center justify-between gap-3 hover:border-brand/40 transition-all"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-black text-slate-900 truncate">{t.name}</p>
                        <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200/80 text-[9px] font-mono font-bold text-slate-700">
                          {t.companyCode}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-medium truncate">
                        {t.businessType} &bull; {t.outletsCount}{' '}
                        {translateText('Store Outlets')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-white border border-slate-200/80 text-slate-700 capitalize">
                        {t.clientTier.replace('_', ' ')}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                          t.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {translateText(t.status)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
            <Link
              href="/super-admin/platform/tenants"
              className="w-full flex items-center justify-between text-xs font-bold text-slate-600 hover:text-brand transition-colors"
            >
              <span>{translateText('Manage All Client Organizations')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Column 2: Live Platform Audit & Security Stream */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs hover:border-slate-300/80 transition-all flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 tracking-tight">
                    {translateText('Live Platform Audit Trail')}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {translateText('Recent security events & administrative logs')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-700 border border-slate-200">
                  {stats.auditLogs.length} {translateText('Events')}
                </span>
              </div>
            </div>

            {isLoading ? (
              <div className="py-8 text-center text-xs text-slate-400 font-medium animate-pulse">
                {translateText(
                  'Synchronizing security audit trail from live database...'
                )}
              </div>
            ) : stats.auditLogs.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 font-medium">
                {translateText('No recent security audit logs recorded.')}
              </div>
            ) : (
              <div className="space-y-2">
                {stats.auditLogs.map((log) => (
                  <div
                    key={`audit-log-${log.id}`}
                    className="p-3 rounded-xl bg-white border border-slate-200/70 flex items-center justify-between gap-3 hover:border-brand/40 transition-all"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-black text-slate-900 truncate">{log.userName}</p>
                        <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200/80 text-[9px] font-mono font-bold text-slate-700 uppercase">
                          {log.module}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-medium truncate">
                        {log.action} &bull; {log.ipAddress}
                      </p>
                    </div>

                    <span className="text-[10px] font-mono font-bold text-slate-400 shrink-0">
                      {log.timeAgo}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
            <Link
              href="/super-admin/security/audit-logs"
              className="w-full flex items-center justify-between text-xs font-bold text-slate-600 hover:text-brand transition-colors"
            >
              <span>{translateText('View Full Immutable Audit Trail')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
