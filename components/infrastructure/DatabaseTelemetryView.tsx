/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Infrastructure view to match unique.md
 */

'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Database,
  HardDrive,
  Activity,
  Search,
  RefreshCw,
  X,
  Server,
  Layers,
  Users,
  Building2,
  Store,
  ShieldCheck,
  ShoppingBag,
  Receipt,
} from 'lucide-react';
import { TelemetryData } from '@/lib/api';
import { useTranslation } from '@/components/common';

interface DatabaseTelemetryViewProps {
  telemetry: TelemetryData | null;
  refreshing: boolean;
  onRefresh: () => void;
}

export function DatabaseTelemetryView({
  telemetry,
  refreshing,
  onRefresh,
}: DatabaseTelemetryViewProps) {
  const { translateText } = useTranslation();
  const [selectedDb, setSelectedDb] = useState<'auth' | 'operations'>('auth');
  const [search, setSearch] = useState('');

  const authDb = telemetry?.authDb;
  const opsDb = telemetry?.operationsDb;

  const currentDb = selectedDb === 'auth' ? authDb : opsDb;
  const tables = currentDb?.tables ?? [];
  const filteredTables = tables.filter((t) =>
    t.name.toLowerCase().includes(search.toLowerCase())
  );

  const totalRows = tables.reduce((acc, curr) => acc + curr.rows, 0);

  const counts = telemetry?.entityCounts || {
    tenants: 0,
    users: 0,
    outlets: 0,
    roles: 0,
    meetings: 0,
    audit_logs: 0,
  };

  const queue = telemetry?.queueMetrics || {
    auth_pending_jobs: 0,
    auth_failed_jobs: 0,
    ops_pending_jobs: 0,
    ops_failed_jobs: 0,
  };

  const dbStats = [
    {
      label: translateText('Database Instance'),
      value:
        currentDb?.name ||
        (selectedDb === 'auth' ? 'codebridge_auth' : 'codebridge_operations'),
      unit: '',
      sub: currentDb?.version || '—',
      subClass: 'text-slate-500 dark:text-slate-400 font-mono',
      icon: Database,
      gradient: 'from-blue-600 to-indigo-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.22),transparent_65%)]',
    },
    {
      label: translateText('Storage Footprint'),
      value: currentDb?.sizeMb != null ? `${currentDb.sizeMb}` : '—',
      unit: currentDb?.sizeMb != null ? 'MB' : '',
      sub: `${tables.length} ${translateText('Tables Analyzed')}`,
      subClass: 'text-emerald-600 dark:text-emerald-400',
      icon: HardDrive,
      gradient: 'from-emerald-500 to-teal-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_65%)]',
    },
    {
      label: translateText('Pool & Threads'),
      value: currentDb?.threadsConnected != null ? `${currentDb.threadsConnected}` : '—',
      unit: currentDb?.threadsConnected != null ? translateText('Threads') : '',
      sub: `${translateText('Ping')}: ${
        currentDb?.latency != null ? `${Math.round(currentDb.latency)} ms` : '—'
      }`,
      subClass: 'text-violet-600 dark:text-violet-400',
      icon: Activity,
      gradient: 'from-violet-600 to-purple-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(124,58,237,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.22),transparent_65%)]',
    },
    {
      label: translateText('Queue Jobs'),
      value: `${queue.auth_pending_jobs + queue.ops_pending_jobs}`,
      unit: translateText('Pending'),
      sub: `${translateText('Failed')}: ${queue.auth_failed_jobs + queue.ops_failed_jobs} • ${
        telemetry?.redisMemory || '—'
      }`,
      subClass: 'text-sky-600 dark:text-sky-400',
      icon: Layers,
      gradient: 'from-sky-500 to-cyan-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(14,165,233,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.22),transparent_65%)]',
    },
  ];

  return (
    <div className="space-y-3.5 w-full">
      {/* 1. Database Selector & Master Cluster Status */}
      <div className="bg-white dark:bg-[#111827] px-4 py-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setSelectedDb('auth')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              selectedDb === 'auth'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>{translateText('Auth DB')} (codebridge_auth)</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-black tabular-nums ${
                selectedDb === 'auth'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {authDb?.sizeMb ?? 0} MB
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedDb('operations')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              selectedDb === 'operations'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>{translateText('Operations DB')} (codebridge_operations)</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-black tabular-nums ${
                selectedDb === 'operations'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {opsDb?.sizeMb ?? 0} MB
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>
            {translateText('Both Clusters Online')} (
            {Number(((authDb?.sizeMb ?? 0) + (opsDb?.sizeMb ?? 0)).toFixed(2))} MB{' '}
            {translateText('total')})
          </span>
        </div>
      </div>

      {/* 2. Compact Animated Database Overview KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {dbStats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: idx * 0.04 }}
              whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
              className="group relative overflow-hidden bg-white dark:bg-[#111827] px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] transition-shadow flex items-center justify-between gap-2.5 select-none"
            >
              <div className={`pointer-events-none absolute inset-0 ${stat.glow}`} />
              <div className="relative min-w-0 flex-1">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                  {stat.label}
                </p>
                <p className="font-black text-slate-900 dark:text-slate-50 text-lg tabular-nums leading-snug truncate">
                  {stat.value}
                  {stat.unit ? (
                    <span className="ml-1 text-xs font-semibold text-slate-400 dark:text-slate-500">
                      {stat.unit}
                    </span>
                  ) : null}
                </p>
                <p className={`text-[10px] font-semibold truncate ${stat.subClass}`}>
                  {stat.sub}
                </p>
              </div>
              <div
                className={`relative w-8 h-8 rounded-xl bg-gradient-to-br ${stat.gradient} text-white flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* 3. Cross-Microservice Real Entity Counts Telemetry Card */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 space-y-3">
        <h3 className="font-black text-slate-900 dark:text-slate-50 text-xs sm:text-sm tracking-tight flex items-center gap-2 flex-wrap">
          <Server className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>{translateText('Cross-Microservice Dynamic Entity Registry')}</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-500/30">
            {translateText('Live MySQL Counts')}
          </span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
          <div className="px-3 py-2 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-0.5">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Building2 className="w-3 h-3 text-blue-600 dark:text-blue-400" />{' '}
              {translateText('Tenants')}
            </span>
            <p className="text-base font-black text-slate-900 dark:text-slate-50 tabular-nums">
              {counts.tenants ?? 0}
            </p>
            <p className="text-[9px] text-slate-400 dark:text-slate-500">auth-service</p>
          </div>

          <div className="px-3 py-2 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-0.5">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Users className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />{' '}
              {translateText('Users')}
            </span>
            <p className="text-base font-black text-slate-900 dark:text-slate-50 tabular-nums">
              {counts.users ?? 0}
            </p>
            <p className="text-[9px] text-slate-400 dark:text-slate-500">auth-service</p>
          </div>

          <div className="px-3 py-2 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-0.5">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Store className="w-3 h-3 text-violet-600 dark:text-violet-400" />{' '}
              {translateText('Outlets')}
            </span>
            <p className="text-base font-black text-slate-900 dark:text-slate-50 tabular-nums">
              {counts.outlets ?? 0}
            </p>
            <p className="text-[9px] text-slate-400 dark:text-slate-500">auth-service</p>
          </div>

          <div className="px-3 py-2 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-0.5">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <ShoppingBag className="w-3 h-3 text-amber-600 dark:text-amber-400" />{' '}
              {translateText('Products')}
            </span>
            <p className="text-base font-black text-slate-900 dark:text-slate-50 tabular-nums">
              {counts.products ?? 0}
            </p>
            <p className="text-[9px] text-slate-400 dark:text-slate-500">operations-service</p>
          </div>

          <div className="px-3 py-2 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-0.5">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Receipt className="w-3 h-3 text-rose-600 dark:text-rose-400" />{' '}
              {translateText('Sales Orders')}
            </span>
            <p className="text-base font-black text-slate-900 dark:text-slate-50 tabular-nums">
              {counts.sales ?? 0}
            </p>
            <p className="text-[9px] text-slate-400 dark:text-slate-500">operations-service</p>
          </div>

          <div className="px-3 py-2 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-0.5">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-sky-600 dark:text-sky-400" />{' '}
              {translateText('Audit Logs')}
            </span>
            <p className="text-base font-black text-slate-900 dark:text-slate-50 tabular-nums">
              {counts.audit_logs ?? 0}
            </p>
            <p className="text-[9px] text-slate-400 dark:text-slate-500">auth-service</p>
          </div>
        </div>
      </div>

      {/* 4. Live Table Schema Breakdown Card */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 space-y-3">
        {/* Table Search & Controls Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h3 className="font-black text-slate-900 dark:text-slate-50 text-xs sm:text-sm tracking-tight flex items-center gap-2 flex-wrap">
              <Database className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>
                {selectedDb === 'auth'
                  ? `${translateText('Auth Service Schema')} (codebridge_auth)`
                  : `${translateText('Operations Service Schema')} (codebridge_operations)`}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-500/30">
                {tables.length} {translateText('Tables')} &bull; {totalRows.toLocaleString()}{' '}
                {translateText('Rows')}
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              {translateText(
                'Live physical storage allocation per table in MySQL information schema.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative min-w-[200px] sm:min-w-[220px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={translateText('Filter table name...')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80 transition-all cursor-pointer active:scale-95 disabled:opacity-60"
              title={translateText('Refresh Schema')}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-blue-600 dark:text-blue-400 ${
                  refreshing ? 'animate-spin' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* Tables List */}
        <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="px-4 py-2.5">{translateText('Table Name')}</th>
                <th className="px-4 py-2.5">{translateText('Estimated Rows')}</th>
                <th className="px-4 py-2.5">{translateText('Storage Allocation')}</th>
                <th className="px-4 py-2.5 text-right">{translateText('Last Updated')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-medium text-slate-700 dark:text-slate-300">
              {filteredTables.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-8 text-center text-xs text-slate-400 dark:text-slate-500 font-semibold"
                  >
                    {translateText('No tables matched your filter.')}
                  </td>
                </tr>
              ) : (
                filteredTables.map((t) => (
                  <tr
                    key={t.name}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="px-4 py-2.5 font-mono font-bold text-slate-900 dark:text-slate-100">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-[11px]">
                        {t.name}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums">
                      <span className="font-extrabold text-slate-900 dark:text-slate-50">
                        {t.rows.toLocaleString()}
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 ml-1">
                        {translateText('rows')}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums">
                      <span className="font-bold text-blue-600 dark:text-blue-400">
                        {t.size_kb}
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 ml-1">
                        KB
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                      {t.updated_at
                        ? new Date(t.updated_at).toLocaleString()
                        : translateText('Active')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
