/**
 * Author: Antigravity Team
 * Date: 2026-12-24
 * Task: Redesign Super Admin Tenants UI & full tenant grid data
 */

'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  Plus,
  RefreshCw,
  Clock,
  Search,
  CheckCircle2,
  ShieldOff,
  Crown,
  Store,
  User,
  Table2,
  LayoutGrid,
  X,
} from 'lucide-react';
import { useTranslation } from '@/components/common';
import { TenantStats } from './types';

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

interface TenantFilterBarProps {
  stats: TenantStats | null;
  loading: boolean;
  search: string;
  setSearch: (val: string) => void;
  filterTier: string;
  setFilterTier: (val: string) => void;
  filterStatus: string;
  setFilterStatus: (val: string) => void;
  viewMode: 'table' | 'grid';
  setViewMode: (mode: 'table' | 'grid') => void;
  onRefresh: () => void;
  onOpenCreateModal: () => void;
}

export function TenantFilterBar({
  stats,
  loading,
  search,
  setSearch,
  filterTier,
  setFilterTier,
  filterStatus,
  setFilterStatus,
  viewMode,
  setViewMode,
  onRefresh,
  onOpenCreateModal,
}: TenantFilterBarProps) {
  const { translateText } = useTranslation();

  const total = stats?.total ?? 0;
  const active = stats?.active ?? 0;
  const trial = stats?.trial ?? 0;
  const suspended = stats?.suspended ?? 0;
  const activeRate = total > 0 ? Math.round((active / total) * 100) : 0;

  const kpiCards = [
    {
      key: 'all',
      statusFilter: '',
      tierFilter: '',
      label: translateText('Total Clients'),
      value: total,
      sub: `${stats?.enterprise_org ?? 0} ${translateText('Enterprise')} · ${stats?.business_runner ?? 0} ${translateText('Biz Runner')}`,
      icon: Building2,
      gradient: 'from-blue-600 to-indigo-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.22),transparent_65%)]',
      pill: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
      ring: 'ring-blue-500/50 dark:ring-blue-400/50',
    },
    {
      key: 'active',
      statusFilter: 'active',
      tierFilter: '',
      label: translateText('Active'),
      value: active,
      sub: `${activeRate}% ${translateText('of total')}`,
      icon: CheckCircle2,
      gradient: 'from-emerald-500 to-teal-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_65%)]',
      pill: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
      ring: 'ring-emerald-500/50 dark:ring-emerald-400/50',
    },
    {
      key: 'trial',
      statusFilter: 'trial',
      tierFilter: '',
      label: translateText('On Trial'),
      value: trial,
      sub: translateText('14-Day Free Trials'),
      icon: Clock,
      gradient: 'from-violet-500 to-purple-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.22),transparent_65%)]',
      pill: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
      ring: 'ring-violet-500/50 dark:ring-violet-400/50',
    },
    {
      key: 'suspended',
      statusFilter: 'suspended',
      tierFilter: '',
      label: translateText('Suspended'),
      value: suspended,
      sub: suspended === 0 ? translateText('All Healthy') : translateText('Action Needed'),
      icon: ShieldOff,
      gradient: 'from-rose-500 to-pink-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(244,63,94,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(244,63,94,0.22),transparent_65%)]',
      pill: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
      ring: 'ring-rose-500/50 dark:ring-rose-400/50',
    },
  ];

  const tierChips = [
    {
      key: '',
      label: translateText('All Tiers'),
      count: total,
      icon: Building2,
    },
    {
      key: 'enterprise_org',
      label: translateText('Enterprise'),
      count: stats?.enterprise_org ?? 0,
      icon: Crown,
    },
    {
      key: 'business_runner',
      label: translateText('Biz Runner'),
      count: stats?.business_runner ?? 0,
      icon: Store,
    },
    {
      key: 'free_personal',
      label: translateText('Personal'),
      count: stats?.free_personal ?? 0,
      icon: User,
    },
  ];

  return (
    <div className="space-y-3 font-sans">
      {/* Compact Executive Header (no top colored accent strip) */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-[#111827] px-5 py-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.07),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_60%)]" />
        <div className="relative flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/25">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
                {translateText('Organizations')}
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                {total} {translateText('Tenants')}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed mt-0.5">
              {translateText(
                'Monitor client store organizations, view assigned workspace owners, edit quotas, and manage subscription tiers.'
              )}
            </p>
          </div>
        </div>

        <div className="relative flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-60"
            title={translateText('Refresh tenants')}
          >
            <RefreshCw className={`w-4 h-4 text-blue-600 dark:text-blue-400 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-blue-600/25 flex items-center gap-2 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{translateText('Register New Tenant')}</span>
          </button>
        </div>
      </motion.div>

      {/* 4 Sleek Compact Animated KPI Cards (~76px tall, no top colored strip) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          const isCurrent =
            (card.statusFilter && filterStatus === card.statusFilter) ||
            (!card.statusFilter && !filterStatus && !filterTier);

          return (
            <motion.button
              key={card.key}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: idx * 0.04 }}
              whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
              whileTap={{ scale: 0.99 }}
              onClick={() => {
                setFilterStatus(card.statusFilter);
                if (!card.statusFilter) setFilterTier('');
              }}
              className={`group relative overflow-hidden px-3.5 py-2.5 rounded-2xl border text-left bg-white dark:bg-[#111827] transition-shadow cursor-pointer select-none shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] ${
                isCurrent
                  ? `ring-2 ${card.ring} border-transparent`
                  : 'border-slate-200/80 dark:border-slate-800'
              }`}
            >
              <div className={`pointer-events-none absolute inset-0 ${card.glow}`} />
              <div className="relative flex items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                      {card.label}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 tabular-nums tracking-tight leading-none">
                      {loading && !stats ? '—' : <AnimatedCount value={card.value} />}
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

      {/* Unified Filter, Tier Chips, Search & View Mode Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-white dark:bg-[#111827] px-3.5 py-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {/* Left: Tier Quick Filter Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {tierChips.map((chip) => {
            const ChipIcon = chip.icon;
            const activeChip = filterTier === chip.key;
            return (
              <button
                key={chip.key || 'all-tiers'}
                type="button"
                onClick={() => setFilterTier(chip.key)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeChip
                    ? 'bg-blue-600 text-white shadow-xs shadow-blue-600/25'
                    : 'bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700/80'
                }`}
              >
                <ChipIcon className="w-3.5 h-3.5" />
                <span>{chip.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-md text-[10px] font-extrabold tabular-nums ${
                    activeChip
                      ? 'bg-white/20 text-white'
                      : 'bg-white dark:bg-slate-900/70 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right: Search + Status Filter + Table/Grid Switch */}
        <div className="flex flex-wrap items-center gap-2 flex-1 xl:justify-end">
          <div className="relative flex-1 min-w-[210px] max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={translateText('Search code (CB-...), store, company, owner, phone...')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onRefresh()}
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

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            aria-label={translateText('Status')}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs text-slate-700 dark:text-slate-200 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/40 cursor-pointer"
          >
            <option value="">{translateText('All Statuses')}</option>
            <option value="active">{translateText('Active')}</option>
            <option value="trial">{translateText('On Trial')}</option>
            <option value="suspended">{translateText('Suspended')}</option>
            <option value="expired">{translateText('Expired')}</option>
          </select>

          {/* Table / Grid View Mode Switcher */}
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70">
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
          </div>
        </div>
      </div>
    </div>
  );
}
