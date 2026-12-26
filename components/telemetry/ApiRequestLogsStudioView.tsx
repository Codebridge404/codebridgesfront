/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign API Traffic & Telemetry tab and RequestLogDetailModal to match unique.md
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Clock,
  AlertTriangle,
  Search,
  RefreshCw,
  Eye,
  Server,
  Terminal,
  Zap,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  getRequestLogsApi,
  getRequestLogStatsApi,
  ApiRequestLogItem,
  RequestLogStats,
} from '@/lib/api';
import { RequestLogDetailModal } from './RequestLogDetailModal';
import { TopSlowestEndpointsPanel } from './TopSlowestEndpointsPanel';
import { useTranslation } from '@/components/common';

export function ApiRequestLogsStudioView() {
  const { translateText } = useTranslation();
  const [logs, setLogs] = useState<ApiRequestLogItem[]>([]);
  const [stats, setStats] = useState<RequestLogStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<ApiRequestLogItem | null>(null);

  // Filters
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [method, setMethod] = useState<string>('ALL');
  const [statusCode, setStatusCode] = useState<string>('ALL');
  const [minDurationMs, setMinDurationMs] = useState<string>('0');
  const [search, setSearch] = useState<string>(() =>
    typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('search') || ''
  );

  const fetchStats = useCallback(async () => {
    try {
      const res = await getRequestLogStatsApi();
      if (res && res.status === 'success' && res.data) {
        setStats(res.data);
      }
    } catch (err) {
      console.warn('Failed to load telemetry stats:', err);
    }
  }, []);

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getRequestLogsApi({
        page,
        per_page: 25,
        method: method !== 'ALL' ? method : undefined,
        status_code: statusCode !== 'ALL' ? statusCode : undefined,
        min_duration_ms: Number(minDurationMs) > 0 ? Number(minDurationMs) : undefined,
        search: search.trim() ? search.trim() : undefined,
      });

      if (res && res.data) {
        setLogs(res.data);
        if (res.meta) {
          setTotalPages(res.meta.last_page || 1);
          setTotalCount(res.meta.total || 0);
        }
      }
    } catch (err) {
      console.warn('Failed to fetch request logs:', err);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [page, method, statusCode, minDurationMs, search]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleResetFilters = () => {
    setMethod('ALL');
    setStatusCode('ALL');
    setMinDurationMs('0');
    setSearch('');
    setPage(1);
  };

  const getMethodBadgeClass = (m: string) => {
    switch (m.toUpperCase()) {
      case 'GET':
        return 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-500/30';
      case 'POST':
        return 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30';
      case 'PUT':
      case 'PATCH':
        return 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-500/30';
      case 'DELETE':
        return 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-500/30';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700';
    }
  };

  const getStatusBadgeClass = (code: number) => {
    if (code >= 200 && code < 300) {
      return 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30';
    }
    if (code >= 300 && code < 400) {
      return 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-500/30';
    }
    if (code >= 400 && code < 500) {
      return 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-500/30';
    }
    return 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-500/30';
  };

  const errorCount = stats
    ? (stats.status_distribution['4xx'] || 0) + (stats.status_distribution['5xx'] || 0)
    : 0;

  const kpiCards = [
    {
      key: 'total-traffic',
      label: translateText('Total API Traffic'),
      value: stats?.total_requests?.toLocaleString() ?? '—',
      subtext: translateText('Logged gateway requests'),
      icon: Zap,
      valueClass: 'text-slate-900 dark:text-slate-50',
      badgeClass: 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-500/25',
      glowClass: 'bg-blue-500',
    },
    {
      key: 'avg-latency',
      label: translateText('Average Latency'),
      value: stats?.avg_duration_ms ? `${stats.avg_duration_ms} ms` : '—',
      subtext: translateText('Mean execution duration'),
      icon: Clock,
      valueClass: 'text-slate-900 dark:text-slate-50 font-mono',
      badgeClass: 'bg-gradient-to-br from-sky-500 to-cyan-600 text-white shadow-sm shadow-sky-500/25',
      glowClass: 'bg-sky-500',
    },
    {
      key: 'slow-requests',
      label: translateText('Slow Requests (>500ms)'),
      value: stats?.slow_requests_count?.toLocaleString() ?? '0',
      subtext: translateText('High latency bottlenecks'),
      icon: AlertTriangle,
      valueClass: 'text-amber-700 dark:text-amber-400 font-mono',
      badgeClass: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-500/25',
      glowClass: 'bg-amber-500',
    },
    {
      key: 'error-responses',
      label: translateText('Error Responses (4xx/5xx)'),
      value: errorCount.toLocaleString(),
      subtext:
        stats && stats.total_requests > 0
          ? `${((errorCount / stats.total_requests) * 100).toFixed(1)}% ${translateText('error rate')}`
          : translateText('Zero errors logged'),
      icon: Server,
      valueClass: 'text-rose-700 dark:text-rose-400 font-mono',
      badgeClass: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-sm shadow-rose-500/25',
      glowClass: 'bg-rose-500',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Horizontal KPI Ribbon (unique.md Standard) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {kpiCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.key}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.25,
                delay: index * 0.04,
                type: 'spring',
                stiffness: 380,
                damping: 26,
              }}
              whileHover={{ y: -3 }}
              className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between gap-3 group transition-shadow duration-200 hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
            >
              {/* Subtle Semantic Radial Corner Glow */}
              <div
                className={`pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full blur-2xl opacity-15 dark:opacity-20 transition-opacity duration-300 group-hover:opacity-25 ${card.glowClass}`}
              />

              <div className="min-w-0 relative z-10">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                  {card.label}
                </p>
                <h3 className={`text-lg font-black tabular-nums leading-tight mt-0.5 truncate ${card.valueClass}`}>
                  {card.value}
                </h3>
                <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 mt-0.5 truncate">
                  {card.subtext}
                </p>
              </div>

              <div
                className={`relative z-10 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3 ${card.badgeClass}`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Top Slowest Endpoints Dashboard Panel */}
      <TopSlowestEndpointsPanel />

      {/* Filter Toolbar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={translateText(
                'Search by endpoint path, client IP, request ID, or error message...'
              )}
              className="w-full pl-9.5 pr-4 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 focus:bg-white dark:focus:bg-slate-900 focus:border-brand focus:ring-2 focus:ring-brand/15 transition-all outline-hidden font-medium text-slate-900 dark:text-slate-50 placeholder:text-slate-400 dark:placeholder:text-slate-500"
            />
          </div>

          {/* Min Latency Dropdown & Refresh */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider shrink-0">
              {translateText('Min Latency')}:
            </span>
            <select
              value={minDurationMs}
              onChange={(e) => {
                setMinDurationMs(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 focus:bg-white dark:focus:bg-slate-900 focus:border-brand focus:ring-2 focus:ring-brand/15 text-slate-800 dark:text-slate-100 font-semibold cursor-pointer outline-hidden transition-all"
            >
              <option value="0">{translateText('All Latencies')}</option>
              <option value="100">{translateText('> 100 ms')}</option>
              <option value="250">{translateText('> 250 ms')}</option>
              <option value="500">{translateText('> 500 ms (Slow)')}</option>
              <option value="1000">{translateText('> 1,000 ms (Critical)')}</option>
            </select>

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                fetchStats();
                fetchLogs();
              }}
              className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
              title={translateText('Refresh telemetry')}
              aria-label={translateText('Refresh telemetry')}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </motion.button>
          </div>
        </div>

        {/* Filter Pills: Method & Status */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mr-1">
              {translateText('Method')}:
            </span>
            {['ALL', 'GET', 'POST', 'PUT', 'DELETE'].map((m) => (
              <motion.button
                key={m}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setMethod(m);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                  method === m
                    ? 'bg-brand text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 text-slate-600 dark:text-slate-300'
                }`}
              >
                {m === 'ALL' ? translateText('ALL') : m}
              </motion.button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mr-1">
              {translateText('Status')}:
            </span>
            {[
              { label: 'ALL', val: 'ALL' },
              { label: '2xx (Success)', val: '2xx' },
              { label: '4xx (Client Error)', val: '4xx' },
              { label: '5xx (Server Error)', val: '5xx' },
            ].map((s) => (
              <motion.button
                key={s.val}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setStatusCode(s.val);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                  statusCode === s.val
                    ? 'bg-brand text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 text-slate-600 dark:text-slate-300'
                }`}
              >
                {translateText(s.label)}
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {/* Telemetry Table */}
      <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">{translateText('Method & Status')}</th>
                <th className="py-3 px-4">{translateText('Endpoint Path')}</th>
                <th className="py-3 px-4">{translateText('Duration')}</th>
                <th className="py-3 px-4">{translateText('Caller / IP')}</th>
                <th className="py-3 px-4">{translateText('Timestamp')}</th>
                <th className="py-3 px-4 text-right">{translateText('Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              {loading && logs.length === 0 ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-4 px-4">
                      <div className="h-5 w-20 bg-slate-200 dark:bg-slate-800 rounded-md" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 w-48 bg-slate-200 dark:bg-slate-800 rounded-md" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 w-16 bg-slate-200 dark:bg-slate-800 rounded-md" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded-md" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded-md" />
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="h-6 w-6 bg-slate-200 dark:bg-slate-800 rounded-md ml-auto" />
                    </td>
                  </tr>
                ))
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 dark:text-slate-500">
                    <Terminal className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                    <p className="font-bold text-slate-700 dark:text-slate-200">
                      {translateText('No request logs match your filters')}
                    </p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                      {translateText(
                        'Try clearing search parameters or adjusting status code filters.'
                      )}
                    </p>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={handleResetFilters}
                      className="mt-3 px-3.5 py-1.5 rounded-xl text-[10px] font-bold bg-brand text-white shadow-xs hover:bg-brand-hover transition-all cursor-pointer"
                    >
                      {translateText('Reset All Filters')}
                    </motion.button>
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const isSlow = log.duration_ms >= 500;
                  return (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase border ${getMethodBadgeClass(
                              log.method
                            )}`}
                          >
                            {log.method}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-black font-mono tabular-nums border ${getStatusBadgeClass(
                              log.status_code
                            )}`}
                          >
                            {log.status_code}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono">
                        <div className="max-w-xs sm:max-w-md truncate">
                          <span className="font-bold text-slate-900 dark:text-slate-100 text-xs">
                            {log.path}
                          </span>
                          {log.route_name && (
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                              {log.route_name}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono font-bold tabular-nums">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] ${
                            isSlow
                              ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/30'
                              : log.duration_ms > 200
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {isSlow && (
                            <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                          )}
                          {log.duration_ms} ms
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-800 dark:text-slate-200 text-xs truncate">
                          {log.user_name ||
                            (log.user_id
                              ? `${translateText('User')} #${log.user_id}`
                              : translateText('Guest'))}
                        </p>
                        <p className="text-[10px] font-mono text-slate-400 dark:text-slate-500 truncate">
                          {log.ip_address}
                        </p>
                      </td>

                      <td className="py-3 px-4 text-[10px] text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">
                        {new Date(log.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}{' '}
                        <span className="text-slate-400 dark:text-slate-500 text-3xs block">
                          {new Date(log.created_at).toLocaleDateString()}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedLog(log);
                          }}
                          className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-brand dark:hover:text-blue-400 hover:bg-brand/10 dark:hover:bg-blue-500/15 rounded-lg transition-all cursor-pointer"
                          title={translateText('Inspect Request')}
                          aria-label={translateText('Inspect Request')}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              {translateText('Showing page')}{' '}
              <strong className="text-slate-900 dark:text-slate-100 tabular-nums">{page}</strong>{' '}
              {translateText('of')}{' '}
              <strong className="text-slate-900 dark:text-slate-100 tabular-nums">
                {totalPages}
              </strong>{' '}
              (<span className="tabular-nums">{totalCount}</span> {translateText('total logs')})
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label={translateText('Previous page')}
                title={translateText('Previous page')}
                className="p-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label={translateText('Next page')}
                title={translateText('Next page')}
                className="p-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Forensic Inspection Modal */}
      <RequestLogDetailModal
        log={selectedLog}
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
      />
    </div>
  );
}
