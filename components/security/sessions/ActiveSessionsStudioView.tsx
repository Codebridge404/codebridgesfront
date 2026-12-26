/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Active Sessions & Refresh Tokens to match unique.md
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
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
  const [page, setPage] = useState(1);
  const [perPage] = useState(25);
  const [totalCount, setTotalCount] = useState(0);
  const [lastPage, setLastPage] = useState(1);

  // Inspector & Action Modals
  const [inspectingSession, setInspectingSession] = useState<UserSessionItem | null>(null);
  const [revokingSession, setRevokingSession] = useState<UserSessionItem | null>(null);
  const [revokeReason, setRevokeReason] = useState('administrative_revocation');
  const [actionLoading, setActionLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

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

  const fetchSessions = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getUserSessionsApi({
        status: statusFilter,
        search: searchQuery,
        page,
        per_page: perPage,
      });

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
      const message = err instanceof Error ? err.message : undefined;
      console.error('Failed to fetch user sessions:', err);
      toast.error(message || translateText('Failed to load user sessions.'));
      setSessions([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery, page, perPage, toast, translateText]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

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

  const groupedDevices = Object.values(
    sessions.reduce<
      Record<
        string,
        {
          key: string;
          deviceName: string;
          deviceUuid?: string | null;
          userDeviceId?: number | null;
          userName: string;
          userEmail: string;
          ips: string[];
          items: UserSessionItem[];
        }
      >
    >((acc, s) => {
      const key = s.device_uuid || (s.user_device_id ? `device-${s.user_device_id}` : `session-${s.id}`);
      if (!acc[key]) {
        acc[key] = {
          key,
          deviceName: s.device_name || s.client_name || translateText('Generic Device'),
          deviceUuid: s.device_uuid,
          userDeviceId: s.user_device_id,
          userName: s.user_name || translateText('Anonymous User'),
          userEmail: s.user_email || `${translateText('User')} #${s.user_id}`,
          ips: [],
          items: [],
        };
      }
      if (s.login_ip && !acc[key].ips.includes(s.login_ip)) acc[key].ips.push(s.login_ip);
      if (s.ip_address && !acc[key].ips.includes(s.ip_address)) acc[key].ips.push(s.ip_address);
      acc[key].items.push(s);
      return acc;
    }, {})
  );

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
          {/* 4 Sleek Compact Animated KPI Cards (~76px tall) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* Metric 1: Active Live Sessions */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.28)] transition-shadow flex items-center justify-between gap-2.5 select-none"
            >
              <div className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full bg-emerald-500/15 dark:bg-emerald-500/20 blur-2xl" />
              <div className="relative min-w-0">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                  {translateText('Active Live Sessions')}
                </p>
                <p className="text-lg font-black text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
                  {statsLoading ? '...' : stats?.active_sessions ?? 0}
                </p>
                <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                  </span>
                  <span>{translateText('Online')}</span>
                </p>
              </div>
              <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-500/25 flex items-center justify-center shrink-0">
                <Activity className="w-4 h-4" />
              </div>
            </motion.div>

            {/* Metric 2: Active Users */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.28)] transition-shadow flex items-center justify-between gap-2.5 select-none"
            >
              <div className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full bg-brand/15 dark:bg-brand/20 blur-2xl" />
              <div className="relative min-w-0">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                  {translateText('Active Users')}
                </p>
                <p className="text-lg font-black text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
                  {statsLoading ? '...' : stats?.active_users_count ?? 0}
                </p>
                <p className="text-[10px] font-semibold text-brand dark:text-blue-400 mt-0.5">
                  {translateText('Authenticated')}
                </p>
              </div>
              <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-brand to-blue-700 text-white shadow-sm shadow-brand/25 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
            </motion.div>

            {/* Metric 3: Revoked Sessions */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.28)] transition-shadow flex items-center justify-between gap-2.5 select-none"
            >
              <div className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full bg-rose-500/15 dark:bg-rose-500/20 blur-2xl" />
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
              <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-rose-700 text-white shadow-sm shadow-rose-500/25 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-4 h-4" />
              </div>
            </motion.div>

            {/* Metric 4: Expired Sessions */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.28)] transition-shadow flex items-center justify-between gap-2.5 select-none"
            >
              <div className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full bg-amber-500/15 dark:bg-amber-500/20 blur-2xl" />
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
              <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm shadow-amber-500/25 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
            </motion.div>
          </div>

          {/* Search & Status Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-white dark:bg-slate-900/85 px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none">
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

            <div className="relative min-w-[240px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                placeholder={translateText('Search by device, IP, user name...')}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand focus:bg-white dark:focus:bg-slate-900 font-medium transition-colors"
              />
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
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                              {group.userName} · {group.userEmail}
                            </p>
                            {group.deviceUuid && (
                              <p className="text-[10px] font-mono text-slate-400 dark:text-slate-500 mt-0.5">
                                {translateText('UUID')}: {group.deviceUuid}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {group.ips.map((ip) => (
                            <span
                              key={ip}
                              className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[10px] font-semibold inline-flex items-center gap-1"
                            >
                              <Globe className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                              {ip}
                            </span>
                          ))}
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
                    ) : sessions.length === 0 ? (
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
                      sessions.map((session) => (
                        <tr
                          key={session.id}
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

                          {/* Device & Client (Unpinned / Scrollable) */}
                          <td className="py-3.5 px-4 min-w-[210px]">
                            <div className="flex items-start gap-2.5">
                              <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0 mt-0.5">
                                {getDeviceIcon(session)}
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 dark:text-white text-xs truncate">
                                  {session.device_name || session.client_name || translateText('Generic Device')}
                                </p>
                                <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium capitalize truncate">
                                  {session.client_type
                                    ? session.client_type.replace('_', ' ')
                                    : translateText('Web Browser')}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* IP & Location */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                                <span>{session.ip_address}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(session.ip_address, `ip-${session.id}`)}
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
                              {session.location ? (
                                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                                  <MapPin className="w-3 h-3 text-brand dark:text-blue-400 shrink-0" />
                                  <span title={session.location}>{session.location}</span>
                                  {session.location_source && (
                                    <span className="px-1 py-0.5 rounded text-[10px] font-black uppercase bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/80 dark:border-slate-700/60 shrink-0">
                                      {session.location_source === 'gps' ? 'GPS' : 'IP'}
                                    </span>
                                  )}
                                  {session.latitude != null && session.longitude != null && (
                                    <a
                                      href={`https://www.google.com/maps?q=${session.latitude},${session.longitude}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-brand dark:text-blue-400 hover:underline inline-flex items-center gap-0.5 text-[10px] font-extrabold shrink-0"
                                      title={translateText('Open exact area on Google Maps')}
                                    >
                                      <ExternalLink className="w-2.5 h-2.5" />
                                    </a>
                                  )}
                                </div>
                              ) : (
                                <p className="text-[10px] text-slate-400 dark:text-slate-500 italic">
                                  {translateText('Location unavailable')}
                                </p>
                              )}
                              {session.login_ip && session.login_ip !== session.ip_address && (
                                <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                                  {translateText('Login IP')}: {session.login_ip}
                                </p>
                              )}
                              <p
                                className="text-[10px] text-slate-400 dark:text-slate-500 max-w-[280px] truncate"
                                title={session.user_agent}
                              >
                                {session.user_agent}
                              </p>
                            </div>
                          </td>

                          {/* Session & Device ID */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="space-y-1 font-mono text-[11px]">
                              <p className="font-bold text-slate-700 dark:text-slate-200">
                                {translateText('Session')} #{session.id}
                              </p>
                              {session.uuid && (
                                <p className="text-[10px] text-slate-500 dark:text-slate-400" title={session.uuid}>
                                  {translateText('UUID')}: {session.uuid.slice(0, 14)}...
                                </p>
                              )}
                              {session.user_device_id && (
                                <p className="text-[10px] text-slate-400 dark:text-slate-500">
                                  {translateText('Device')} #{session.user_device_id}
                                </p>
                              )}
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
                                {session.total_refresh_tokens_issued ?? 1} {translateText('tokens rotated')}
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
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setInspectingSession(session)}
                                className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                                title={translateText('Inspect Session Telemetry')}
                              >
                                <Eye className="w-3.5 h-3.5" />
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
                      ))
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

      {/* 4. Session Forensic Inspector Modal */}
      <Portal>
        <AnimatePresence>
          {inspectingSession && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={(e) => {
                if (e.target === e.currentTarget) setInspectingSession(null);
              }}
              className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-700/70 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
              >
                <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/90">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand to-blue-700 text-white shadow-sm shadow-brand/25 flex items-center justify-center shrink-0">
                      <MonitorSmartphone className="w-4.5 h-4.5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                        {translateText('Session Forensic Inspector')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                        {translateText('UUID')}: {inspectingSession.uuid}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectingSession(null)}
                    className="p-1.5 rounded-xl text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    aria-label={translateText('Close Inspector')}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 space-y-4 overflow-y-auto custom-scrollbar text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-1">
                      <p className="text-[10px] uppercase font-extrabold text-slate-400 dark:text-slate-500">
                        {translateText('Authenticated User')}
                      </p>
                      <p className="font-extrabold text-slate-900 dark:text-white">{inspectingSession.user_name}</p>
                      <p className="text-slate-500 dark:text-slate-400 font-mono break-all">
                        {inspectingSession.user_email}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-1">
                      <p className="text-[10px] uppercase font-extrabold text-slate-400 dark:text-slate-500">
                        {translateText('Client Application')}
                      </p>
                      <p className="font-extrabold text-slate-900 dark:text-white">
                        {inspectingSession.client_name || translateText('Standard Web Console')}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400 font-mono">
                        {translateText('Type')}: {inspectingSession.client_type || 'web'}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-2">
                    <p className="text-[10px] uppercase font-extrabold text-slate-400 dark:text-slate-500">
                      {translateText('Network & Device Identity')}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          {translateText('IP Address')}:
                        </span>{' '}
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                          {inspectingSession.ip_address}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          {translateText('Device UUID')}:
                        </span>{' '}
                        <span className="font-mono text-slate-800 dark:text-slate-100 break-all">
                          {inspectingSession.device_uuid || translateText('N/A')}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs pt-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-brand dark:text-blue-400 shrink-0" />
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          {translateText('Area Location')}:
                        </span>{' '}
                        <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                          {inspectingSession.location || translateText('Unavailable (local/private IP)')}
                        </span>
                      </div>
                      {inspectingSession.latitude != null && inspectingSession.longitude != null && (
                        <a
                          href={`https://www.google.com/maps?q=${inspectingSession.latitude},${inspectingSession.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-brand/10 dark:bg-brand/20 text-brand dark:text-blue-300 hover:bg-brand/15 dark:hover:bg-brand/30 font-extrabold text-[10px] shrink-0 transition-colors"
                        >
                          <span>{translateText('View Map')}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 font-medium">
                        {translateText('Full User Agent')}:
                      </span>
                      <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300 break-all mt-1 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700/70">
                        {inspectingSession.user_agent}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-2">
                    <p className="text-[10px] uppercase font-extrabold text-slate-400 dark:text-slate-500">
                      {translateText('Token Rotation & Lifecycle')}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          {translateText('Session Status')}:
                        </span>{' '}
                        <span className="font-bold text-slate-900 dark:text-white uppercase text-[10px] bg-slate-200 dark:bg-slate-700 px-2 py-0.5 rounded">
                          {translateText(inspectingSession.status)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          {translateText('Tokens Rotated')}:
                        </span>{' '}
                        <span className="font-bold text-slate-900 dark:text-white font-mono">
                          {inspectingSession.total_refresh_tokens_issued ?? 1}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          {translateText('Session Created')}:
                        </span>{' '}
                        <span className="text-slate-700 dark:text-slate-300">{inspectingSession.created_at}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          {translateText('Expires At')}:
                        </span>{' '}
                        <span className="text-slate-700 dark:text-slate-300">
                          {inspectingSession.expires_at || translateText('Session TTL')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {inspectingSession.permissions && inspectingSession.permissions.length > 0 && (
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-2">
                      <p className="text-[10px] uppercase font-extrabold text-slate-400 dark:text-slate-500">
                        {translateText('Scoped Token Permissions')}
                      </p>
                      <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto custom-scrollbar">
                        {inspectingSession.permissions.map((perm) => (
                          <span
                            key={perm}
                            className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/70 font-mono text-[10px] text-slate-700 dark:text-slate-300"
                          >
                            {perm}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end bg-slate-50/70 dark:bg-slate-900/90">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setInspectingSession(null)}
                    className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-xs transition-colors cursor-pointer"
                  >
                    {translateText('Close Inspector')}
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>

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
