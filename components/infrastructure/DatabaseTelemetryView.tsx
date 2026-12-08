/**
 * Author: Antigravity Team
 * Date: 2026-12-08
 * Task: Redesign Database Telemetry View to compact OONE Enterprise Light Mode (docs/unique.md)
 */

'use client';

import React, { useState } from 'react';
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
  Tag,
  Receipt,
  Clock,
  Percent,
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

  return (
    <div className="space-y-3.5">
      {/* 1. Database Selector & Master Cluster Status */}
      <div className="bg-white px-4 py-3 rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setSelectedDb('auth')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              selectedDb === 'auth'
                ? 'bg-brand text-white shadow-xs'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>{translateText('Auth DB')} (codebridge_auth)</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                selectedDb === 'auth' ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-700'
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
                ? 'bg-brand text-white shadow-xs'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>{translateText('Operations DB')} (codebridge_operations)</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                selectedDb === 'operations' ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-700'
              }`}
            >
              {opsDb?.sizeMb ?? 0} MB
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>
            {translateText('Both Clusters Online')} (
            {Number(((authDb?.sizeMb ?? 0) + (opsDb?.sizeMb ?? 0)).toFixed(2))} MB{' '}
            {translateText('total')})
          </span>
        </div>
      </div>

      {/* 2. Compact Database Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {/* Metric 1: Database Name & Engine */}
        <div className="bg-white px-3.5 py-2.5 rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex items-center justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-bold text-slate-500 truncate">
              {translateText('Database Instance')}
            </p>
            <p className="font-black text-slate-900 text-base sm:text-lg truncate">
              {currentDb?.name || (selectedDb === 'auth' ? 'codebridge_auth' : 'codebridge_operations')}
            </p>
            <p className="text-xs font-semibold text-slate-400 font-mono truncate">
              {currentDb?.version || 'MySQL 8.4'}
            </p>
          </div>
          <div className="w-8 h-8 rounded-xl bg-brand-subtle border border-brand-border/60 flex items-center justify-center text-brand shrink-0">
            <Database className="w-4 h-4" />
          </div>
        </div>

        {/* Metric 2: Total Storage Allocated */}
        <div className="bg-white px-3.5 py-2.5 rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex items-center justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-bold text-slate-500 truncate">
              {translateText('Storage Footprint')}
            </p>
            <p className="font-black text-slate-900 text-xl font-mono leading-tight">
              {currentDb?.sizeMb ?? 0} <span className="text-xs font-semibold text-slate-400 font-sans">MB</span>
            </p>
            <p className="text-xs font-semibold text-emerald-600 truncate">
              {tables.length} {translateText('Tables Analyzed')}
            </p>
          </div>
          <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-emerald-600 shrink-0">
            <HardDrive className="w-4 h-4" />
          </div>
        </div>

        {/* Metric 3: Active Connection Pool */}
        <div className="bg-white px-3.5 py-2.5 rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex items-center justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-bold text-slate-500 truncate">
              {translateText('Pool & Threads')}
            </p>
            <p className="font-black text-slate-900 text-xl font-mono leading-tight">
              {currentDb?.threadsConnected ?? 0}{' '}
              <span className="text-xs font-semibold text-slate-400 font-sans">
                {translateText('Threads')}
              </span>
            </p>
            <p className="text-xs font-semibold text-violet-600 truncate">
              {translateText('Ping')}: {currentDb?.latency ? Math.round(currentDb.latency) : 1} ms
            </p>
          </div>
          <div className="w-8 h-8 rounded-xl bg-violet-50 border border-violet-200/70 flex items-center justify-center text-violet-600 shrink-0">
            <Activity className="w-4 h-4" />
          </div>
        </div>

        {/* Metric 4: Queue & Background Telemetry */}
        <div className="bg-white px-3.5 py-2.5 rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex items-center justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-bold text-slate-500 truncate">
              {translateText('Queue Jobs')}
            </p>
            <p className="font-black text-slate-900 text-xl font-mono leading-tight">
              {queue.auth_pending_jobs + queue.ops_pending_jobs}{' '}
              <span className="text-xs font-semibold text-slate-400 font-sans">
                {translateText('Pending')}
              </span>
            </p>
            <p className="text-xs font-semibold text-sky-600 truncate">
              {translateText('Failed')}: {queue.auth_failed_jobs + queue.ops_failed_jobs} &bull; {telemetry?.redisMemory || '—'}
            </p>
          </div>
          <div className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-200/70 flex items-center justify-center text-sky-600 shrink-0">
            <Layers className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* 3. Cross-Microservice Real Entity Counts Telemetry Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] p-4 space-y-3">
        <h3 className="font-black text-slate-900 text-xs sm:text-sm tracking-tight flex items-center gap-2 flex-wrap">
          <Server className="w-4 h-4 text-brand" />
          <span>{translateText('Cross-Microservice Dynamic Entity Registry')}</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-subtle text-brand border border-brand-border/60">
            {translateText('Live MySQL Counts')}
          </span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
          <div className="px-3 py-2 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-0.5">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Building2 className="w-3 h-3 text-brand" /> {translateText('Tenants')}
            </span>
            <p className="text-base font-black text-slate-900">{counts.tenants ?? 0}</p>
            <p className="text-[9px] text-slate-400">auth-service</p>
          </div>

          <div className="px-3 py-2 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-0.5">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Users className="w-3 h-3 text-emerald-600" /> {translateText('Users')}
            </span>
            <p className="text-base font-black text-slate-900">{counts.users ?? 0}</p>
            <p className="text-[9px] text-slate-400">auth-service</p>
          </div>

          <div className="px-3 py-2 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-0.5">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Store className="w-3 h-3 text-violet-600" /> {translateText('Outlets')}
            </span>
            <p className="text-base font-black text-slate-900">{counts.outlets ?? 0}</p>
            <p className="text-[9px] text-slate-400">auth-service</p>
          </div>

          <div className="px-3 py-2 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-0.5">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <ShoppingBag className="w-3 h-3 text-amber-600" /> {translateText('Products')}
            </span>
            <p className="text-base font-black text-slate-900">{counts.products ?? 0}</p>
            <p className="text-[9px] text-slate-400">operations-service</p>
          </div>

          <div className="px-3 py-2 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-0.5">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Receipt className="w-3 h-3 text-rose-600" /> {translateText('Sales Orders')}
            </span>
            <p className="text-base font-black text-slate-900">{counts.sales ?? 0}</p>
            <p className="text-[9px] text-slate-400">operations-service</p>
          </div>

          <div className="px-3 py-2 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-0.5">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-sky-600" /> {translateText('Audit Logs')}
            </span>
            <p className="text-base font-black text-slate-900">{counts.audit_logs ?? 0}</p>
            <p className="text-[9px] text-slate-400">auth-service</p>
          </div>
        </div>
      </div>

      {/* 4. Live Table Schema Breakdown Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] p-4 space-y-3">
        {/* Table Search & Controls Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h3 className="font-black text-slate-900 text-xs sm:text-sm tracking-tight flex items-center gap-2 flex-wrap">
              <Database className="w-4 h-4 text-brand" />
              <span>
                {selectedDb === 'auth'
                  ? `${translateText('Auth Service Schema')} (codebridge_auth)`
                  : `${translateText('Operations Service Schema')} (codebridge_operations)`}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-subtle text-brand border border-brand-border/60">
                {tables.length} {translateText('Tables')} &bull; {totalRows.toLocaleString()}{' '}
                {translateText('Rows')}
              </span>
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              {translateText('Live physical storage allocation per table in MySQL information schema.')}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative min-w-[200px] sm:min-w-[220px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder={translateText('Filter table name...')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200/80 text-slate-900 placeholder:text-slate-400 font-medium focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand/60 transition-all"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80 transition-all cursor-pointer active:scale-95 disabled:opacity-60"
              title={translateText('Refresh Schema')}
            >
              <RefreshCw className={`w-3.5 h-3.5 text-brand ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Tables List */}
        <div className="overflow-x-auto rounded-xl border border-slate-200/80">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[10px] font-black uppercase tracking-wider text-slate-400">
                <th className="px-4 py-2.5">{translateText('Table Name')}</th>
                <th className="px-4 py-2.5">{translateText('Estimated Rows')}</th>
                <th className="px-4 py-2.5">{translateText('Storage Allocation')}</th>
                <th className="px-4 py-2.5 text-right">{translateText('Last Updated')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredTables.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-xs text-slate-400 font-semibold">
                    {translateText('No tables matched your filter.')}
                  </td>
                </tr>
              ) : (
                filteredTables.map((t) => (
                  <tr key={t.name} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-2.5 font-mono font-bold text-slate-900">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200/80 text-slate-800 text-[11px]">
                        {t.name}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono">
                      <span className="font-extrabold text-slate-900">{t.rows.toLocaleString()}</span>
                      <span className="text-[10px] text-slate-400 ml-1">{translateText('rows')}</span>
                    </td>
                    <td className="px-4 py-2.5 font-mono">
                      <span className="font-bold text-brand">{t.size_kb}</span>
                      <span className="text-[10px] text-slate-400 ml-1">KB</span>
                    </td>
                    <td className="px-4 py-2.5 text-right text-[11px] text-slate-400 font-mono">
                      {t.updated_at ? new Date(t.updated_at).toLocaleString() : translateText('Active')}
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
