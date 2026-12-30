/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Active Sessions & Refresh Tokens to match unique.md
 */

'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MonitorSmartphone,
  Laptop,
  Smartphone,
  Tablet,
  Globe,
  Search,
  RefreshCw,
  X,
  ShieldAlert,
  Clock,
  Users,
  ShieldCheck,
  Power,
  KeyRound,
  AlertTriangle,
  Building2,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Store,
  MapPin,
  ExternalLink,
  Activity,
  History,
} from 'lucide-react';
import {
  getUserSessionsApi,
  getUserSessionStatsApi,
  revokeUserSessionApi,
  revokeAllUserSessionsApi,
  UserSessionItem,
  UserSessionStats,
} from '@/lib/api/sessions';
import { useToast, useConfirm, useTranslation } from '@/components/common';
import { StudioSubSidebar } from '@/components/common/StudioSubSidebar';
import { RefreshTokensPanel } from './RefreshTokensPanel';
import { Portal } from '@/components/ui/Portal';
import { IpAddressHistoryDialog } from './IpAddressHistoryDialog';
import { SessionDetailsDialog } from './SessionDetailsDialog';
import {
  formatLocationSource,
  formatOsLabel,
  formatReadableDeviceName,
  getLatestIp,
  getLoginIp,
  groupSessionsByVerifiedDevice,
  normalizeOsFamily,
} from './sessionHelpers';

export function ActiveSessionsStudioView() {
  const toast = useToast();
  const confirm = useConfirm();
  const { translateText } = useTranslation();

  const [studioTab, setStudioTab] = useState<'sessions' | 'devices' | 'tokens'>('sessions');
  const [sessions, setSessions] = useState<UserSessionItem[]>([]);
  const [stats, setStats] = useState<UserSessionStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState<'active' | 'revoked' | 'expired' | 'all'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [osFilter, setOsFilter] = useState<string>('all');
  const [orgFilter, setOrgFilter] = useState<string>('all');
  const [dateRangeFilter, setDateRangeFilter] = useState<'all' | '24h' | '7d' | '30d'>('all');
  const [page, setPage] = useState(1);
  const [perPage] = useState(25);
  const [totalCount, setTotalCount] = useState(0);
  const [lastPage, setLastPage] = useState(1);

  // Inspector & Action Modals
  const [inspectingSession, setInspectingSession] = useState<UserSessionItem | null>(null);
  const [historyTarget, setHistoryTarget] = useState<{ id: string | number; label: string } | null>(null);
  const [revokingSession, setRevokingSession] = useState<UserSessionItem | null>(null);
  const [revokeReason, setRevokeReason] = useState('administrative_revocation');
  const [actionLoading, setActionLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const requestSeqRef = useRef(0);
  const lastFocusRefreshRef = useRef(0);

  // Debounce search input (250ms) to avoid excessive API requests
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const res = await getUserSessionStatsApi();
      if (res?.data) {
        setStats(res.data);
      }
    } catch (err: unknown) {
      console.error('Failed to load session stats:', err);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const fetchSessions = useCallback(
    async (signal?: AbortSignal) => {
      const seq = ++requestSeqRef.current;
      try {
        setLoading(true);
        const res = await getUserSessionsApi(
          {
            status: statusFilter,
            search: debouncedSearch,
            page,
            per_page: perPage,
          },
          { signal }
        );

        // Ignore stale or aborted responses
        if (signal?.aborted || seq !== requestSeqRef.current) return;

        if (res?.data && Array.isArray(res.data)) {
          setSessions(res.data);
          if (res.meta) {
            setTotalCount(res.meta.total);
            setLastPage(res.meta.last_page);
          }
        } else {
          setSessions([]);
        }
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError' || signal?.aborted || seq !== requestSeqRef.current) {
          return;
        }
        const message = err instanceof Error ? err.message : undefined;
        console.error('Failed to fetch user sessions:', err);
        toast.error(message || translateText('Failed to load user sessions.'));
        setSessions([]);
      } finally {
        if (!signal?.aborted && seq === requestSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [statusFilter, debouncedSearch, page, perPage, toast, translateText]
  );

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    const controller = new AbortController();
    fetchSessions(controller.signal);
    return () => controller.abort();
  }, [fetchSessions]);

  // Background refetch on window focus (throttled to at most once every 15s)
  useEffect(() => {
    const onFocus = () => {
      const now = Date.now();
      if (now - lastFocusRefreshRef.current < 15000) return;
      lastFocusRefreshRef.current = now;
      fetchStats();
      fetchSessions();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [fetchStats, fetchSessions]);

  // Escape-key close for active modals
  useEffect(() => {
    if (!inspectingSession && !revokingSession) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (revokingSession && !actionLoading) {
          setRevokingSession(null);
        } else if (inspectingSession) {
          setInspectingSession(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inspectingSession, revokingSession, actionLoading]);

  const handleCopy = (text: string, id: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
      toast.success(translateText('Copied to clipboard!'));
    }
  };

  const handleSingleRevoke = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revokingSession) return;

    try {
      setActionLoading(true);
      const res = await revokeUserSessionApi(revokingSession.id, revokeReason);
      if (res?.status === 'success' || res?.message) {
        toast.success(
          `${translateText('Session revoked for')} ${revokingSession.user_name || translateText('Anonymous User')}.`
        );
        setRevokingSession(null);
        setRevokeReason('administrative_revocation');
        await Promise.all([fetchSessions(), fetchStats()]);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : undefined;
      toast.error(message || translateText('Failed to revoke session.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleBulkRevokeAll = async () => {
    const confirmed = await confirm({
      title: translateText('Revoke All Active Sessions'),
      description: translateText(
        'Are you sure you want to terminate all active sessions across the platform? Users will be immediately required to log in again on their next request.'
      ),
      variant: 'danger',
      confirmText: translateText('Revoke All Sessions'),
      cancelText: translateText('Cancel'),
    });

    if (!confirmed) return;

    try {
      setActionLoading(true);
      const res = await revokeAllUserSessionsApi({ reason: 'bulk_platform_superadmin_revocation' });
      const count = res?.data?.revoked_count ?? 0;
      toast.success(`${translateText('Successfully terminated')} ${count} ${translateText('active user sessions.')}`);
      await Promise.all([fetchSessions(), fetchStats()]);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : undefined;
      toast.error(message || translateText('Failed to revoke all sessions.'));
    } finally {
      setActionLoading(false);
    }
  };

  const getDeviceIcon = (session: UserSessionItem) => {
    const raw = (session.device_name || session.client_type || session.user_agent || '').toLowerCase();
    if (raw.includes('pos') || raw.includes('terminal') || session.client_type === 'mobile_pos') {
      return <Store className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    }
    if (raw.includes('mobile') || raw.includes('iphone') || raw.includes('android')) {
      return <Smartphone className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
    }
    if (raw.includes('tablet') || raw.includes('ipad')) {
      return <Tablet className="w-4 h-4 text-purple-600 dark:text-purple-400" />;
    }
    if (raw.includes('macintosh') || raw.includes('windows') || raw.includes('linux') || raw.includes('desktop')) {
      return <Laptop className="w-4 h-4 text-slate-700 dark:text-slate-300" />;
    }
    return <Globe className="w-4 h-4 text-slate-500 dark:text-slate-400" />;
  };

  const formatRelativeTime = (iso?: string | null) => {
    if (!iso) return translateText('Unknown');
    try {
      const d = new Date(iso);
      const now = new Date();
      const diffSec = Math.floor((now.getTime() - d.getTime()) / 1000);
      if (diffSec < 60) return translateText('Just now');
      if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ${translateText('ago')}`;
      if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ${translateText('ago')}`;
      return `${Math.floor(diffSec / 86400)}d ${translateText('ago')}`;
    } catch {
      return iso;
    }
  };

  const availableOrgs = useMemo(() => {
    const names = new Set<string>();
    for (const s of sessions) {
      if (s.tenant_name) names.add(s.tenant_name);
    }
    return Array.from(names).sort();
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    const nowMs = Date.now();
    return sessions.filter((s) => {
      if (osFilter !== 'all') {
        const fam = normalizeOsFamily(s.os_family, s.platform, s.user_agent);
        if (fam !== osFilter) return false;
      }
      if (orgFilter !== 'all' && (s.tenant_name || '') !== orgFilter) {
        return false;
      }
      if (dateRangeFilter !== 'all' && s.created_at) {
        const createdMs = new Date(s.created_at).getTime();
        const maxAgeMs =
          dateRangeFilter === '24h'
            ? 86400 * 1000
            : dateRangeFilter === '7d'
              ? 7 * 86400 * 1000
              : 30 * 86400 * 1000;
        if (nowMs - createdMs > maxAgeMs) return false;
      }
      return true;
    });
  }, [sessions, osFilter, orgFilter, dateRangeFilter]);

  const groupedDevices = useMemo(() => groupSessionsByVerifiedDevice(filteredSessions), [filteredSessions]);

  const uniqueActiveDevicesCount = useMemo(
    () => groupedDevices.filter((g) => g.activeCount > 0).length,
    [groupedDevices]
  );

  const suspiciousSessionsCount = useMemo(() => {
    const duplicateActiveExtra = groupedDevices.reduce(
      (sum, g) => sum + (g.hasDuplicateActiveSessions ? g.activeCount : 0),
      0
    );
    const replayRevoked = sessions.filter((s) => s.revocation_reason === 'replay_attack_detected').length;
    return duplicateActiveExtra + replayRevoked;
  }, [groupedDevices, sessions]);

  return (
    <div className="flex flex-col gap-3 w-full font-sans md:h-[calc(100vh-5.5rem)] md:overflow-hidden pb-4 md:pb-0">
      {/* 1. Pinned Top Compact Executive Header */}
      <div className="shrink-0 relative overflow-hidden bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none">
        <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-brand/10 dark:bg-brand/15 blur-3xl" />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand to-blue-700 text-white shadow-md shadow-brand/20 flex items-center justify-center shrink-0">
              <MonitorSmartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  {translateText('Active Sessions')}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-brand-subtle dark:bg-brand/15 text-brand dark:text-blue-400 border border-brand-border/60 dark:border-brand/30 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  <span>{translateText('Multi-Device Governance')}</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 truncate">
                {translateText(
                  'Real-time multi-device session inspection, rotating refresh token families, device fingerprints, and forced remote session revocation.'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                fetchStats();
                fetchSessions();
              }}
              disabled={loading || statsLoading}
              className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-50"
              title={translateText('Refresh Sessions')}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-brand dark:text-blue-400' : ''}`} />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={handleBulkRevokeAll}
              disabled={actionLoading || (stats?.active_sessions ?? 0) === 0}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs transition-colors flex items-center gap-1.5 shadow-sm shadow-rose-600/20 cursor-pointer"
            >
              <Power className="w-3.5 h-3.5" />
              <span>{translateText('Revoke All Other Sessions')}</span>
            </motion.button>
          </div>
        </div>
      </div>

      {/* 2. Pinned Sub-Sidebar + Independently Scrollable Content Viewport */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-3.5 items-stretch md:overflow-hidden">
        <div className="w-full md:w-auto shrink-0 md:overflow-y-auto custom-scrollbar">
          <StudioSubSidebar
            title="Sessions Studio"
            subtitle="Live Sessions & Token Lineage"
            activeId={studioTab}
            onChange={setStudioTab}
            items={[
              {
                id: 'sessions',
                label: 'Active Sessions',
                description: 'Live authenticated user sessions',
                icon: MonitorSmartphone,
                badge: stats?.active_sessions ?? sessions.length,
              },
              {
                id: 'devices',
                label: 'Grouped Devices',
                description: 'Sessions grouped by physical device',
                icon: Laptop,
                badge: groupedDevices.length,
              },
              {
                id: 'tokens',
                label: 'Refresh Tokens Lineage',
                description: 'Token rotation & revocation trail',
                icon: KeyRound,
              },
            ]}
          />
        </div>

        <div className="flex-1 min-w-0 min-h-0 w-full md:overflow-y-auto custom-scrollbar md:pr-1 pb-4 space-y-3">
          {/* 3. Tab Views */}
      {studioTab === 'tokens' ? (
        <RefreshTokensPanel />
      ) : (
        <div className="space-y-3">
          {/* 6 Summary KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5">
            {/* 1. Total Active Sessions */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between gap-2 select-none"
            >
              <div className="relative min-w-0">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                  {translateText('Total Active Sessions')}
                </p>
                <p className="text-lg font-black text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
                  {statsLoading ? '...' : stats?.active_sessions ?? 0}
                </p>
                <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {translateText('Verified Live')}
                </p>
              </div>
              <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm flex items-center justify-center shrink-0">
                <Activity className="w-4 h-4" />
              </div>
            </motion.div>

            {/* 2. Unique Active Devices */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between gap-2 select-none"
            >
              <div className="relative min-w-0">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                  {translateText('Unique Active Devices')}
                </p>
                <p className="text-lg font-black text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
                  {loading ? '...' : uniqueActiveDevicesCount}
                </p>
                <p className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">
                  {translateText('Current Page')}
                </p>
              </div>
              <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm flex items-center justify-center shrink-0">
                <Laptop className="w-4 h-4" />
              </div>
            </motion.div>

            {/* 3. Online Users */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between gap-2 select-none"
            >
              <div className="relative min-w-0">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                  {translateText('Online Users')}
                </p>
                <p className="text-lg font-black text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
                  {statsLoading ? '...' : stats?.active_users_count ?? 0}
                </p>
                <p className="text-[10px] font-semibold text-brand dark:text-blue-400 mt-0.5">
                  {translateText('Authenticated')}
                </p>
              </div>
              <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-brand to-blue-700 text-white shadow-sm flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
            </motion.div>

            {/* 4. Suspicious Sessions */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between gap-2 select-none"
            >
              <div className="relative min-w-0">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                  {translateText('Suspicious Sessions')}
                </p>
                <p className="text-lg font-black text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
                  {loading ? '...' : suspiciousSessionsCount}
                </p>
                <p className="text-[10px] font-semibold text-orange-600 dark:text-orange-400 mt-0.5">
                  {translateText('Duplicates / Replay')}
                </p>
              </div>
              <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-orange-500 to-rose-600 text-white shadow-sm flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </motion.div>

            {/* 5. Expired Sessions */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between gap-2 select-none"
            >
              <div className="relative min-w-0">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                  {translateText('Expired Sessions')}
                </p>
                <p className="text-lg font-black text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
                  {statsLoading ? '...' : stats?.expired_sessions ?? 0}
                </p>
                <p className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
                  {translateText('Past TTL')}
                </p>
              </div>
              <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
            </motion.div>

            {/* 6. Revoked Sessions */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between gap-2 select-none"
            >
              <div className="relative min-w-0">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                  {translateText('Revoked Sessions')}
                </p>
                <p className="text-lg font-black text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
                  {statsLoading ? '...' : stats?.revoked_sessions ?? 0}
                </p>
                <p className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 mt-0.5">
                  {translateText('Terminated')}
                </p>
              </div>
              <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-rose-700 text-white shadow-sm flex items-center justify-center shrink-0">
                <ShieldAlert className="w-4 h-4" />
              </div>
            </motion.div>
          </div>

          {/* Search & Multi-Facet Filter Bar */}
          <div className="flex flex-col gap-2.5 bg-white dark:bg-slate-900/85 px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['active', 'revoked', 'expired', 'all'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setStatusFilter(tab);
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                      statusFilter === tab
                        ? 'bg-brand text-white shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/60'
                    }`}
                  >
                    {tab === 'all'
                      ? translateText('All Sessions')
                      : `${translateText(tab)} ${translateText('Sessions')}`}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={translateText('Filter by OS')}
                  value={osFilter}
                  onChange={(e) => setOsFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 font-semibold"
                >
                  <option value="all">{translateText('All OS')}</option>
                  <option value="macos">macOS</option>
                  <option value="windows">Windows</option>
                  <option value="linux">Linux</option>
                  <option value="ios">iOS</option>
                  <option value="android">Android</option>
                </select>

                {availableOrgs.length > 0 && (
                  <select
                    aria-label={translateText('Filter by Organization')}
                    value={orgFilter}
                    onChange={(e) => setOrgFilter(e.target.value)}
                    className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 font-semibold"
                  >
                    <option value="all">{translateText('All Organizations')}</option>
                    {availableOrgs.map((org) => (
                      <option key={org} value={org}>
                        {org}
                      </option>
                    ))}
                  </select>
                )}

                <select
                  aria-label={translateText('Filter by Date Range')}
                  value={dateRangeFilter}
                  onChange={(e) => setDateRangeFilter(e.target.value as 'all' | '24h' | '7d' | '30d')}
                  className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 font-semibold"
                >
                  <option value="all">{translateText('All Time')}</option>
                  <option value="24h">{translateText('Last 24 Hours')}</option>
                  <option value="7d">{translateText('Last 7 Days')}</option>
                  <option value="30d">{translateText('Last 30 Days')}</option>
                </select>

                <div className="relative min-w-[220px] flex-1 sm:flex-none">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                  <input
                    type="text"
                    placeholder={translateText('Search user, email, IP, UUID...')}
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(1);
                    }}
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand focus:bg-white dark:focus:bg-slate-900 font-medium transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Grouped Devices View */}
          {studioTab === 'devices' ? (
            <div className="space-y-3">
              {loading ? (
                <div className="p-10 rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto text-brand dark:text-blue-400 mb-2" />
                  <p>{translateText('Loading grouped devices...')}</p>
                </div>
              ) : groupedDevices.length === 0 ? (
                <div className="p-10 rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
                  <Laptop className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                  <p>{translateText('No device sessions match the current filter.')}</p>
                </div>
              ) : (
                groupedDevices.map((group) => {
                  const activeCount = group.items.filter((i) => i.status === 'active').length;
                  return (
                    <motion.div
                      key={group.key}
                      whileHover={{ y: -2 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                      className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.28)] transition-shadow space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
                            <Laptop className="w-4 h-4 text-slate-700 dark:text-slate-300" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-xs font-black text-slate-900 dark:text-white">{group.deviceName}</p>
                              {group.userDeviceId && (
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[10px] font-bold">
                                  {translateText('Device')} #{group.userDeviceId}
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-[10px] font-black">
                                {activeCount} {translateText('active')} / {group.items.length} {translateText('total')}
                              </span>
                              {group.hasDuplicateActiveSessions && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 text-[10px] font-black">
                                  <AlertTriangle className="w-3 h-3" />
                                  {translateText('Duplicate Active Sessions')}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                              {group.userName} · {group.userEmail} · {[group.osLabel, group.browser, group.clientName].filter(Boolean).join(' • ')}
                            </p>
                            {group.deviceUuid && (
                              <p className="text-[10px] font-mono text-slate-400 dark:text-slate-500 mt-0.5">
                                {translateText('UUID')}: {group.deviceUuid}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono text-[10px] font-bold inline-flex items-center gap-1">
                            <Globe className="w-3 h-3 text-slate-400" />
                            {translateText('Latest IP')}: {group.latestIp}
                          </span>
                          {group.loginIp && group.loginIp !== '—' && group.loginIp !== group.latestIp && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 font-mono text-[10px]">
                              {translateText('Login IP')}: {group.loginIp}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                        {group.items.map((item) => (
                          <div
                            key={item.id}
                            className="px-3 py-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between gap-2 text-[11px]"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                                {translateText('Session')} #{item.id} · {translateText(item.status).toUpperCase()}
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate font-mono">
                                {translateText('IP')}: {item.ip_address}
                                {item.login_ip && item.login_ip !== item.ip_address
                                  ? ` (${translateText('Login')}: ${item.login_ip})`
                                  : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setInspectingSession(item)}
                                className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-brand dark:hover:text-blue-400 transition-colors cursor-pointer"
                                title={translateText('Inspect Session')}
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {item.status === 'active' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRevokingSession(item);
                                    setRevokeReason('administrative_revocation');
                                  }}
                                  className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
                                  title={translateText('Revoke Session')}
                                >
                                  <Power className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          ) : (
            /* Active Sessions Table */
            <div className="w-full bg-white dark:bg-slate-900/85 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none overflow-hidden">
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full min-w-[1440px] text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200/80 dark:border-slate-700/60 bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 font-black uppercase tracking-wider text-[11px]">
                      <th className="sticky left-0 z-30 bg-slate-50 dark:bg-slate-900 w-[230px] min-w-[230px] max-w-[230px] py-3.5 px-4 whitespace-nowrap border-r border-slate-200/80 dark:border-slate-700/60 shadow-[4px_0_10px_-3px_rgba(0,0,0,0.08)] dark:shadow-[4px_0_12px_-3px_rgba(0,0,0,0.45)]">
                        {translateText('User & Organization')}
                      </th>
                      <th className="py-3.5 px-4 min-w-[210px] whitespace-nowrap">
                        {translateText('Device & Application')}
                      </th>
                      <th className="py-3.5 px-4 min-w-[270px] whitespace-nowrap">
                        {translateText('IP Address & Location')}
                      </th>
                      <th className="py-3.5 px-4 min-w-[210px] whitespace-nowrap">
                        {translateText('Session & Device ID')}
                      </th>
                      <th className="py-3.5 px-4 min-w-[210px] whitespace-nowrap">
                        {translateText('Activity & Tokens')}
                      </th>
                      <th className="py-3.5 px-4 min-w-[150px] whitespace-nowrap">
                        {translateText('Session Status')}
                      </th>
                      <th className="py-3.5 px-4 min-w-[140px] text-right whitespace-nowrap">
                        {translateText('Actions')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {loading ? (
                      <tr>
                        <td colSpan={7} className="py-16 text-center text-slate-400 dark:text-slate-500">
                          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-brand dark:text-blue-400 mb-2" />
                          <p className="font-bold text-xs">
                            {translateText('Querying multi-device session records...')}
                          </p>
                        </td>
                      </tr>
                    ) : filteredSessions.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-16 text-center text-slate-400 dark:text-slate-500">
                          <MonitorSmartphone className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                          <p className="font-bold text-sm text-slate-700 dark:text-slate-200">
                            {translateText('No sessions match your filter')}
                          </p>
                          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                            {translateText('Try adjusting status filter or search parameters.')}
                          </p>
                        </td>
                      </tr>
                    ) : (
                      filteredSessions.map((session) => {
                        const latestIp = getLatestIp(session);
                        const loginIp = getLoginIp(session);
                        const readableDevice = formatReadableDeviceName(session);
                        const osLabel = formatOsLabel(session.os_family, session.platform, session.user_agent);
                        const locSource = formatLocationSource(session.location_source);
                        const rotationCount =
                          typeof session.token_rotation_count === 'number'
                            ? session.token_rotation_count
                            : Math.max(0, (session.total_refresh_tokens_issued ?? 1) - 1);

                        return (
                        <tr
                          key={session.uuid || session.id}
                          className="group hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          {/* PINNED: User & Org */}
                          <td className="sticky left-0 z-20 bg-white dark:bg-slate-900 group-hover:bg-slate-50 dark:group-hover:bg-slate-800/95 w-[230px] min-w-[230px] max-w-[230px] py-3.5 px-4 border-r border-slate-200/80 dark:border-slate-700/60 shadow-[4px_0_10px_-3px_rgba(0,0,0,0.08)] dark:shadow-[4px_0_12px_-3px_rgba(0,0,0,0.45)] transition-colors">
                            <div className="space-y-0.5">
                              <p className="font-extrabold text-slate-900 dark:text-white text-xs truncate">
                                {session.user_name || translateText('Anonymous User')}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                                {session.user_email || `${translateText('User')} #${session.user_id}`}
                              </p>
                              {session.tenant_name && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-slate-600 dark:text-slate-300 font-semibold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md mt-1 max-w-full">
                                  <Building2 className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" />
                                  <span className="truncate">{session.tenant_name}</span>
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Device & Application (Readable name, OS, browser, app — never raw UA) */}
                          <td className="py-3.5 px-4 min-w-[210px]">
                            <div className="flex items-start gap-2.5">
                              <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0 mt-0.5">
                                {getDeviceIcon(session)}
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 dark:text-white text-xs truncate">
                                  {readableDevice}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                                  {[osLabel, session.browser].filter(Boolean).join(' • ')}
                                </p>
                                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium truncate">
                                  {session.client_name ||
                                    (session.client_type
                                      ? session.client_type.replace('_', ' ')
                                      : translateText('Web Application'))}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* IP & Location (Latest IP primary, Login IP secondary, Last IP Change, Location Source) */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                                <span className="text-[10px] font-sans font-bold text-slate-500 dark:text-slate-400">
                                  {translateText('Latest IP')}:
                                </span>
                                <span>{latestIp}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(latestIp, `ip-${session.id}`)}
                                  className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer transition-colors"
                                  title={translateText('Copy IP')}
                                >
                                  {copiedId === `ip-${session.id}` ? (
                                    <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </div>
                              {loginIp && loginIp !== '—' && loginIp !== latestIp && (
                                <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                                  {translateText('Login IP')}: {loginIp}
                                </p>
                              )}
                              {session.last_ip_changed_at && (
                                <p className="text-[10px] text-slate-400 dark:text-slate-500">
                                  {translateText('Last IP Change')}: {formatRelativeTime(session.last_ip_changed_at)}
                                </p>
                              )}
                              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                                <MapPin className="w-3 h-3 text-brand dark:text-blue-400 shrink-0" />
                                <span title={session.location || translateText('Location unavailable')}>
                                  {session.location || translateText('Unknown')}
                                </span>
                                <span
                                  title={translateText(locSource.description)}
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase border shrink-0 ${
                                    locSource.type === 'gps'
                                      ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200'
                                      : locSource.type === 'ip'
                                        ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-200'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200/80 dark:border-slate-700/60'
                                  }`}
                                >
                                  {locSource.label}
                                </span>
                                {session.latitude != null && session.longitude != null && (
                                  <a
                                    href={`https://www.google.com/maps?q=${session.latitude},${session.longitude}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-brand dark:text-blue-400 hover:underline inline-flex items-center gap-0.5 text-[10px] font-extrabold shrink-0"
                                    title={translateText('Open area on Google Maps')}
                                  >
                                    <ExternalLink className="w-2.5 h-2.5" />
                                  </a>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Session & Device ID */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="space-y-1 font-mono text-[11px]">
                              <p className="font-bold text-slate-700 dark:text-slate-200" title={session.session_uuid || session.uuid}>
                                {translateText('Session')}: {(session.session_uuid || session.uuid || String(session.id)).slice(0, 12)}...
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400" title={session.device_uuid || ''}>
                                {translateText('Device')}: {session.device_uuid ? `${session.device_uuid.slice(0, 12)}...` : session.user_device_id ? `#${session.user_device_id}` : '—'}
                              </p>
                            </div>
                          </td>

                          {/* Activity & Tokens */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="space-y-0.5">
                              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                {translateText('Last seen')}:{' '}
                                <span className="font-extrabold text-slate-900 dark:text-white">
                                  {formatRelativeTime(session.last_seen_at)}
                                </span>
                              </p>
                              <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                                {translateText('Created')}: {formatRelativeTime(session.created_at)}
                              </p>
                              {session.expires_at && (
                                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                                  {translateText('Expires')}: {new Date(session.expires_at).toLocaleDateString()}
                                </p>
                              )}
                              <span className="inline-block text-[10px] font-mono text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                                {rotationCount} {translateText('rotations')}
                              </span>
                            </div>
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {session.status === 'active' ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                <span>{translateText('Active')}</span>
                              </span>
                            ) : session.status === 'revoked' ? (
                              <div className="space-y-0.5">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30">
                                  <span>{translateText('Revoked')}</span>
                                </span>
                                {session.revocation_reason && (
                                  <p
                                    className="text-[10px] text-slate-400 dark:text-slate-500"
                                    title={session.revocation_reason}
                                  >
                                    {session.revocation_reason}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700/60">
                                <span>{translateText('Expired')}</span>
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setInspectingSession(session)}
                                className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                                title={translateText('Session Details')}
                                aria-label={translateText('Session Details')}
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setHistoryTarget({
                                    id: session.session_uuid || session.uuid || session.id,
                                    label: `${readableDevice} · ${session.user_email || session.user_name || ''}`,
                                  })
                                }
                                className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-slate-800/80 hover:bg-blue-50 dark:hover:bg-blue-500/15 text-blue-600 dark:text-blue-400 transition-colors cursor-pointer"
                                title={translateText('IP History')}
                                aria-label={translateText('IP History')}
                              >
                                <History className="w-3.5 h-3.5" />
                              </button>

                              {session.status === 'active' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRevokingSession(session);
                                    setRevokeReason('administrative_revocation');
                                  }}
                                  className="px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 font-bold text-xs border border-rose-200 dark:border-rose-500/30 transition-colors flex items-center gap-1 cursor-pointer"
                                  title={translateText('Terminate Session')}
                                >
                                  <Power className="w-3 h-3" />
                                  <span>{translateText('Revoke')}</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls */}
              {totalCount > perPage && (
                <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {translateText('Showing')} {sessions.length} {translateText('of')} {totalCount}{' '}
                    {translateText('session records')}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.max(p - 1, 1))}
                      disabled={page <= 1}
                      className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
                      aria-label={translateText('Previous Page')}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                      {translateText('Page')} {page} {translateText('of')} {lastPage}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.min(p + 1, lastPage))}
                      disabled={page >= lastPage}
                      className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
                      aria-label={translateText('Next Page')}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
        </div>
      </div>

      {/* 4. Reusable Session Details & IP History Dialogs */}
      <SessionDetailsDialog
        session={inspectingSession}
        onClose={() => setInspectingSession(null)}
        onOpenIpHistory={(sess) => {
          setInspectingSession(null);
          setHistoryTarget({
            id: sess.session_uuid || sess.uuid || sess.id,
            label: `${formatReadableDeviceName(sess)} · ${sess.user_email || sess.user_name || ""}`,
          });
        }}
      />

      <IpAddressHistoryDialog
        open={Boolean(historyTarget)}
        sessionId={historyTarget?.id ?? null}
        sessionLabel={historyTarget?.label}
        onClose={() => setHistoryTarget(null)}
      />

      {/* 5. Revoke Single Session Confirmation Modal */}
      <Portal>
        <AnimatePresence>
          {revokingSession && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={(e) => {
                if (e.target === e.currentTarget && !actionLoading) setRevokingSession(null);
              }}
              className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-700/70 shadow-2xl overflow-hidden p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-rose-700 text-white shadow-sm shadow-rose-500/25 flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                        {translateText('Terminate Session')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {translateText('Forced remote logout for device')}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => setRevokingSession(null)}
                    className="p-1.5 rounded-xl text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40"
                    aria-label={translateText('Cancel')}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {translateText('Are you sure you want to terminate the active session on')}{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {revokingSession.device_name || revokingSession.client_name || translateText('this device')}
                  </strong>{' '}
                  ({revokingSession.ip_address}) {translateText('for user')}{' '}
                  <strong className="text-slate-900 dark:text-white">{revokingSession.user_name}</strong>?
                </p>

                <form onSubmit={handleSingleRevoke} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-slate-500 dark:text-slate-400 mb-1.5">
                      {translateText('Revocation Reason / Note')}
                    </label>
                    <input
                      type="text"
                      value={revokeReason}
                      onChange={(e) => setRevokeReason(e.target.value)}
                      placeholder={translateText('e.g. Lost device, suspicious IP, security policy')}
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 transition-colors"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setRevokingSession(null)}
                      disabled={actionLoading}
                      className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {translateText('Cancel')}
                    </button>
                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.98 }}
                      disabled={actionLoading}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-rose-600/20 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {actionLoading ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Power className="w-3.5 h-3.5" />
                      )}
                      <span>{translateText('Confirm Revocation')}</span>
                    </motion.button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>
    </div>
  );
}
