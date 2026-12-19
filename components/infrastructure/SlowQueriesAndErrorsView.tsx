/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: SuperAdmin Frontend Part B - FE #40 Slow Query & 5xx Error Log Explorer
 */

'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Activity,
  AlertTriangle,
  Search,
  RefreshCw,
  Loader2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { useTranslation } from '@/components/common';
import {
  SlowQuerySummary,
  getSlowQueriesTelemetryApi,
  getErrorLogsTelemetryApi,
} from '@/lib/api/superAdminSuite';

type TelemetryMode = 'slow' | 'errors';

function getMethodBadgeClass(method: string): string {
  const m = method.toUpperCase();
  if (m === 'GET') return 'bg-sky-50 text-sky-700 border-sky-200';
  if (m === 'POST') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (m === 'PUT' || m === 'PATCH') return 'bg-amber-50 text-amber-700 border-amber-200';
  if (m === 'DELETE') return 'bg-rose-50 text-rose-700 border-rose-200';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

function getStatusCodeBadgeClass(code: number): string {
  if (code >= 500) return 'bg-rose-50 text-rose-700 border-rose-200';
  if (code >= 400) return 'bg-amber-50 text-amber-700 border-amber-200';
  if (code >= 300) return 'bg-sky-50 text-sky-700 border-sky-200';
  return 'bg-emerald-50 text-emerald-700 border-emerald-200';
}

export function SlowQueriesAndErrorsView() {
  const { translateText } = useTranslation();

  const [mode, setMode] = useState<TelemetryMode>('slow');
  const [minMsDraft, setMinMsDraft] = useState('100');
  const [minMs, setMinMs] = useState(100);
  const [pathDraft, setPathDraft] = useState('');
  const [debouncedPath, setDebouncedPath] = useState('');

  const [summary, setSummary] = useState<SlowQuerySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Debounce path search by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedPath(pathDraft.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [pathDraft]);

  const commitMinMs = useCallback((raw: string) => {
    const parsed = Number.parseInt(raw, 10);
    const clamped = Number.isFinite(parsed) ? Math.max(50, parsed) : 100;
    setMinMs(clamped);
    setMinMsDraft(String(clamped));
  }, []);

  const fetchLogs = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError('');
    try {
      const res =
        mode === 'slow'
          ? await getSlowQueriesTelemetryApi({
              min_ms: minMs,
              limit: 100,
              path: debouncedPath || undefined,
            })
          : await getErrorLogsTelemetryApi({
              limit: 100,
              path: debouncedPath || undefined,
            });
      if (!mountedRef.current || reqId !== requestIdRef.current) return;
      setSummary(res?.data ?? null);
    } catch (err: unknown) {
      if (!mountedRef.current || reqId !== requestIdRef.current) return;
      setSummary(null);
      setError(
        err instanceof Error
          ? err.message
          : translateText('Failed to load telemetry logs.')
      );
    } finally {
      if (mountedRef.current && reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [mode, minMs, debouncedPath, translateText]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const byRoute = summary?.by_route ?? [];
  const items = summary?.items ?? [];

  return (
    <div className="space-y-3.5 font-sans">
      {/* Controls Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Mode Toggle */}
          <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/80 gap-1">
            <button
              type="button"
              onClick={() => setMode('slow')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'slow'
                  ? 'bg-white text-brand shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{translateText('Slow Queries (>100ms)')}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('errors')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'errors'
                  ? 'bg-white text-rose-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{translateText('5xx Error Logs')}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={fetchLogs}
            disabled={loading}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{translateText('Refresh')}</span>
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={pathDraft}
              onChange={(e) => setPathDraft(e.target.value)}
              placeholder={translateText('Filter by endpoint path (e.g. /api/v1/pos)...')}
              aria-label={translateText('Filter by endpoint path')}
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
          </div>

          {mode === 'slow' && (
            <div className="flex items-center gap-2 shrink-0">
              <label
                htmlFor="slow-query-min-ms"
                className="text-xs font-bold text-slate-600 whitespace-nowrap"
              >
                {translateText('Min Threshold (ms)')}
              </label>
              <input
                id="slow-query-min-ms"
                type="number"
                min={50}
                step={10}
                value={minMsDraft}
                onChange={(e) => setMinMsDraft(e.target.value)}
                onBlur={(e) => commitMinMs(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitMinMs(minMsDraft);
                  }
                }}
                className="w-24 px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand/40"
              />
            </div>
          )}
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="break-words">{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchLogs}
            className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-bold text-[11px] hover:bg-rose-100 cursor-pointer shrink-0"
          >
            {translateText('Retry')}
          </button>
        </div>
      )}

      {/* Top Aggregated Endpoints Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-brand" />
            <h2 className="text-sm font-black text-slate-900">
              {mode === 'slow'
                ? translateText('Top Slowest Endpoints')
                : translateText('Top Failing Endpoints')}
            </h2>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono">
              {byRoute.length}
            </span>
          </div>
          {mode === 'slow' && summary?.threshold_ms !== undefined && (
            <span className="text-[11px] font-mono font-bold text-slate-500">
              {translateText('Threshold')}: ≥ {summary.threshold_ms}ms
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <th className="px-4 py-2.5">{translateText('Method')}</th>
                <th className="px-4 py-2.5">{translateText('Path')}</th>
                <th className="px-4 py-2.5 text-right">{translateText('Count')}</th>
                <th className="px-4 py-2.5 text-right">{translateText('Avg (ms)')}</th>
                <th className="px-4 py-2.5 text-right">{translateText('Max (ms)')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400 font-semibold">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-brand" />
                      <span>{translateText('Loading endpoint summary...')}</span>
                    </div>
                  </td>
                </tr>
              ) : byRoute.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400 font-semibold">
                    {translateText('No endpoints match the current filter.')}
                  </td>
                </tr>
              ) : (
                byRoute.map((route) => (
                  <tr key={`${route.method}-${route.path}`} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border font-mono ${getMethodBadgeClass(
                          route.method
                        )}`}
                      >
                        {route.method}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-800 break-all">
                      {route.path}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-900">
                      {route.count}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-700">
                      {Math.round(route.avg_ms)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-rose-600">
                      {Math.round(route.max_ms)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Trace Logs Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
          <h2 className="text-sm font-black text-slate-900">
            {translateText('Live Trace Records')}
          </h2>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono">
            {items.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <th className="px-4 py-2.5">{translateText('Method')}</th>
                <th className="px-4 py-2.5">{translateText('Path')}</th>
                <th className="px-4 py-2.5">{translateText('Status')}</th>
                <th className="px-4 py-2.5 text-right">{translateText('Duration')}</th>
                <th className="px-4 py-2.5">{translateText('Request ID')}</th>
                <th className="px-4 py-2.5">{translateText('Tenant ID')}</th>
                <th className="px-4 py-2.5">{translateText('Timestamp')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400 font-semibold">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-brand" />
                      <span>{translateText('Loading trace logs...')}</span>
                    </div>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400 font-semibold">
                    {mode === 'slow'
                      ? translateText('No slow queries detected above this threshold.')
                      : translateText('No 5xx server errors recorded.')}
                  </td>
                </tr>
              ) : (
                items.map((row, idx) => (
                  <tr
                    key={row.id ?? `${row.request_id ?? 'req'}-${row.created_at}-${idx}`}
                    className="hover:bg-slate-50/70"
                  >
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border font-mono ${getMethodBadgeClass(
                          row.method
                        )}`}
                      >
                        {row.method}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-800 break-all max-w-xs">
                      {row.path}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border font-mono ${getStatusCodeBadgeClass(
                          row.status_code
                        )}`}
                      >
                        {row.status_code}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-800 whitespace-nowrap">
                      {Math.round(row.duration_ms)} ms
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500 max-w-[160px] truncate" title={row.request_id || undefined}>
                      {row.request_id || '—'}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">
                      {row.tenant_id !== null && row.tenant_id !== undefined ? row.tenant_id : '—'}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {row.created_at ? new Date(row.created_at).toLocaleString() : '—'}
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
