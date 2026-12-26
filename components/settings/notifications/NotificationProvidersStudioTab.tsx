/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Notification Providers Studio & Modals to match unique.md
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  Mail,
  Send,
  Webhook,
  MessageSquare,
  Plus,
  Search,
  CheckCircle2,
  Radio,
  Power,
  RotateCcw,
  Edit2,
  Trash2,
  Loader2,
  Shield,
  Clock,
} from 'lucide-react';
import {
  NotificationProviderItem,
  NotificationProviderStats,
  NotificationChannel,
  getNotificationProvidersApi,
  getNotificationProviderStatsApi,
  toggleNotificationProviderApi,
  deleteNotificationProviderApi,
} from '@/lib/api/notificationProviders';
import { useToast, useConfirm, useTranslation } from '@/components/common';
import { CreateNotificationProviderModal } from './CreateNotificationProviderModal';
import { TestNotificationProviderModal } from './TestNotificationProviderModal';

interface NotificationProvidersStudioTabProps {
  isSuperAdmin?: boolean;
}

export function NotificationProvidersStudioTab({
  isSuperAdmin = false,
}: NotificationProvidersStudioTabProps) {
  const toast = useToast();
  const confirm = useConfirm();
  const { translateText } = useTranslation();

  const [providers, setProviders] = useState<NotificationProviderItem[]>([]);
  const [stats, setStats] = useState<NotificationProviderStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChannel, setSelectedChannel] = useState<string>('all');
  const [selectedEnv, setSelectedEnv] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingProvider, setEditingProvider] = useState<NotificationProviderItem | null>(null);
  const [testingProvider, setTestingProvider] = useState<NotificationProviderItem | null>(null);

  // Actions
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const res = await getNotificationProviderStatsApi();
      if (res.data) setStats(res.data);
    } catch {
      // Non-fatal stats failure
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const fetchProviders = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getNotificationProvidersApi({
        channel: selectedChannel !== 'all' ? selectedChannel : undefined,
        environment: selectedEnv !== 'all' ? selectedEnv : undefined,
        is_enabled:
          selectedStatus === 'active' ? true : selectedStatus === 'disabled' ? false : undefined,
        q: searchQuery.trim() || undefined,
        per_page: 50,
      });
      setProviders(Array.isArray(res.data) ? res.data : []);
    } catch {
      setProviders([]);
    } finally {
      setLoading(false);
    }
  }, [selectedChannel, selectedEnv, selectedStatus, searchQuery]);

  useEffect(() => {
    fetchStats();
    fetchProviders();
  }, [fetchStats, fetchProviders]);

  const handleToggle = async (provider: NotificationProviderItem) => {
    try {
      setTogglingId(provider.id);
      const res = await toggleNotificationProviderApi(provider.id);
      setProviders((prev) =>
        prev.map((p) => (p.id === provider.id ? { ...p, is_enabled: res.is_enabled } : p))
      );
      toast.success(res.message || translateText('Provider status updated.'));
      fetchStats();
    } catch {
      toast.error(translateText('Failed to toggle provider status.'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (provider: NotificationProviderItem) => {
    const confirmed = await confirm({
      title: translateText('Delete Notification Provider'),
      description: `${translateText('Are you sure you want to permanently delete')} '${provider.name}'? ${translateText('Dispatch alerts routing through this channel will immediately cease.')}`,
      confirmText: translateText('Delete Provider'),
      cancelText: translateText('Cancel'),
      variant: 'danger',
    });

    if (!confirmed) return;

    try {
      setDeletingId(provider.id);
      await deleteNotificationProviderApi(provider.id);
      toast.success(
        `${translateText('Notification provider')} '${provider.name}' ${translateText('deleted.')}`
      );
      await fetchProviders();
      await fetchStats();
    } catch {
      toast.error(translateText('Failed to delete notification provider.'));
    } finally {
      setDeletingId(null);
    }
  };

  const getChannelBadge = (channel: NotificationChannel) => {
    switch (channel) {
      case 'telegram':
        return {
          icon: Send,
          label: translateText('Telegram'),
          color:
            'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-500/30',
        };
      case 'email':
        return {
          icon: Mail,
          label: translateText('Email / SMTP'),
          color:
            'bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-200/80 dark:border-purple-500/30',
        };
      case 'slack':
        return {
          icon: Bell,
          label: translateText('Slack'),
          color:
            'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-500/30',
        };
      case 'webhook':
        return {
          icon: Webhook,
          label: translateText('Webhook'),
          color:
            'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30',
        };
      case 'sms':
        return {
          icon: MessageSquare,
          label: translateText('SMS Gateway'),
          color:
            'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-500/30',
        };
      default:
        return {
          icon: Bell,
          label: channel,
          color:
            'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700',
        };
    }
  };

  const kpiCards = [
    {
      label: translateText('Total Providers'),
      value: statsLoading ? '—' : stats?.total_providers ?? 0,
      subtext: translateText('registered'),
      valueClass: 'text-slate-900 dark:text-slate-50',
      glowClass: 'bg-blue-500/20 dark:bg-blue-400/20',
      badgeClass: 'from-[#2563EB] to-[#1D4ED8] shadow-blue-600/25',
      icon: Bell,
      live: false,
    },
    {
      label: translateText('Active Dispatchers'),
      value: statsLoading ? '—' : stats?.enabled_count ?? 0,
      subtext: translateText('Live'),
      valueClass: 'text-emerald-600 dark:text-emerald-400',
      glowClass: 'bg-emerald-500/20 dark:bg-emerald-400/20',
      badgeClass: 'from-emerald-500 to-emerald-600 shadow-emerald-600/25',
      icon: CheckCircle2,
      live: true,
    },
    {
      label: translateText('Disabled / Standby'),
      value: statsLoading ? '—' : stats?.disabled_count ?? 0,
      subtext: translateText('idle'),
      valueClass: 'text-slate-700 dark:text-slate-200',
      glowClass: 'bg-amber-500/20 dark:bg-amber-400/20',
      badgeClass: 'from-slate-500 to-slate-600 shadow-slate-600/20',
      icon: Power,
      live: false,
    },
    {
      label: translateText('Channels In Use'),
      value: statsLoading ? '—' : Object.keys(stats?.by_channel ?? {}).length,
      subtext: translateText('protocols'),
      valueClass: 'text-[#2563EB] dark:text-blue-400',
      glowClass: 'bg-indigo-500/20 dark:bg-indigo-400/20',
      badgeClass: 'from-indigo-500 to-violet-600 shadow-indigo-600/25',
      icon: Radio,
      live: false,
    },
  ];

  return (
    <div className="space-y-5 font-sans">
      {/* Executive Header Banner */}
      <div className="bg-white dark:bg-slate-900/85 p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] shadow-sm shadow-blue-600/25 flex items-center justify-center text-white shrink-0">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
                {translateText('Notification Providers & Alert Relays')}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold border border-emerald-200/80 dark:border-emerald-500/30 uppercase tracking-wider">
                {translateText('AES-256 Encrypted')}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              {translateText(
                'Configure real-time Telegram bots, SMTP email relays, SMS gateways, and event webhooks for notifications.'
              )}
            </p>
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            setEditingProvider(null);
            setShowCreateModal(true);
          }}
          className="px-4 py-2.5 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-black text-xs shadow-sm shadow-blue-600/20 flex items-center gap-2 transition-colors cursor-pointer self-start md:self-auto shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{translateText('Connect Provider')}</span>
        </motion.button>
      </div>

      {/* Standard Compact KPI Cards (~76px, radial corner glow, gradient icon badge, NO top strip) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              whileHover={{ y: -3 }}
              transition={{ type: 'spring', stiffness: 400, damping: 28 }}
              className="group relative overflow-hidden px-3.5 py-2.5 min-h-[76px] rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_20px_rgba(15,23,42,0.06)] dark:shadow-none flex items-center justify-between gap-3"
            >
              {/* Subtle semantic radial corner glow */}
              <div
                className={`pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full blur-2xl opacity-70 dark:opacity-50 ${card.glowClass}`}
              />

              <div className="relative z-10 min-w-0">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                  {card.label}
                </p>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span className={`text-lg font-black tabular-nums leading-tight ${card.valueClass}`}>
                    {card.value}
                  </span>
                  {card.live ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      {card.subtext}
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 truncate">
                      {card.subtext}
                    </span>
                  )}
                </div>
              </div>

              <div
                className={`relative z-10 w-8 h-8 rounded-xl bg-gradient-to-br ${card.badgeClass} text-white shadow-sm flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3.5 bg-white dark:bg-slate-900/85 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={translateText('Search provider name or gateway...')}
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Channel Filter */}
          <select
            value={selectedChannel}
            onChange={(e) => setSelectedChannel(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] cursor-pointer"
          >
            <option value="all">{translateText('All Channels')}</option>
            <option value="telegram">{translateText('Telegram')}</option>
            <option value="email">{translateText('Email (SMTP)')}</option>
            <option value="slack">{translateText('Slack')}</option>
            <option value="webhook">{translateText('Webhook')}</option>
            <option value="sms">{translateText('SMS')}</option>
          </select>

          {/* Environment Filter */}
          <select
            value={selectedEnv}
            onChange={(e) => setSelectedEnv(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] cursor-pointer"
          >
            <option value="all">{translateText('All Environments')}</option>
            <option value="production">{translateText('Production')}</option>
            <option value="staging">{translateText('Staging')}</option>
            <option value="demo">{translateText('Demo')}</option>
            <option value="development">{translateText('Development')}</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] cursor-pointer"
          >
            <option value="all">{translateText('All Statuses')}</option>
            <option value="active">{translateText('Active Only')}</option>
            <option value="disabled">{translateText('Disabled Only')}</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedChannel('all');
              setSelectedEnv('all');
              setSelectedStatus('all');
            }}
            title={translateText('Reset Filters')}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Providers Grid */}
      {loading ? (
        <div className="bg-white dark:bg-slate-900/85 p-16 rounded-3xl border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none text-center flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-[#2563EB] dark:text-blue-400 animate-spin" />
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {translateText('Querying notification dispatchers...')}
          </p>
        </div>
      ) : providers.length === 0 ? (
        <div className="bg-white dark:bg-slate-900/85 p-12 rounded-3xl border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none text-center flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500">
            <Bell className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">
              {translateText('No Notification Providers Found')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 max-w-sm">
              {searchQuery || selectedChannel !== 'all' || selectedEnv !== 'all' || selectedStatus !== 'all'
                ? translateText('Try clearing your active search filters or selecting another channel.')
                : translateText(
                    'Connect your first Telegram Bot, SMTP relay, or Webhook to start receiving live system alerts.'
                  )}
            </p>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              setEditingProvider(null);
              setShowCreateModal(true);
            }}
            className="mt-2 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-sm shadow-blue-600/20 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{translateText('Connect Provider')}</span>
          </motion.button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {providers.map((p) => {
            const chBadge = getChannelBadge(p.channel);
            const ChIcon = chBadge.icon;
            const isToggling = togglingId === p.id;
            const isDeletingThis = deletingId === p.id;

            return (
              <motion.div
                key={p.id}
                whileHover={{ y: -2 }}
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                className={`p-5 rounded-3xl border transition-shadow flex flex-col justify-between gap-4 ${
                  p.is_enabled
                    ? 'bg-white dark:bg-slate-900/85 border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_24px_rgba(15,23,42,0.07)] dark:shadow-none dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.35)]'
                    : 'bg-slate-50/70 dark:bg-slate-900/50 border-slate-200/60 dark:border-slate-800/80 opacity-85'
                }`}
              >
                {/* Header Row */}
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center border shrink-0 ${chBadge.color}`}
                      >
                        <ChIcon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-black text-slate-900 dark:text-slate-50 leading-snug truncate">
                            {p.name}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                            v{p.config_version}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
                          {p.provider} &bull;{' '}
                          <span className="font-bold text-slate-700 dark:text-slate-300 capitalize">
                            {translateText(p.environment)}
                          </span>
                          {p.tenant_name && (
                            <span className="text-[#2563EB] dark:text-blue-400 font-bold ml-1.5">
                              [{p.tenant_name}]
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Toggle Button */}
                    <button
                      type="button"
                      disabled={isToggling}
                      onClick={() => handleToggle(p)}
                      title={
                        p.is_enabled
                          ? translateText('Disable Provider')
                          : translateText('Enable Provider')
                      }
                      className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer border shrink-0 ${
                        p.is_enabled
                          ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/25'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-200/80 dark:hover:bg-slate-700'
                      }`}
                    >
                      {isToggling ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Power className="w-3 h-3" />
                      )}
                      <span>
                        {p.is_enabled ? translateText('Active') : translateText('Disabled')}
                      </span>
                    </button>
                  </div>

                  {/* Masked Credentials Summary */}
                  <div className="mt-4 p-3 bg-slate-50/90 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-700/50 text-[11px] font-mono text-slate-600 dark:text-slate-300 space-y-1">
                    <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 font-sans text-[10px] uppercase font-bold tracking-wider mb-1">
                      <Shield className="w-3 h-3" />
                      <span>{translateText('Masked Configuration')}</span>
                    </div>
                    {Object.entries(p.masked_credentials || {}).map(([key, val]) => (
                      <div key={key} className="flex items-center justify-between gap-2">
                        <span className="text-slate-400 dark:text-slate-500 capitalize">
                          {key.replace('_', ' ')}:
                        </span>
                        <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                          {String(val)}
                        </span>
                      </div>
                    ))}
                    {(!p.masked_credentials || Object.keys(p.masked_credentials).length === 0) && (
                      <p className="text-slate-400 dark:text-slate-500 italic font-sans">
                        {translateText('No credentials payload stored')}
                      </p>
                    )}
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 text-[11px] font-medium min-w-0">
                    <Clock className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />
                    <span className="truncate">
                      {p.last_tested_at
                        ? `${translateText('Tested')} ${new Date(p.last_tested_at).toLocaleDateString()}`
                        : translateText('Not tested yet')}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setTestingProvider(p)}
                      className="px-3 py-1.5 rounded-xl border border-[#BFDBFE] dark:border-blue-500/30 bg-[#EFF6FF] dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/25 text-[#2563EB] dark:text-blue-400 font-black text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      <span>{translateText('Test Probe')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingProvider(p);
                        setShowCreateModal(true);
                      }}
                      className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      title={translateText('Edit Configuration')}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      disabled={isDeletingThis}
                      onClick={() => handleDelete(p)}
                      className="p-1.5 rounded-xl border border-rose-200/80 dark:border-rose-500/30 bg-white dark:bg-rose-500/10 text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/20 transition-colors cursor-pointer disabled:opacity-50"
                      title={translateText('Delete Provider')}
                    >
                      {isDeletingThis ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <CreateNotificationProviderModal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          setEditingProvider(null);
        }}
        onSuccess={() => {
          fetchProviders();
          fetchStats();
        }}
        providerToEdit={editingProvider}
        isSuperAdmin={isSuperAdmin}
      />

      {/* Connectivity Handshake Test Modal */}
      <TestNotificationProviderModal
        isOpen={Boolean(testingProvider)}
        provider={testingProvider}
        onClose={() => setTestingProvider(null)}
        onTestComplete={() => {
          fetchProviders();
          fetchStats();
        }}
      />
    </div>
  );
}
