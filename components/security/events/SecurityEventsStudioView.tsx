/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Security Events & Threat Defense to match unique.md
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  AlertTriangle,
  Search,
  RefreshCw,
  X,
  Eye,
  Copy,
  Check,
  Sliders,
  Radio,
  Clock,
  Terminal,
  ChevronLeft,
  ChevronRight,
  Building2,
  Save,
} from 'lucide-react';
import {
  getSecurityEventsApi,
  getSecurityEventStatsApi,
  getBannedIpsApi,
  banIpApi,
  unbanIpApi,
  getThreatDefenseSettingsApi,
  updateThreatDefenseSettingsApi,
  SecurityEventItem,
  SecurityEventStats,
  BannedIpItem,
  ThreatDefenseSettings,
} from '@/lib/api/securityEvents';
import { useToast, useConfirm, useTranslation } from '@/components/common';
import { Portal } from '@/components/ui/Portal';

function getErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'message' in err && typeof (err as { message: unknown }).message === 'string') {
    return (err as { message: string }).message;
  }
  return fallback;
}

export function SecurityEventsStudioView() {
  const toast = useToast();
  const confirm = useConfirm();
  const { translateText } = useTranslation();

  // Active Main Tab
  const [activeTab, setActiveTab] = useState<'incidents' | 'banned' | 'settings'>('incidents');

  // Incidents Data & Filters
  const [events, setEvents] = useState<SecurityEventItem[]>([]);
  const [stats, setStats] = useState<SecurityEventStats | null>(null);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);

  const [severityFilter, setSeverityFilter] = useState<'low' | 'medium' | 'high' | 'critical' | 'all'>('all');
  const [outcomeFilter, setOutcomeFilter] = useState<'blocked' | 'allowed' | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [perPage] = useState(25);
  const [totalEvents, setTotalEvents] = useState(0);
  const [lastPage, setLastPage] = useState(1);

  // Banned IPs Data
  const [bannedIps, setBannedIps] = useState<BannedIpItem[]>([]);
  const [loadingBanned, setLoadingBanned] = useState(false);

  // Settings Data
  const [settings, setSettings] = useState<ThreatDefenseSettings>({
    enabled: true,
    max_offenses: 5,
    offense_decay_minutes: 60,
    ban_duration_minutes: 1440,
  });
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // Modals & Inspecting
  const [inspectingEvent, setInspectingEvent] = useState<SecurityEventItem | null>(null);
  const [showBanModal, setShowBanModal] = useState(false);
  const [banFormIp, setBanFormIp] = useState('');
  const [banFormDuration, setBanFormDuration] = useState(1440);
  const [banFormReason, setBanFormReason] = useState('Manual ban by platform security administrator');
  const [actionLoading, setActionLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setLoadingStats(true);
      const res = await getSecurityEventStatsApi();
      if (res?.data) {
        setStats(res.data);
      }
    } catch (err: unknown) {
      console.error('Failed to load security event stats:', err);
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const fetchEvents = useCallback(async () => {
    try {
      setLoadingEvents(true);
      const res = await getSecurityEventsApi({
        severity: severityFilter,
        outcome: outcomeFilter,
        search: searchQuery,
        page,
        per_page: perPage,
      });

      if (res?.data && Array.isArray(res.data)) {
        setEvents(res.data);
        if (res.meta) {
          setTotalEvents(res.meta.total);
          setLastPage(res.meta.last_page);
        }
      } else {
        setEvents([]);
      }
    } catch (err: unknown) {
      console.error('Failed to fetch security events:', err);
      toast.error(getErrorMessage(err, translateText('Failed to load security events.')));
      setEvents([]);
    } finally {
      setLoadingEvents(false);
    }
  }, [severityFilter, outcomeFilter, searchQuery, page, perPage, toast, translateText]);

  const fetchBannedIps = useCallback(async () => {
    try {
      setLoadingBanned(true);
      const res = await getBannedIpsApi();
      if (res?.data && Array.isArray(res.data)) {
        setBannedIps(res.data);
      } else {
        setBannedIps([]);
      }
    } catch (err: unknown) {
      console.error('Failed to load banned IPs:', err);
      setBannedIps([]);
    } finally {
      setLoadingBanned(false);
    }
  }, []);

  const fetchSettings = useCallback(async () => {
    try {
      setLoadingSettings(true);
      const res = await getThreatDefenseSettingsApi();
      if (res?.data) {
        setSettings(res.data);
      }
    } catch (err: unknown) {
      console.error('Failed to load threat settings:', err);
    } finally {
      setLoadingSettings(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    fetchBannedIps();
  }, [fetchStats, fetchBannedIps]);

  useEffect(() => {
    if (activeTab === 'incidents') {
      fetchEvents();
    } else if (activeTab === 'banned') {
      fetchBannedIps();
    } else if (activeTab === 'settings') {
      fetchSettings();
    }
  }, [activeTab, fetchEvents, fetchBannedIps, fetchSettings]);

  // Escape-key close for both modals
  useEffect(() => {
    if (!inspectingEvent && !showBanModal) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showBanModal && !actionLoading) {
          setShowBanModal(false);
        } else if (inspectingEvent) {
          setInspectingEvent(null);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inspectingEvent, showBanModal, actionLoading]);

  const handleCopy = (text: string, key: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
      toast.success(translateText('Copied to clipboard!'));
    }
  };

  const handleOpenBanModal = (prefillIp = '') => {
    setBanFormIp(prefillIp);
    setBanFormDuration(1440);
    setBanFormReason(translateText('Manual ban by platform security administrator'));
    setShowBanModal(true);
  };

  const handleSaveBanIp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!banFormIp.trim()) {
      toast.error(translateText('Valid IP address is required.'));
      return;
    }

    try {
      setActionLoading(true);
      const res = await banIpApi({
        ip: banFormIp.trim(),
        duration_minutes: Number(banFormDuration),
        reason: banFormReason.trim(),
      });

      if (res?.message) {
        toast.success(res.message);
        setShowBanModal(false);
        await Promise.all([fetchBannedIps(), fetchStats(), fetchEvents()]);
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, translateText('Failed to ban IP address.')));
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnbanIp = async (ip: string) => {
    const confirmed = await confirm({
      title: translateText('Unban IP Address'),
      description: `${translateText('Are you sure you want to lift the ban on')} ${ip}? ${translateText('The address will regain immediate access to public platform endpoints.')}`,
      variant: 'info',
      confirmText: translateText('Unban IP'),
      cancelText: translateText('Cancel'),
    });

    if (!confirmed) return;

    try {
      setActionLoading(true);
      const res = await unbanIpApi(ip);
      toast.success(res?.message || `${translateText('IP unbanned successfully:')} ${ip}`);
      await Promise.all([fetchBannedIps(), fetchStats()]);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, translateText('Failed to unban IP.')));
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingSettings(true);
      const res = await updateThreatDefenseSettingsApi(settings);
      if (res?.data) {
        setSettings(res.data);
        toast.success(res.message || translateText('Threat defense rules updated successfully.'));
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, translateText('Failed to update threat defense settings.')));
    } finally {
      setSavingSettings(false);
    }
  };

  const formatRelativeTime = (iso?: string | null) => {
    if (!iso) return translateText('Unknown');
    try {
      const d = new Date(iso);
      const now = new Date();
      const diffSec = Math.floor((now.getTime() - d.getTime()) / 1000);
      if (diffSec < 60) return translateText('Just now');
      if (diffSec < 3600) return `${Math.floor(diffSec / 60)}${translateText('m ago')}`;
      if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}${translateText('h ago')}`;
      return `${Math.floor(diffSec / 86400)}${translateText('d ago')}`;
    } catch {
      return iso;
    }
  };

  const isRefreshing = loadingEvents || loadingBanned || loadingSettings || loadingStats;

  return (
    <div className="flex flex-col gap-3 w-full font-sans md:h-[calc(100vh-5.5rem)] md:overflow-hidden pb-4 md:pb-0">
      {/* 1. Pinned Top Section: Compact Executive Header + KPI Strip + Studio Tabs */}
      <div className="shrink-0 space-y-2.5">
        {/* Compact Executive Header */}
        <div className="relative overflow-hidden bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl px-5 py-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Subtle radial corner glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-rose-500/10 dark:bg-rose-500/15 blur-2xl"
          />

          <div className="relative flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-sm shadow-rose-500/25 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
                  {translateText('Security Alerts')}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-500/30 inline-flex items-center gap-1.5">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                  </span>
                  <span>{translateText('Perimeter WAF & Forensics')}</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 truncate">
                {translateText(
                  'Real-time forensic audit trail of intrusion attempts, brute-force probes, automated WAF blocks, and IP threat defense.'
                )}
              </p>
            </div>
          </div>

          {/* Action Controls */}
          <div className="relative flex flex-wrap items-center gap-2 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                fetchStats();
                if (activeTab === 'incidents') fetchEvents();
                if (activeTab === 'banned') fetchBannedIps();
                if (activeTab === 'settings') fetchSettings();
              }}
              disabled={isRefreshing}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              title={translateText('Refresh Security Telemetry')}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-brand' : ''}`} />
              <span className="hidden sm:inline">{translateText('Refresh')}</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => handleOpenBanModal()}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-colors flex items-center gap-1.5 shadow-sm shadow-rose-600/20 cursor-pointer"
            >
              <ShieldX className="w-3.5 h-3.5" />
              <span>{translateText('Manual IP Ban')}</span>
            </motion.button>
          </div>
        </div>

        {/* 2. Compact 4-Column KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* Metric 1: Total Incidents */}
          <motion.div
            whileHover={{ y: -3 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="group relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none hover:shadow-[0_10px_24px_rgba(15,23,42,0.07)] dark:hover:shadow-[0_10px_24px_rgba(0,0,0,0.35)] transition-shadow flex items-center justify-between gap-2.5 select-none"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-4 -top-4 w-20 h-20 rounded-full bg-blue-500/10 dark:bg-blue-500/15 blur-xl opacity-70 group-hover:opacity-100 transition-opacity"
            />
            <div className="relative min-w-0">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                {translateText('Total Forensic Events')}
              </p>
              <p className="text-lg font-black tabular-nums text-slate-900 dark:text-slate-50 leading-snug">
                {loadingStats ? '...' : (stats?.total_events ?? 0).toLocaleString()}
              </p>
              <p className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 truncate">
                {translateText('Logged Telemetry')}
              </p>
            </div>
            <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-500/25 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:rotate-3">
              <Terminal className="w-4 h-4" />
            </div>
          </motion.div>

          {/* Metric 2: Recent 24h Alerts */}
          <motion.div
            whileHover={{ y: -3 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="group relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none hover:shadow-[0_10px_24px_rgba(15,23,42,0.07)] dark:hover:shadow-[0_10px_24px_rgba(0,0,0,0.35)] transition-shadow flex items-center justify-between gap-2.5 select-none"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-4 -top-4 w-20 h-20 rounded-full bg-rose-500/10 dark:bg-rose-500/15 blur-xl opacity-70 group-hover:opacity-100 transition-opacity"
            />
            <div className="relative min-w-0">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                {translateText('24h Threat Velocity')}
              </p>
              <p className="text-lg font-black tabular-nums text-slate-900 dark:text-slate-50 leading-snug">
                {loadingStats ? '...' : (stats?.recent_24h_count ?? 0).toLocaleString()}
              </p>
              <p className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 truncate">
                {translateText('Last 24 Hours')}
              </p>
            </div>
            <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-sm shadow-rose-500/25 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:rotate-3">
              <Radio className="w-4 h-4" />
            </div>
          </motion.div>

          {/* Metric 3: Blocked Probes */}
          <motion.div
            whileHover={{ y: -3 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="group relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none hover:shadow-[0_10px_24px_rgba(15,23,42,0.07)] dark:hover:shadow-[0_10px_24px_rgba(0,0,0,0.35)] transition-shadow flex items-center justify-between gap-2.5 select-none"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-4 -top-4 w-20 h-20 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 blur-xl opacity-70 group-hover:opacity-100 transition-opacity"
            />
            <div className="relative min-w-0">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                {translateText('Blocked Probes')}
              </p>
              <p className="text-lg font-black tabular-nums text-slate-900 dark:text-slate-50 leading-snug">
                {loadingStats ? '...' : (stats?.by_outcome?.blocked ?? 0).toLocaleString()}
              </p>
              <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                {translateText('WAF Mitigated')}
              </p>
            </div>
            <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-sm shadow-emerald-500/25 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:rotate-3">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </motion.div>

          {/* Metric 4: Active Banned IPs */}
          <motion.div
            whileHover={{ y: -3 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="group relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none hover:shadow-[0_10px_24px_rgba(15,23,42,0.07)] dark:hover:shadow-[0_10px_24px_rgba(0,0,0,0.35)] transition-shadow flex items-center justify-between gap-2.5 select-none"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-4 -top-4 w-20 h-20 rounded-full bg-amber-500/10 dark:bg-amber-500/15 blur-xl opacity-70 group-hover:opacity-100 transition-opacity"
            />
            <div className="relative min-w-0">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                {translateText('Active Banned IPs')}
              </p>
              <p className="text-lg font-black tabular-nums text-slate-900 dark:text-slate-50 leading-snug">
                {bannedIps.length.toLocaleString()}
              </p>
              <p className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 truncate">
                {translateText('Quarantine Active')}
              </p>
            </div>
            <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-rose-600 text-white shadow-sm shadow-rose-500/25 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:rotate-3">
              <ShieldX className="w-4 h-4" />
            </div>
          </motion.div>
        </div>

        {/* 3. Navigation Studio Tabs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-white dark:bg-[#111827] px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('incidents')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'incidents'
                  ? 'bg-brand text-white shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/70'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>{translateText('Incidents & Forensics')}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('banned')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'banned'
                  ? 'bg-brand text-white shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/70'
              }`}
            >
              <ShieldX className="w-3.5 h-3.5" />
              <span>{translateText('Banned Attacker IPs')}</span>
              {bannedIps.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500 text-white">
                  {bannedIps.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-brand text-white shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/70'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{translateText('Automated Defense Rules')}</span>
            </button>
          </div>

          {activeTab === 'incidents' && (
            <div className="relative min-w-[240px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                placeholder={translateText('Search by IP, route, rule code...')}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-8 pr-8 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/70 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand focus:bg-white dark:focus:bg-slate-900 font-medium transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPage(1);
                  }}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  title={translateText('Clear search')}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 4. Scrollable Content Viewport */}
      <div className="flex-1 min-h-0 md:overflow-y-auto custom-scrollbar md:pr-1 pb-4 space-y-3.5">
        {/* Tab 1: Incidents & Forensics */}
        {activeTab === 'incidents' && (
          <div className="space-y-3.5">
            {/* Sub-Filters: Severity & Outcome */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-extrabold uppercase text-[10px] tracking-wider text-slate-400 dark:text-slate-500 mr-1">
                  {translateText('Severity')}:
                </span>
                {(['all', 'critical', 'high', 'medium', 'low'] as const).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => {
                      setSeverityFilter(sev);
                      setPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer ${
                      severityFilter === sev
                        ? sev === 'critical'
                          ? 'bg-rose-600 text-white shadow-xs'
                          : sev === 'high'
                            ? 'bg-orange-500 text-white shadow-xs'
                            : sev === 'medium'
                              ? 'bg-amber-500 text-white shadow-xs'
                              : 'bg-brand text-white shadow-xs'
                        : 'bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    {translateText(sev.charAt(0).toUpperCase() + sev.slice(1))}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-extrabold uppercase text-[10px] tracking-wider text-slate-400 dark:text-slate-500 mr-1">
                  {translateText('Outcome')}:
                </span>
                {(['all', 'blocked', 'allowed'] as const).map((out) => (
                  <button
                    key={out}
                    type="button"
                    onClick={() => {
                      setOutcomeFilter(out);
                      setPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer ${
                      outcomeFilter === out
                        ? out === 'blocked'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-brand text-white shadow-xs'
                        : 'bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    {translateText(out.charAt(0).toUpperCase() + out.slice(1))}
                  </button>
                ))}
              </div>
            </div>

            {/* Incidents Forensic Table */}
            <div className="w-full bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none overflow-hidden">
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full min-w-[1540px] text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 font-black uppercase tracking-wider text-[10px]">
                      <th className="sticky left-0 z-30 bg-slate-50 dark:bg-slate-900 w-[250px] min-w-[250px] max-w-[250px] py-3.5 px-4 whitespace-nowrap border-r border-slate-200/80 dark:border-slate-800 shadow-[4px_0_10px_-3px_rgba(0,0,0,0.06)] dark:shadow-[4px_0_10px_-3px_rgba(0,0,0,0.4)]">
                        {translateText('Severity & Event Type')}
                      </th>
                      <th className="py-3.5 px-4 min-w-[240px] whitespace-nowrap">
                        {translateText('Target Route & Rule Code')}
                      </th>
                      <th className="py-3.5 px-4 min-w-[230px] whitespace-nowrap">
                        {translateText('Attacker IP & Network')}
                      </th>
                      <th className="py-3.5 px-4 min-w-[200px] whitespace-nowrap">
                        {translateText('Actor & Organization')}
                      </th>
                      <th className="py-3.5 px-4 min-w-[180px] whitespace-nowrap">
                        {translateText('Service & Trace')}
                      </th>
                      <th className="py-3.5 px-4 min-w-[150px] whitespace-nowrap">
                        {translateText('Defense Outcome')}
                      </th>
                      <th className="py-3.5 px-4 min-w-[165px] whitespace-nowrap">
                        {translateText('Occurred At')}
                      </th>
                      <th className="sticky right-0 z-30 bg-slate-50 dark:bg-slate-900 w-[135px] min-w-[135px] py-3.5 px-4 text-right whitespace-nowrap border-l border-slate-200/80 dark:border-slate-800 shadow-[-4px_0_10px_-3px_rgba(0,0,0,0.06)] dark:shadow-[-4px_0_10px_-3px_rgba(0,0,0,0.4)]">
                        {translateText('Actions')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {loadingEvents ? (
                      <tr>
                        <td colSpan={8} className="py-16 text-center text-slate-400 dark:text-slate-500">
                          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-brand mb-2" />
                          <p className="font-bold text-xs">{translateText('Querying forensic security telemetry...')}</p>
                        </td>
                      </tr>
                    ) : events.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-16 text-center text-slate-400 dark:text-slate-500">
                          <ShieldCheck className="w-10 h-10 mx-auto text-emerald-500 mb-2" />
                          <p className="font-bold text-sm text-slate-700 dark:text-slate-200">
                            {translateText('Zero Security Incidents Detected')}
                          </p>
                          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                            {translateText('No attack probes match current filter criteria.')}
                          </p>
                        </td>
                      </tr>
                    ) : (
                      events.map((event) => (
                        <tr
                          key={event.id}
                          className="group hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          {/* PINNED LEFT (Single Identity Column): Severity & Event Type */}
                          <td className="sticky left-0 z-20 bg-white dark:bg-[#111827] group-hover:bg-slate-50 dark:group-hover:bg-slate-800/90 w-[250px] min-w-[250px] max-w-[250px] py-3.5 px-4 border-r border-slate-200/80 dark:border-slate-800 shadow-[4px_0_10px_-3px_rgba(0,0,0,0.06)] dark:shadow-[4px_0_10px_-3px_rgba(0,0,0,0.4)] transition-colors">
                            <div className="space-y-1">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                  event.severity === 'critical'
                                    ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-500/40'
                                    : event.severity === 'high'
                                      ? 'bg-orange-100 dark:bg-orange-500/20 text-orange-800 dark:text-orange-300 border border-orange-200 dark:border-orange-500/40'
                                      : event.severity === 'medium'
                                        ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/40'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {event.severity === 'critical' && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-600 dark:bg-rose-400 animate-ping" />
                                )}
                                <span>{translateText(event.severity.toUpperCase())}</span>
                              </span>
                              <p className="font-extrabold text-slate-900 dark:text-slate-100 text-xs truncate">
                                {event.event_type.replace(/_/g, ' ')}
                              </p>
                              <p
                                className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2"
                                title={event.summary}
                              >
                                {event.summary}
                              </p>
                            </div>
                          </td>

                          {/* Route & Rule Code */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="space-y-0.5 font-mono">
                              <div className="flex items-center gap-1.5">
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 uppercase">
                                  {event.method || 'GET'}
                                </span>
                                <span
                                  className="text-xs font-bold text-slate-900 dark:text-slate-100"
                                  title={event.route_template || 'N/A'}
                                >
                                  {event.route_template || translateText('N/A')}
                                </span>
                              </div>
                              <p
                                className="text-[10px] text-slate-400 dark:text-slate-500 font-bold"
                                title={event.rule_code || 'WAF_DEFAULT'}
                              >
                                {translateText('Rule')}: {event.rule_code || 'WAF_DEFAULT'}
                              </p>
                            </div>
                          </td>

                          {/* Attacker IP */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                                <span>{event.ip_address}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(event.ip_address, `ip-${event.id}`)}
                                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer transition-colors"
                                  title={translateText('Copy IP Address')}
                                >
                                  {copiedKey === `ip-${event.id}` ? (
                                    <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </div>
                              <p
                                className="text-[10px] text-slate-400 dark:text-slate-500 max-w-[260px] truncate"
                                title={event.user_agent}
                              >
                                {event.user_agent || '—'}
                              </p>
                            </div>
                          </td>

                          {/* Actor & Organization */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="space-y-0.5">
                              <p className="font-bold text-slate-900 dark:text-slate-100 text-xs">
                                {event.user_name ||
                                  (event.user_id
                                    ? `${translateText('User')} #${event.user_id}`
                                    : translateText('Anonymous / Unauthenticated'))}
                              </p>
                              {event.user_email && (
                                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                                  {event.user_email}
                                </p>
                              )}
                              {event.tenant_name && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-slate-600 dark:text-slate-300 font-semibold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md mt-0.5">
                                  <Building2 className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                                  <span>{event.tenant_name}</span>
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Service & Trace */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="space-y-0.5 font-mono text-[11px]">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-800 dark:text-slate-200">
                                  {event.service_name || 'auth-service'}
                                </span>
                                {event.environment && (
                                  <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold">
                                    {event.environment}
                                  </span>
                                )}
                              </div>
                              {event.request_id || event.trace_id ? (
                                <p
                                  className="text-[10px] text-slate-400 dark:text-slate-500"
                                  title={event.request_id || event.trace_id || ''}
                                >
                                  {translateText('ID')}: {(event.request_id || event.trace_id || '').slice(0, 14)}...
                                </p>
                              ) : (
                                <p className="text-[10px] text-slate-400 dark:text-slate-500">
                                  {translateText('Event')} #{event.id}
                                </p>
                              )}
                            </div>
                          </td>

                          {/* Defense Outcome */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="space-y-1">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                  event.outcome === 'blocked'
                                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                                    : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30'
                                }`}
                              >
                                {event.outcome === 'blocked' ? (
                                  <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                                )}
                                <span>{translateText(event.outcome.toUpperCase())}</span>
                              </span>
                              <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400 dark:text-slate-500 font-bold">
                                {event.status_code && <span>HTTP {event.status_code}</span>}
                                {event.confidence && <span>· {event.confidence}</span>}
                              </div>
                            </div>
                          </td>

                          {/* Occurred At */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="space-y-0.5 text-xs text-slate-600 dark:text-slate-300">
                              <p className="font-bold text-slate-900 dark:text-slate-100">
                                {formatRelativeTime(event.occurred_at)}
                              </p>
                              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                                {new Date(event.occurred_at).toLocaleString()}
                              </p>
                            </div>
                          </td>

                          {/* PINNED RIGHT: Actions */}
                          <td className="sticky right-0 z-20 bg-white dark:bg-[#111827] group-hover:bg-slate-50 dark:group-hover:bg-slate-800/90 w-[135px] min-w-[135px] py-3.5 px-4 text-right whitespace-nowrap border-l border-slate-200/80 dark:border-slate-800 shadow-[-4px_0_10px_-3px_rgba(0,0,0,0.06)] dark:shadow-[-4px_0_10px_-3px_rgba(0,0,0,0.4)] transition-colors">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setInspectingEvent(event)}
                                className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                                title={translateText('Inspect Forensic Details')}
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenBanModal(event.ip_address)}
                                className="px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 font-bold text-xs border border-rose-200 dark:border-rose-500/30 transition-colors flex items-center gap-1 cursor-pointer"
                                title={translateText('Ban this IP')}
                              >
                                <ShieldX className="w-3 h-3" />
                                <span>{translateText('Ban')}</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls */}
              {totalEvents > perPage && (
                <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {translateText('Showing')} <strong className="text-slate-800 dark:text-slate-200">{events.length}</strong>{' '}
                    {translateText('of')} <strong className="text-slate-800 dark:text-slate-200">{totalEvents}</strong>{' '}
                    {translateText('forensic events')}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.max(p - 1, 1))}
                      disabled={page <= 1}
                      className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-40 transition-colors cursor-pointer"
                      title={translateText('Previous page')}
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
                      className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-40 transition-colors cursor-pointer"
                      title={translateText('Next page')}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Banned Attacker IPs */}
        {activeTab === 'banned' && (
          <div className="space-y-4">
            <div className="w-full bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none overflow-hidden">
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full min-w-[920px] text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 font-black uppercase tracking-wider text-[10px]">
                      <th className="sticky left-0 z-20 bg-slate-50 dark:bg-slate-900 py-3.5 px-4 border-r border-slate-200/80 dark:border-slate-800">
                        {translateText('Banned IP Address')}
                      </th>
                      <th className="py-3.5 px-4">{translateText('Threat Classification')}</th>
                      <th className="py-3.5 px-4">{translateText('Reason / Enforcement Notes')}</th>
                      <th className="py-3.5 px-4">{translateText('Banned Timestamp')}</th>
                      <th className="py-3.5 px-4">{translateText('Ban Expiration')}</th>
                      <th className="py-3.5 px-4 text-right">{translateText('Actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {loadingBanned ? (
                      <tr>
                        <td colSpan={6} className="py-16 text-center text-slate-400 dark:text-slate-500">
                          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-brand mb-2" />
                          <p className="font-bold text-xs">{translateText('Loading banned IP directory...')}</p>
                        </td>
                      </tr>
                    ) : bannedIps.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-16 text-center text-slate-400 dark:text-slate-500">
                          <ShieldCheck className="w-10 h-10 mx-auto text-emerald-500 mb-2" />
                          <p className="font-bold text-sm text-slate-700 dark:text-slate-200">
                            {translateText('Perimeter Clean: Zero Banned IPs')}
                          </p>
                          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                            {translateText('No IP addresses are currently placed under access quarantine.')}
                          </p>
                        </td>
                      </tr>
                    ) : (
                      bannedIps.map((ban) => (
                        <tr
                          key={ban.ip}
                          className="group hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          {/* IP Address (Single Pinned Left Column) */}
                          <td className="sticky left-0 z-10 bg-white dark:bg-[#111827] group-hover:bg-slate-50 dark:group-hover:bg-slate-800/90 py-3.5 px-4 border-r border-slate-200/80 dark:border-slate-800 transition-colors">
                            <div className="flex items-center gap-1.5 font-mono text-xs font-black text-rose-700 dark:text-rose-400">
                              <span>{ban.ip}</span>
                              <button
                                type="button"
                                onClick={() => handleCopy(ban.ip, `banned-${ban.ip}`)}
                                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer transition-colors"
                                title={translateText('Copy IP')}
                              >
                                {copiedKey === `banned-${ban.ip}` ? (
                                  <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </td>

                          {/* Threat Type */}
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                              {ban.threat_type || 'manual_ban'}
                            </span>
                          </td>

                          {/* Reason */}
                          <td className="py-3.5 px-4">
                            <p
                              className="text-xs text-slate-700 dark:text-slate-300 font-medium max-w-sm truncate"
                              title={ban.reason}
                            >
                              {ban.reason}
                            </p>
                          </td>

                          {/* Banned At */}
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-slate-900 dark:text-slate-100">
                              {formatRelativeTime(ban.banned_at)}
                            </p>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">{ban.banned_at}</p>
                          </td>

                          {/* Expires At */}
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 px-2 py-0.5 rounded-md border border-rose-200 dark:border-rose-500/30">
                              <Clock className="w-3 h-3 text-rose-500 dark:text-rose-400" />
                              <span>
                                {ban.expires_at ? formatRelativeTime(ban.expires_at) : `${ban.duration_minutes}m`}
                              </span>
                            </span>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleUnbanIp(ban.ip)}
                              disabled={actionLoading}
                              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {translateText('Unban IP')}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Automated Threat Defense Rules */}
        {activeTab === 'settings' && (
          <form onSubmit={handleSaveSettings} className="space-y-6 max-w-3xl">
            <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none p-6 sm:p-7 space-y-6">
              {loadingSettings ? (
                <div className="py-12 text-center text-slate-400 dark:text-slate-500">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto text-brand mb-2" />
                  <p className="font-bold text-xs">{translateText('Loading threat defense configuration...')}</p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-50">
                        {translateText('Perimeter Auto-Ban Policy')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {translateText('Configure sensitivity thresholds for automated intruder quarantine')}
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={settings.enabled}
                        onChange={(e) => setSettings({ ...settings, enabled: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 dark:after:border-slate-600 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600" />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-xs">
                    <div>
                      <label className="block font-extrabold text-slate-700 dark:text-slate-200 mb-1.5">
                        {translateText('Max Offenses Threshold')}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={settings.max_offenses}
                        onChange={(e) => setSettings({ ...settings, max_offenses: Number(e.target.value) })}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand font-mono font-bold transition-colors"
                      />
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5">
                        {translateText('Number of repeated security violations before IP is banned.')}
                      </p>
                    </div>

                    <div>
                      <label className="block font-extrabold text-slate-700 dark:text-slate-200 mb-1.5">
                        {translateText('Offense Decay Window (Minutes)')}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={1440}
                        value={settings.offense_decay_minutes}
                        onChange={(e) => setSettings({ ...settings, offense_decay_minutes: Number(e.target.value) })}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand font-mono font-bold transition-colors"
                      />
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5">
                        {translateText('Time window before violation strikes are cleared.')}
                      </p>
                    </div>

                    <div>
                      <label className="block font-extrabold text-slate-700 dark:text-slate-200 mb-1.5">
                        {translateText('Auto-Ban Duration (Minutes)')}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={10080}
                        value={settings.ban_duration_minutes}
                        onChange={(e) => setSettings({ ...settings, ban_duration_minutes: Number(e.target.value) })}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand font-mono font-bold transition-colors"
                      />
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5">
                        {translateText('1440 = 24h, 10080 = 7 days.')}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end">
                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.98 }}
                      disabled={savingSettings}
                      className="px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover disabled:opacity-50 text-white font-extrabold text-xs transition-colors flex items-center gap-2 shadow-sm shadow-brand/20 cursor-pointer"
                    >
                      {savingSettings ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      <span>{translateText('Save Defense Policy')}</span>
                    </motion.button>
                  </div>
                </>
              )}
            </div>
          </form>
        )}

        {/* Modal 1: Forensic Event Inspector */}
        <Portal>
          <AnimatePresence>
            {inspectingEvent && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setInspectingEvent(null)}
                className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-2xl bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
                >
                  <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/60">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-sm shadow-rose-500/25 flex items-center justify-center shrink-0">
                        <ShieldAlert className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-50 truncate">
                          {translateText('Forensic Event Investigation')}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                          {translateText('UUID')}: {inspectingEvent.uuid}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectingEvent(null)}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      title={translateText('Close')}
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="p-5 sm:p-6 space-y-4 overflow-y-auto custom-scrollbar text-xs">
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-1">
                      <p className="text-[10px] uppercase font-extrabold tracking-wider text-slate-400 dark:text-slate-500">
                        {translateText('Incident Summary')}
                      </p>
                      <p className="font-extrabold text-slate-900 dark:text-slate-50 text-sm">
                        {inspectingEvent.summary}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                        <p className="text-[10px] uppercase font-extrabold tracking-wider text-slate-400 dark:text-slate-500">
                          {translateText('Intrusion Details')}
                        </p>
                        <p className="text-slate-700 dark:text-slate-300">
                          <strong className="text-slate-900 dark:text-slate-100">{translateText('Event Type')}:</strong>{' '}
                          {inspectingEvent.event_type}
                        </p>
                        <p className="text-slate-700 dark:text-slate-300">
                          <strong className="text-slate-900 dark:text-slate-100">{translateText('Rule Code')}:</strong>{' '}
                          <span className="font-mono text-rose-700 dark:text-rose-400">
                            {inspectingEvent.rule_code || 'WAF_INSPECT'}
                          </span>
                        </p>
                        <p className="text-slate-700 dark:text-slate-300">
                          <strong className="text-slate-900 dark:text-slate-100">{translateText('Severity')}:</strong>{' '}
                          <span className="uppercase font-bold">{inspectingEvent.severity}</span>
                        </p>
                        <p className="text-slate-700 dark:text-slate-300">
                          <strong className="text-slate-900 dark:text-slate-100">{translateText('Outcome')}:</strong>{' '}
                          <span className="uppercase font-bold text-emerald-700 dark:text-emerald-400">
                            {inspectingEvent.outcome}
                          </span>
                        </p>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                        <p className="text-[10px] uppercase font-extrabold tracking-wider text-slate-400 dark:text-slate-500">
                          {translateText('Target Endpoint')}
                        </p>
                        <p className="text-slate-700 dark:text-slate-300">
                          <strong className="text-slate-900 dark:text-slate-100">{translateText('Method')}:</strong>{' '}
                          <span className="font-mono font-bold">{inspectingEvent.method || 'GET'}</span>
                        </p>
                        <p className="text-slate-700 dark:text-slate-300">
                          <strong className="text-slate-900 dark:text-slate-100">{translateText('Route')}:</strong>{' '}
                          <span className="font-mono text-slate-900 dark:text-slate-100 break-all">
                            {inspectingEvent.route_template || translateText('N/A')}
                          </span>
                        </p>
                        <p className="text-slate-700 dark:text-slate-300">
                          <strong className="text-slate-900 dark:text-slate-100">{translateText('HTTP Status')}:</strong>{' '}
                          <span className="font-mono">{inspectingEvent.status_code || 200}</span>
                        </p>
                        <p className="text-slate-700 dark:text-slate-300">
                          <strong className="text-slate-900 dark:text-slate-100">{translateText('Service')}:</strong>{' '}
                          <span className="font-mono">{inspectingEvent.service_name || 'auth-service'}</span>
                        </p>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-2">
                      <p className="text-[10px] uppercase font-extrabold tracking-wider text-slate-400 dark:text-slate-500">
                        {translateText('Network & Client Telemetry')}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-slate-500 dark:text-slate-400 font-medium">
                            {translateText('Source IP')}:
                          </span>{' '}
                          <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                            {inspectingEvent.ip_address}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 dark:text-slate-400 font-medium">
                            {translateText('Session Ref Hash')}:
                          </span>{' '}
                          <span className="font-mono text-slate-800 dark:text-slate-200">
                            {inspectingEvent.session_ref_hash
                              ? `${inspectingEvent.session_ref_hash.substring(0, 16)}...`
                              : translateText('N/A')}
                          </span>
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          {translateText('Full User Agent')}:
                        </span>
                        <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300 break-all mt-1 bg-white dark:bg-[#111827] p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
                          {inspectingEvent.user_agent || '—'}
                        </p>
                      </div>
                    </div>

                    {inspectingEvent.metadata && Object.keys(inspectingEvent.metadata).length > 0 && (
                      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-2">
                        <p className="text-[10px] uppercase font-extrabold tracking-wider text-slate-400 dark:text-slate-500">
                          {translateText('Forensic Metadata Payload')}
                        </p>
                        <pre className="font-mono text-[10px] text-slate-800 dark:text-slate-200 bg-white dark:bg-[#111827] p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-x-auto max-h-48 custom-scrollbar">
                          {JSON.stringify(inspectingEvent.metadata, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>

                  <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900/60">
                    <button
                      type="button"
                      onClick={() => {
                        handleOpenBanModal(inspectingEvent.ip_address);
                        setInspectingEvent(null);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 font-bold text-xs border border-rose-200 dark:border-rose-500/30 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ShieldX className="w-3.5 h-3.5" />
                      <span>
                        {translateText('Ban Source IP')} ({inspectingEvent.ip_address})
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setInspectingEvent(null)}
                      className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-xs transition-colors cursor-pointer"
                    >
                      {translateText('Close')}
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </Portal>

        {/* Modal 2: Manual Ban IP */}
        <Portal>
          <AnimatePresence>
            {showBanModal && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => {
                  if (!actionLoading) setShowBanModal(false);
                }}
                className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-md bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-sm shadow-rose-500/25 flex items-center justify-center shrink-0">
                        <ShieldX className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-slate-900 dark:text-slate-50 text-base">
                          {translateText('Ban Malicious IP Address')}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {translateText('Place network address under strict access quarantine')}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!actionLoading) setShowBanModal(false);
                      }}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      title={translateText('Close')}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <form onSubmit={handleSaveBanIp} className="space-y-4 text-xs">
                    <div>
                      <label className="block font-extrabold uppercase text-[10px] tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                        {translateText('IP Address (IPv4 / IPv6) *')}
                      </label>
                      <input
                        type="text"
                        required
                        value={banFormIp}
                        onChange={(e) => setBanFormIp(e.target.value)}
                        placeholder={translateText('e.g. 198.51.100.42')}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block font-extrabold uppercase text-[10px] tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                        {translateText('Quarantine Duration')}
                      </label>
                      <select
                        value={banFormDuration}
                        onChange={(e) => setBanFormDuration(Number(e.target.value))}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 transition-colors"
                      >
                        <option value={60}>{translateText('1 Hour')}</option>
                        <option value={360}>{translateText('6 Hours')}</option>
                        <option value={1440}>{translateText('24 Hours (Standard)')}</option>
                        <option value={4320}>{translateText('3 Days')}</option>
                        <option value={10080}>{translateText('7 Days (Extended Threat)')}</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-extrabold uppercase text-[10px] tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                        {translateText('Reason / Threat Classification')}
                      </label>
                      <input
                        type="text"
                        value={banFormReason}
                        onChange={(e) => setBanFormReason(e.target.value)}
                        placeholder={translateText('e.g. Repeated credential stuffing, automated scanner probe')}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 transition-colors"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowBanModal(false)}
                        disabled={actionLoading}
                        className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {translateText('Cancel')}
                      </button>
                      <motion.button
                        type="submit"
                        whileTap={{ scale: 0.98 }}
                        disabled={actionLoading}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm shadow-rose-600/20 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {actionLoading ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ShieldX className="w-3.5 h-3.5" />
                        )}
                        <span>{translateText('Enforce IP Ban')}</span>
                      </motion.button>
                    </div>
                  </form>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </Portal>
      </div>
    </div>
  );
}
