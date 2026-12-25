/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Support Tickets view to match unique.md with Dark Mode & EN/KM
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  LifeBuoy,
  Search,
  Megaphone,
  MessageSquare,
  RefreshCw,
  AlertCircle,
  Clock,
  CheckCircle2,
  X,
} from 'lucide-react';
import { SupportTicket, PlatformAnnouncement, SupportStats } from './types';
import { TicketsTab } from './TicketsTab';
import { AnnouncementsTab } from './AnnouncementsTab';
import { TicketReplyModal } from './TicketReplyModal';
import { CreateAnnouncementModal } from './CreateAnnouncementModal';
import { useTranslation } from '@/components/common';
import {
  getSupportTicketsApi,
  updateSupportTicketApi,
  getPlatformAnnouncementsApi,
  createPlatformAnnouncementApi,
  togglePlatformAnnouncementApi,
  deletePlatformAnnouncementApi,
} from '@/lib/api';

export function SuperAdminSupportView() {
  const { translateText } = useTranslation();
  const [activeTab, setActiveTab] = useState<'tickets' | 'announcements'>('tickets');
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [stats, setStats] = useState<SupportStats | null>(null);
  const [announcements, setAnnouncements] = useState<PlatformAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  const [replyTicket, setReplyTicket] = useState<SupportTicket | null>(null);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);

  const loadTickets = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getSupportTicketsApi({
        status: selectedStatus === 'all' ? undefined : selectedStatus,
        q: searchTerm || undefined,
      });
      if (res?.success) {
        setTickets(res.data);
        setStats(res.stats);
      }
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, [selectedStatus, searchTerm]);

  const loadAnnouncements = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getPlatformAnnouncementsApi();
      if (res?.success) {
        setAnnouncements(res.data);
      }
    } catch {
      setAnnouncements([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'tickets') {
      loadTickets();
    } else {
      loadAnnouncements();
    }
  }, [activeTab, loadTickets, loadAnnouncements]);

  const handleSaveTicketReply = async (
    ticketId: string,
    status: 'open' | 'in_progress' | 'resolved',
    responseNote: string
  ) => {
    const res = await updateSupportTicketApi(ticketId, {
      status,
      response_note: responseNote,
    });
    if (res?.success) {
      loadTickets();
    }
  };

  const handleCreateAnnouncement = async (data: {
    title: string;
    message: string;
    severity: 'info' | 'warning' | 'critical';
    target_audience: string;
  }) => {
    const res = await createPlatformAnnouncementApi(data);
    if (res?.success) {
      loadAnnouncements();
    }
  };

  const handleToggleAnnouncement = async (id: number) => {
    await togglePlatformAnnouncementApi(id);
    loadAnnouncements();
  };

  const handleDeleteAnnouncement = async (id: number) => {
    await deletePlatformAnnouncementApi(id);
    loadAnnouncements();
  };

  const kpiCards = [
    {
      key: 'all',
      label: translateText('Total Tickets'),
      value: stats?.total ?? tickets.length,
      icon: MessageSquare,
      gradient: 'from-blue-600 to-indigo-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.22),transparent_65%)]',
      ring: 'ring-blue-500/50 dark:ring-blue-400/50',
    },
    {
      key: 'open',
      label: translateText('Open'),
      value: stats?.open ?? 0,
      icon: AlertCircle,
      gradient: 'from-rose-500 to-pink-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(244,63,94,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(244,63,94,0.22),transparent_65%)]',
      ring: 'ring-rose-500/50 dark:ring-rose-400/50',
    },
    {
      key: 'in_progress',
      label: translateText('In Progress'),
      value: stats?.in_progress ?? 0,
      icon: Clock,
      gradient: 'from-amber-500 to-orange-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.22),transparent_65%)]',
      ring: 'ring-amber-500/50 dark:ring-amber-400/50',
    },
    {
      key: 'resolved',
      label: translateText('Resolved'),
      value: stats?.resolved ?? 0,
      icon: CheckCircle2,
      gradient: 'from-emerald-500 to-teal-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_65%)]',
      ring: 'ring-emerald-500/50 dark:ring-emerald-400/50',
    },
  ];

  return (
    <div className="space-y-3 w-full font-sans pb-8">
      {/* Compact Executive Header */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative overflow-hidden bg-white dark:bg-[#111827] px-5 py-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.07),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_60%)]" />
        <div className="relative flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/25">
            <LifeBuoy className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
                {translateText('Support Tickets')}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-extrabold uppercase">
                {translateText('Platform Operations')}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-relaxed">
              {translateText(
                'Respond to cross-tenant issues, provide support resolutions, and publish system maintenance announcements.'
              )}
            </p>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex bg-slate-100 dark:bg-slate-800/90 p-1 rounded-xl border border-slate-200/70 dark:border-slate-700/70 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('tickets')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'tickets'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{translateText('Merchant Tickets')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('announcements')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'announcements'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>{translateText('Announcements')}</span>
            </button>
          </div>

          {activeTab === 'tickets' && (
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={translateText('Search tickets...')}
                className="w-full pl-8 pr-7 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => (activeTab === 'tickets' ? loadTickets() : loadAnnouncements())}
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
        </div>
      </motion.div>

      {/* 4 Clickable KPI Cards (Tickets Tab) */}
      {activeTab === 'tickets' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {kpiCards.map((card, idx) => {
            const Icon = card.icon;
            const active = selectedStatus === card.key;
            return (
              <motion.button
                key={card.key}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, delay: idx * 0.04 }}
                whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
                onClick={() => setSelectedStatus(card.key)}
                className={`group relative overflow-hidden px-3.5 py-2.5 rounded-2xl border text-left bg-white dark:bg-[#111827] transition-shadow cursor-pointer select-none shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] ${
                  active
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
                    <span className="mt-0.5 block text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 font-mono tabular-nums leading-none">
                      {card.value}
                    </span>
                  </div>
                  <div
                    className={`w-8 h-8 rounded-xl bg-gradient-to-br ${card.gradient} text-white flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      {/* Main Content Area */}
      <div className="bg-white dark:bg-[#111827] p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {activeTab === 'tickets' ? (
          <TicketsTab
            tickets={tickets}
            stats={stats}
            loading={loading}
            selectedStatus={selectedStatus}
            onSelectStatus={setSelectedStatus}
            onOpenReply={(t) => setReplyTicket(t)}
          />
        ) : (
          <AnnouncementsTab
            announcements={announcements}
            loading={loading}
            onOpenCreateModal={() => setShowAnnouncementModal(true)}
            onToggleActive={handleToggleAnnouncement}
            onDelete={handleDeleteAnnouncement}
          />
        )}
      </div>

      <TicketReplyModal
        ticket={replyTicket}
        isOpen={Boolean(replyTicket)}
        onClose={() => setReplyTicket(null)}
        onSave={handleSaveTicketReply}
      />

      <CreateAnnouncementModal
        isOpen={showAnnouncementModal}
        onClose={() => setShowAnnouncementModal(false)}
        onSubmit={handleCreateAnnouncement}
      />
    </div>
  );
}
