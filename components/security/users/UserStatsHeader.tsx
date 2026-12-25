/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Merge platform/users & security/users into unified Users view matching unique.md
 */

'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  UserPlus,
  Users,
  CheckCircle2,
  Shield,
  Ban,
  Download,
  RefreshCw,
} from 'lucide-react';
import { useTranslation } from '@/components/common';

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

interface UserStatsHeaderProps {
  totalUsers: number;
  activeUsersCount: number;
  suspendedUsersCount: number;
  superAdminsCount: number;
  selectedStatus?: string;
  selectedRole?: string;
  loading?: boolean;
  isRefreshing?: boolean;
  onQuickFilter?: (filter: { status?: string; role?: string }) => void;
  onRefresh?: () => void;
  onExportCsv?: () => void;
  onOpenCreateModal: () => void;
  onOpenInviteModal?: () => void;
}

export function UserStatsHeader({
  totalUsers,
  activeUsersCount,
  suspendedUsersCount,
  superAdminsCount,
  selectedStatus = 'all',
  selectedRole = 'all',
  loading = false,
  isRefreshing = false,
  onQuickFilter,
  onRefresh,
  onExportCsv,
  onOpenCreateModal,
  onOpenInviteModal,
}: UserStatsHeaderProps) {
  const { translateText } = useTranslation();

  const activeRate = totalUsers > 0 ? Math.round((activeUsersCount / totalUsers) * 100) : 0;

  const kpiCards = [
    {
      key: 'all',
      label: translateText('Total Users'),
      value: totalUsers,
      sub: translateText('All Workspaces'),
      icon: Users,
      gradient: 'from-blue-600 to-indigo-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.22),transparent_65%)]',
      pill: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
      ring: 'ring-blue-500/50 dark:ring-blue-400/50',
      isCurrent: selectedStatus === 'all' && selectedRole === 'all',
      onClick: () => onQuickFilter?.({ status: 'all', role: 'all' }),
    },
    {
      key: 'active',
      label: translateText('Active User Accounts'),
      value: activeUsersCount,
      sub: `${activeRate}% ${translateText('of total')}`,
      icon: CheckCircle2,
      gradient: 'from-emerald-500 to-teal-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_65%)]',
      pill: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
      ring: 'ring-emerald-500/50 dark:ring-emerald-400/50',
      isCurrent: selectedStatus === 'active' && selectedRole === 'all',
      onClick: () => onQuickFilter?.({ status: 'active', role: 'all' }),
    },
    {
      key: 'suspended',
      label: translateText('Suspended'),
      value: suspendedUsersCount,
      sub: suspendedUsersCount === 0 ? translateText('All Healthy') : translateText('Action Needed'),
      icon: Ban,
      gradient: 'from-rose-500 to-pink-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(244,63,94,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(244,63,94,0.22),transparent_65%)]',
      pill: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
      ring: 'ring-rose-500/50 dark:ring-rose-400/50',
      isCurrent: selectedStatus === 'inactive',
      onClick: () => onQuickFilter?.({ status: 'inactive', role: 'all' }),
    },
    {
      key: 'admins',
      label: translateText('Admins & Super Admins'),
      value: superAdminsCount,
      sub: translateText('Super Admin'),
      icon: Shield,
      gradient: 'from-violet-500 to-purple-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.22),transparent_65%)]',
      pill: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
      ring: 'ring-violet-500/50 dark:ring-violet-400/50',
      isCurrent: selectedRole === 'super_admin',
      onClick: () => onQuickFilter?.({ status: 'all', role: 'super_admin' }),
    },
  ];

  return (
    <div className="space-y-3 font-sans">
      {/* Compact Executive Header (no colored top strip) */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative overflow-hidden bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.07),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_60%)]" />
        <div className="relative flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/25">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight truncate">
                {translateText('Users')}
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                {totalUsers} {translateText('Accounts')}
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              {translateText(
                'Manage platform and tenant user accounts, roles, credentials, and access boundaries.'
              )}
            </p>
          </div>
        </div>

        <div className="relative flex items-center gap-2 shrink-0 flex-wrap">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-60"
              title={translateText('Refresh Users')}
            >
              <RefreshCw
                className={`w-4 h-4 text-blue-600 dark:text-blue-400 ${
                  isRefreshing ? 'animate-spin' : ''
                }`}
              />
            </button>
          )}

          {onExportCsv && (
            <button
              type="button"
              onClick={onExportCsv}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>{translateText('Export CSV')}</span>
            </button>
          )}

          {onOpenInviteModal && (
            <button
              type="button"
              onClick={onOpenInviteModal}
              className="px-3.5 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/25 text-blue-700 dark:text-blue-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{translateText('Invite Link')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCreateModal}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-blue-600/25 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{translateText('Add New User')}</span>
          </button>
        </div>
      </motion.div>

      {/* 4 Sleek Compact Animated KPI Cards (~76px tall, no colored top strip) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.button
              key={card.key}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: idx * 0.04 }}
              whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
              whileTap={{ scale: 0.99 }}
              onClick={card.onClick}
              className={`group relative overflow-hidden px-3.5 py-2.5 rounded-2xl border text-left bg-white dark:bg-[#111827] transition-shadow cursor-pointer select-none shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] ${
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
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 tabular-nums tracking-tight leading-none">
                      {loading ? '—' : <AnimatedCount value={card.value} />}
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
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
