/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Communications & Announcements view to match unique.md with Dark Mode & EN/KM
 */

'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Radio,
  Plus,
  Trash2,
  Power,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Megaphone,
  Send,
} from 'lucide-react';
import {
  getPlatformAnnouncementsApi,
  togglePlatformAnnouncementApi,
  deletePlatformAnnouncementApi,
  PlatformAnnouncement,
} from '@/lib/api/support';
import { useToast, useTranslation } from '@/components/common';
import { CreateBroadcastModal } from './CreateBroadcastModal';
import { TelegramAlertsStudioView } from '@/components/security/TelegramAlertsStudioView';

export function SuperAdminCommunicationsView() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [commTab, setCommTab] = useState<'broadcasts' | 'telegram'>('broadcasts');
  const [announcements, setAnnouncements] = useState<PlatformAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadAnnouncements = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getPlatformAnnouncementsApi(false);
      setAnnouncements(Array.isArray(res?.data) ? res.data : []);
    } catch {
      setAnnouncements([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const handleToggle = async (id: number) => {
    try {
      setTogglingId(id);
      await togglePlatformAnnouncementApi(id);
      toast.success(translateText('Broadcast status updated.'));
      await loadAnnouncements();
    } catch {
      toast.error(translateText('Failed to update broadcast status.'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      setDeletingId(id);
      await deletePlatformAnnouncementApi(id);
      toast.success(translateText('Broadcast deleted.'));
      await loadAnnouncements();
    } catch {
      toast.error(translateText('Failed to delete broadcast.'));
    } finally {
      setDeletingId(null);
    }
  };

  const stats = useMemo(() => {
    const active = announcements.filter((a) => a.is_active).length;
    const criticalOrWarn = announcements.filter(
      (a) => a.severity === 'critical' || a.severity === 'warning'
    ).length;
    return { total: announcements.length, active, criticalOrWarn };
  }, [announcements]);

  const kpiCards = [
    {
      label: translateText('Total Broadcasts'),
      value: stats.total.toLocaleString(),
      sub: translateText('All Announcements'),
      icon: Megaphone,
      gradient: 'from-blue-600 to-indigo-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.22),transparent_65%)]',
      pill: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
    },
    {
      label: translateText('Active & Broadcasting'),
      value: stats.active.toLocaleString(),
      sub: translateText('Live in Workspaces'),
      icon: CheckCircle2,
      gradient: 'from-emerald-500 to-teal-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_65%)]',
      pill: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    },
    {
      label: translateText('Alerts & Warnings'),
      value: stats.criticalOrWarn.toLocaleString(),
      sub: translateText('High Severity'),
      icon: AlertTriangle,
      gradient: 'from-amber-500 to-orange-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.22),transparent_65%)]',
      pill: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
    },
  ];

  return (
    <div className="space-y-3 w-full font-sans pb-8">
      {/* Compact Executive Header */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative overflow-hidden bg-white dark:bg-[#111827] px-5 py-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.07),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_60%)]" />
        <div className="relative flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/25">
            <Radio className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
                {translateText('Announcements')}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-extrabold uppercase">
                {translateText('Dynamic API')}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-relaxed">
              {translateText(
                'Publish live in-app alerts, scheduled maintenance banners, and changelog updates to all tenant workspaces.'
              )}
            </p>
          </div>
        </div>

        <div className="relative flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={loadAnnouncements}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
            title={translateText('Refresh')}
          >
            <RefreshCw
              className={`w-4 h-4 text-blue-600 dark:text-blue-400 ${
                loading ? 'animate-spin' : ''
              }`}
            />
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-blue-600/25 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{translateText('New Merchant Broadcast')}</span>
          </button>
        </div>
      </motion.div>

      {/* 3 Sleek Compact Animated KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: idx * 0.04 }}
              whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
              className="group relative overflow-hidden px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] transition-shadow select-none"
            >
              <div className={`pointer-events-none absolute inset-0 ${card.glow}`} />
              <div className="relative flex items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                    {card.label}
                  </span>
                  <div className="mt-0.5 flex items-baseline gap-2 flex-wrap">
                    <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 font-mono tabular-nums tracking-tight leading-none">
                      {card.value}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold truncate ${card.pill}`}>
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
            </motion.div>
          );
        })}
      </div>

      {/* Communications Studio Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-[#111827] p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] w-fit">
        <button
          type="button"
          onClick={() => setCommTab('broadcasts')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all inline-flex items-center gap-1.5 ${
            commTab === 'broadcasts'
              ? 'bg-blue-600 text-white shadow-xs shadow-blue-600/25'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Radio className="w-3.5 h-3.5" />
          <span>{translateText('Merchant Broadcasts')}</span>
        </button>
        <button
          type="button"
          onClick={() => setCommTab('telegram')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all inline-flex items-center gap-1.5 ${
            commTab === 'telegram'
              ? 'bg-blue-600 text-white shadow-xs shadow-blue-600/25'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>{translateText('Security Telegram Alerts Studio')}</span>
        </button>
      </div>

      {commTab === 'telegram' ? (
        <TelegramAlertsStudioView />
      ) : (
        <>
          {loading ? (
            <div className="bg-white dark:bg-[#111827] p-14 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-center flex flex-col items-center justify-center gap-2.5">
              <div className="w-5 h-5 border-2 border-blue-600 dark:border-blue-400 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {translateText('Loading broadcasts from database...')}
              </p>
            </div>
          ) : announcements.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] p-14 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-center space-y-2.5">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center">
                <Radio className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
                {translateText('No Broadcast Announcements Published')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                {translateText(
                  'Create your first global merchant announcement above to broadcast live alerts and maintenance banners across all tenant workspaces.'
                )}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {announcements.map((b) => (
                <div
                  key={b.id}
                  className="bg-white dark:bg-[#111827] p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-start justify-between gap-4"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          b.severity === 'critical'
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                            : b.severity === 'warning'
                              ? 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                              : 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                        }`}
                      >
                        {translateText(b.severity)}
                      </span>
                      <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">
                        ID #{b.id} ·{' '}
                        {b.created_at
                          ? new Date(b.created_at).toLocaleDateString()
                          : translateText('Active')}
                      </span>
                    </div>

                    <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-slate-50">
                      {b.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                      {b.message}
                    </p>

                    <div className="pt-1 text-[11px] text-slate-400 dark:text-slate-500">
                      {translateText('Status')}:{' '}
                      <strong
                        className={
                          b.is_active
                            ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                            : 'text-slate-500 dark:text-slate-400 font-bold'
                        }
                      >
                        {b.is_active
                          ? translateText('Active & Broadcasting')
                          : translateText('Paused / Inactive')}
                      </strong>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggle(b.id)}
                      disabled={togglingId === b.id}
                      title={
                        b.is_active
                          ? translateText('Pause Announcement')
                          : translateText('Activate Announcement')
                      }
                      className={`px-3 py-1.5 rounded-xl border transition-colors cursor-pointer text-xs font-bold flex items-center gap-1.5 ${
                        b.is_active
                          ? 'border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25'
                          : 'border-slate-200/80 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{b.is_active ? translateText('Active') : translateText('Paused')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(b.id)}
                      disabled={deletingId === b.id}
                      title={translateText('Delete Announcement')}
                      className="p-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/25 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <CreateBroadcastModal
            isOpen={showCreateModal}
            onClose={() => setShowCreateModal(false)}
            onSuccess={loadAnnouncements}
          />
        </>
      )}
    </div>
  );
}
