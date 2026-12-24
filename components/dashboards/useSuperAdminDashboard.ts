/**
 * Author: Antigravity Team
 * Date: 2026-12-23
 * Task: UX-SUPERADMIN-DASHBOARD-REDESIGN - 100% live dynamic Super Admin dashboard hook (tenants, platform-modules, infrastructure telemetry, audit logs)
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '@/lib/api';

export interface DashboardStats {
  totalOrgs: number;
  activeOrgs: number;
  trialOrgs: number;
  suspendedOrgs: number;
  mrr: number;
  arr: number;
  signupsToday: number;
  signupsWeek: number;
  signupsMonth: number;
  attentionCount: number;
  mrrDeltaPct: number | null;
  orgsDeltaPct: number | null;
}

export interface GrowthPoint {
  month: string;
  mrr: number;
  orgs: number;
  signups: number;
}

export interface ModuleAdoptionMetric {
  id: string;
  name: string;
  category: string;
  count: number;
  totalOrgs: number;
  isActive: boolean;
  isCore: boolean;
  color: string;
  bgColor: string;
  textColor: string;
}

export interface AuditActivity {
  id: string;
  userName: string;
  action: string;
  module: string;
  ipAddress: string;
  createdAt: string;
  timeAgo: string;
  detail?: string;
}

export interface ServiceHealthTelemetry {
  id: string;
  name: string;
  domain: string;
  port: number;
  latencyMs: number;
  status: 'healthy' | 'degraded' | 'offline' | 'down';
  uptime: string;
  memory: string;
  cpu: string;
  version: string;
  lastChecked: string;
}

export interface ClusterTelemetrySummary {
  healthyCount: number;
  totalCount: number;
  dbSizeMb: number | null;
  threadsConnected: number | null;
  redisStatus: string | null;
  redisMemory: string | null;
  hostCpuPercent: number | null;
  hostMemoryPercent: number | null;
  timestamp: string | null;
}

function resolveModulePalette(id: string, idx: number) {
  const key = id.toLowerCase();
  if (key.includes('pos') || key.includes('cashier')) {
    return { color: 'from-violet-600 to-purple-400', bgColor: 'bg-violet-50', textColor: 'text-violet-600' };
  }
  if (key.includes('inventory')) {
    return { color: 'from-amber-500 to-orange-400', bgColor: 'bg-amber-50', textColor: 'text-amber-600' };
  }
  if (key.includes('hrm') || key.includes('staff')) {
    return { color: 'from-rose-500 to-pink-400', bgColor: 'bg-rose-50', textColor: 'text-rose-600' };
  }
  if (key.includes('crm')) {
    return { color: 'from-blue-600 to-sky-400', bgColor: 'bg-blue-50', textColor: 'text-blue-600' };
  }
  if (key.includes('financ')) {
    return { color: 'from-emerald-500 to-teal-400', bgColor: 'bg-emerald-50', textColor: 'text-emerald-600' };
  }
  if (key.includes('kds') || key.includes('kitchen')) {
    return { color: 'from-orange-500 to-amber-400', bgColor: 'bg-orange-50', textColor: 'text-orange-600' };
  }
  if (key.includes('cfd') || key.includes('customer-display')) {
    return { color: 'from-sky-500 to-cyan-400', bgColor: 'bg-sky-50', textColor: 'text-sky-600' };
  }
  return MODULE_PALETTE[idx % MODULE_PALETTE.length];
}

const MODULE_PALETTE = [
  { color: 'from-brand to-blue-400', bgColor: 'bg-brand-subtle', textColor: 'text-brand' },
  { color: 'from-emerald-500 to-teal-400', bgColor: 'bg-emerald-50', textColor: 'text-emerald-600' },
  { color: 'from-amber-500 to-orange-400', bgColor: 'bg-amber-50', textColor: 'text-amber-600' },
  { color: 'from-indigo-500 to-violet-400', bgColor: 'bg-indigo-50', textColor: 'text-indigo-600' },
  { color: 'from-rose-500 to-pink-400', bgColor: 'bg-rose-50', textColor: 'text-rose-600' },
  { color: 'from-sky-500 to-cyan-400', bgColor: 'bg-sky-50', textColor: 'text-sky-600' },
];

function getRelativeTime(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    const now = new Date();
    const diffSec = Math.floor((now.getTime() - d.getTime()) / 1000);
    if (diffSec < 60) return `${Math.max(1, diffSec)}s ago`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  } catch {
    return 'recently';
  }
}

function normalizeServiceStatus(raw: unknown): 'healthy' | 'degraded' | 'offline' | 'down' {
  const s = String(raw || '').toLowerCase();
  if (s === 'healthy' || s === 'online' || s === 'operational' || s === 'ok') return 'healthy';
  if (s === 'degraded' || s === 'warning') return 'degraded';
  if (s === 'offline') return 'offline';
  return 'down';
}

function parseLatencyMs(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.round(raw);
  const match = String(raw ?? '').match(/([\d.]+)/);
  return match ? Math.round(parseFloat(match[1])) : 0;
}

export function useSuperAdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalOrgs: 0,
    activeOrgs: 0,
    trialOrgs: 0,
    suspendedOrgs: 0,
    mrr: 0,
    arr: 0,
    signupsToday: 0,
    signupsWeek: 0,
    signupsMonth: 0,
    attentionCount: 0,
    mrrDeltaPct: null,
    orgsDeltaPct: null,
  });

  const [growthData, setGrowthData] = useState<GrowthPoint[]>([]);
  const [moduleStats, setModuleStats] = useState<ModuleAdoptionMetric[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditActivity[]>([]);
  const [healthTelemetry, setHealthTelemetry] = useState<ServiceHealthTelemetry[]>([]);
  const [clusterSummary, setClusterSummary] = useState<ClusterTelemetrySummary>({
    healthyCount: 0,
    totalCount: 0,
    dbSizeMb: null,
    threadsConnected: null,
    redisStatus: null,
    redisMemory: null,
    hostCpuPercent: null,
    hostMemoryPercent: null,
    timestamp: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [tenantsRes, auditRes, modulesRes, telemetryRes] = await Promise.allSettled([
        apiFetch('/super-admin/tenants'),
        apiFetch('/audit-logs'),
        apiFetch('/super-admin/platform-modules?all=1'),
        apiFetch('/super-admin/infrastructure/telemetry'),
      ]);

      const tenantsData =
        tenantsRes.status === 'fulfilled' && tenantsRes.value?.success
          ? tenantsRes.value.data || []
          : [];
      const tenantStatsRaw =
        tenantsRes.status === 'fulfilled' && tenantsRes.value?.stats
          ? tenantsRes.value.stats
          : {};

      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();

      let calculatedMrr = 0;
      let todayCount = 0;
      let weekCount = 0;
      let monthCount = 0;

      tenantsData.forEach((t: any) => {
        const created = t.created_at ? new Date(t.created_at) : null;
        if (created) {
          if (created >= oneDayAgo) todayCount++;
          if (created >= sevenDaysAgo) weekCount++;
          if (created.getMonth() === currentMonth && created.getFullYear() === currentYear) {
            monthCount++;
          }
        }

        if (t.status === 'active') {
          const subPrice = Number(t.subscription?.agreed_price ?? t.subscription?.price);
          if (!isNaN(subPrice) && subPrice > 0) {
            calculatedMrr += subPrice;
          }
        }
      });

      const totalOrgs = tenantStatsRaw.total ?? tenantsData.length;
      const activeOrgs =
        tenantStatsRaw.active ?? tenantsData.filter((t: any) => t.status === 'active').length;
      const trialOrgs =
        tenantStatsRaw.trial ?? tenantsData.filter((t: any) => t.status === 'trial').length;
      const suspendedOrgs =
        tenantStatsRaw.suspended ?? tenantsData.filter((t: any) => t.status === 'suspended').length;

      // 2. Compute Growth Cohorts (Last 6 Months) from real tenant timestamps
      const monthsList: { label: string; year: number; monthIndex: number }[] = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(currentYear, currentMonth - i, 1);
        monthsList.push({
          label: d.toLocaleString('default', { month: 'short' }),
          year: d.getFullYear(),
          monthIndex: d.getMonth(),
        });
      }

      const dynamicGrowth: GrowthPoint[] = monthsList.map((m) => {
        const endOfMonth = new Date(m.year, m.monthIndex + 1, 0, 23, 59, 59);
        const startOfMonth = new Date(m.year, m.monthIndex, 1, 0, 0, 0);

        const cumulativeTenants = tenantsData.filter((t: any) => {
          if (!t.created_at) return true;
          return new Date(t.created_at) <= endOfMonth;
        });

        const newSignups = tenantsData.filter((t: any) => {
          if (!t.created_at) return false;
          const d = new Date(t.created_at);
          return d >= startOfMonth && d <= endOfMonth;
        }).length;

        let monthMrr = 0;
        cumulativeTenants.forEach((t: any) => {
          if (t.status === 'active') {
            const price = Number(t.subscription?.agreed_price ?? t.subscription?.price);
            if (!isNaN(price) && price > 0) monthMrr += price;
          }
        });

        return {
          month: m.label,
          mrr: monthMrr,
          orgs: cumulativeTenants.length,
          signups: newSignups,
        };
      });
      setGrowthData(dynamicGrowth);

      // Compute MoM deltas from last 2 months of live growth data
      const prevPoint = dynamicGrowth.length >= 2 ? dynamicGrowth[dynamicGrowth.length - 2] : null;
      const currPoint = dynamicGrowth.length >= 1 ? dynamicGrowth[dynamicGrowth.length - 1] : null;
      const mrrDeltaPct =
        prevPoint && currPoint && prevPoint.mrr > 0
          ? Math.round(((currPoint.mrr - prevPoint.mrr) / prevPoint.mrr) * 100)
          : null;
      const orgsDeltaPct =
        prevPoint && currPoint && prevPoint.orgs > 0
          ? Math.round(((currPoint.orgs - prevPoint.orgs) / prevPoint.orgs) * 100)
          : null;

      setStats({
        totalOrgs,
        activeOrgs,
        trialOrgs,
        suspendedOrgs,
        mrr: calculatedMrr,
        arr: calculatedMrr * 12,
        signupsToday: todayCount,
        signupsWeek: weekCount,
        signupsMonth: monthCount,
        attentionCount: suspendedOrgs,
        mrrDeltaPct,
        orgsDeltaPct,
      });

      // 3. 100% Dynamic Module Adoption from GET /super-admin/platform-modules
      const rawModules =
        modulesRes.status === 'fulfilled' && modulesRes.value?.success && Array.isArray(modulesRes.value.data)
          ? modulesRes.value.data
          : [];

      const calculatedModules: ModuleAdoptionMetric[] = rawModules
        .map((mod: any, idx: number) => {
          const palette = resolveModulePalette(String(mod.id || ''), idx);
          const count = Number(mod.adoption_count ?? 0);
          return {
            id: String(mod.id),
            name: String(mod.name || mod.id),
            category: String(mod.category || 'Platform'),
            count: Number.isFinite(count) ? count : 0,
            totalOrgs: Math.max(totalOrgs, 1),
            isActive: Boolean(mod.is_active ?? true),
            isCore: Boolean(mod.is_core ?? false),
            ...palette,
          };
        })
        .sort((a: ModuleAdoptionMetric, b: ModuleAdoptionMetric) => b.count - a.count);

      setModuleStats(calculatedModules);

      // 4. Process Real Audit Trail Events
      if (auditRes.status === 'fulfilled' && auditRes.value?.data) {
        const rawLogs = Array.isArray(auditRes.value.data) ? auditRes.value.data : [];
        const parsedLogs: AuditActivity[] = rawLogs.slice(0, 10).map((log: any) => ({
          id: String(log.id),
          userName: log.user_name || 'System User',
          action: log.action || 'Operational Event',
          module: log.module || 'system',
          ipAddress: log.ip_address || '—',
          createdAt: log.created_at || new Date().toISOString(),
          timeAgo: getRelativeTime(log.created_at),
          detail: typeof log.payload === 'string' ? log.payload : undefined,
        }));
        setAuditLogs(parsedLogs);
      }

      // 5. 100% Dynamic Live Infrastructure Telemetry from GET /super-admin/infrastructure/telemetry
      if (telemetryRes.status === 'fulfilled' && telemetryRes.value?.success && telemetryRes.value?.data) {
        const tData = telemetryRes.value.data;
        const rawServices = Array.isArray(tData.services) ? tData.services : [];
        const checkedLabel = tData.timestamp ? getRelativeTime(tData.timestamp) : 'Just now';

        const mappedServices: ServiceHealthTelemetry[] = rawServices.map((svc: any) => ({
          id: String(svc.id || svc.name),
          name: String(svc.name || svc.service || svc.id),
          domain: String(svc.service || svc.database || svc.container || ''),
          port: Number(svc.port || 0),
          latencyMs: parseLatencyMs(svc.latency),
          status: normalizeServiceStatus(svc.status),
          uptime: String(svc.uptime || 'N/A'),
          memory: String(svc.memory || 'N/A'),
          cpu: String(svc.cpu || 'N/A'),
          version: String(svc.version || ''),
          lastChecked: checkedLabel,
        }));

        setHealthTelemetry(mappedServices);
        setClusterSummary({
          healthyCount: mappedServices.filter((s) => s.status === 'healthy').length,
          totalCount: mappedServices.length,
          dbSizeMb: typeof tData.dbSizeMb === 'number' ? tData.dbSizeMb : null,
          threadsConnected: typeof tData.threadsConnected === 'number' ? tData.threadsConnected : null,
          redisStatus: tData.redisStatus ? String(tData.redisStatus) : null,
          redisMemory: tData.redisMemory ? String(tData.redisMemory) : null,
          hostCpuPercent:
            typeof tData.hostMetrics?.cpu_percent === 'number'
              ? Math.round(tData.hostMetrics.cpu_percent)
              : null,
          hostMemoryPercent:
            typeof tData.hostMetrics?.memory_percent === 'number'
              ? Math.round(tData.hostMetrics.memory_percent)
              : null,
          timestamp: tData.timestamp ? String(tData.timestamp) : null,
        });
      } else {
        setHealthTelemetry([]);
        setClusterSummary({
          healthyCount: 0,
          totalCount: 0,
          dbSizeMb: null,
          threadsConnected: null,
          redisStatus: null,
          redisMemory: null,
          hostCpuPercent: null,
          hostMemoryPercent: null,
          timestamp: null,
        });
      }
    } catch (err: any) {
      console.error('[SuperAdminDashboard Hook Error]:', err);
      setError(err?.message || 'Failed to communicate with platform APIs.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  return {
    stats,
    growthData,
    moduleStats,
    auditLogs,
    healthTelemetry,
    clusterSummary,
    isLoading,
    error,
    refetch: fetchDashboardData,
  };
}
