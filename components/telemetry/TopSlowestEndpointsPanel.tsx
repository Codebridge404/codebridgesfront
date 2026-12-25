'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Clock, RefreshCw, Server } from 'lucide-react';
import { getSlowQueriesApi, SlowEndpointMetric } from '@/lib/api';
import { useTranslation } from '@/components/common';

function formatLatencyMs(value: unknown): string {
  const num = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  if (!Number.isFinite(num) || num <= 0) {
    return 'N/A';
  }
  return `${Math.round(num).toLocaleString()} ms`;
}

function formatCount(value: unknown): string {
  const num = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  if (!Number.isFinite(num) || num < 0) {
    return 'N/A';
  }
  return Math.trunc(num).toLocaleString();
}

function getLatencySeverityClass(value: unknown): string {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    return 'bg-slate-100 text-slate-500 border-slate-200';
  }
  if (num > 3000) {
    return 'bg-rose-50 text-rose-700 border-rose-200 font-black';
  }
  if (num > 1000) {
    return 'bg-amber-50 text-amber-700 border-amber-200 font-bold';
  }
  return 'bg-sky-50 text-sky-700 border-sky-200 font-semibold';
}

function getMethodBadgeClass(method: string): string {
  switch ((method || '').toUpperCase()) {
    case 'GET':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'POST':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'PUT':
    case 'PATCH':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'DELETE':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function TopSlowestEndpointsPanel() {
  const { translateText } = useTranslation();
  const [endpoints, setEndpoints] = useState<SlowEndpointMetric[]>([]);
  const [services, setServices] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [serviceFilter, setServiceFilter] = useState<string>('ALL');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');

  const fetchSlowEndpoints = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getSlowQueriesApi({
        threshold_ms: 500,
        service: serviceFilter !== 'ALL' ? serviceFilter : undefined,
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
      });

      const byRoute = Array.isArray(res?.data?.by_route) ? res.data.by_route : [];
      setEndpoints(byRoute);

      if (Array.isArray(res?.data?.services) && res.data.services.length > 0) {
        setServices((prev) => Array.from(new Set([...prev, ...res.data.services!])).sort());
      }
    } catch (err: any) {
      setEndpoints([]);
      setError(err?.message || 'Unable to load slowest endpoints telemetry.');
    } finally {
      setLoading(false);
    }
  }, [serviceFilter, fromDate, toDate]);

  useEffect(() => {
    fetchSlowEndpoints();
  }, [fetchSlowEndpoints]);

  return (
    <div className="rounded-3xl bg-white border border-slate-200/90 shadow-2xs overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">
              {translateText('Top Slowest Endpoints')}
            </h3>
            <p className="text-2xs text-slate-400">
              {translateText('Normalized API routes with latency >= 500 ms, sorted by average duration')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            aria-label={translateText('Filter by service')}
            className="px-3 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-semibold outline-hidden cursor-pointer"
          >
            <option value="ALL">{translateText('All Services')}</option>
            {services.map((svc) => (
              <option key={svc} value={svc}>
                {svc}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label={translateText('From date')}
            className="px-2.5 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-medium outline-hidden"
          />

          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label={translateText('To date')}
            className="px-2.5 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-medium outline-hidden"
          />

          <button
            type="button"
            onClick={fetchSlowEndpoints}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
            title={translateText('Refresh slowest endpoints')}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error ? (
        <div className="p-5 text-xs text-rose-600 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : endpoints.length === 0 ? (
        <div className="p-6 text-center text-xs text-slate-400">
          {loading
            ? translateText('Loading slowest endpoints...')
            : translateText('No API endpoints exceeded the 500 ms threshold in the selected window.')}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500 uppercase text-[10px] tracking-wider">
                <th className="px-4 py-3 font-bold">{translateText('Endpoint Path')}</th>
                <th className="px-4 py-3 font-bold">{translateText('Service')}</th>
                <th className="px-4 py-3 font-bold text-right">{translateText('Requests')}</th>
                <th className="px-4 py-3 font-bold text-right">{translateText('Avg Latency')}</th>
                <th className="px-4 py-3 font-bold text-right">{translateText('P95 Latency')}</th>
                <th className="px-4 py-3 font-bold text-right">{translateText('Max Latency')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {endpoints.map((ep, idx) => {
                const isCritical = Number.isFinite(ep.max_ms) && ep.max_ms > 3000;
                const isWarning = !isCritical && Number.isFinite(ep.max_ms) && ep.max_ms > 1000;
                return (
                  <tr
                    key={`${ep.service_name}-${ep.method}-${ep.path}-${idx}`}
                    className={`transition-colors ${
                      isCritical
                        ? 'bg-rose-50/30 hover:bg-rose-50/60'
                        : isWarning
                          ? 'bg-amber-50/20 hover:bg-amber-50/50'
                          : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-black border shrink-0 ${getMethodBadgeClass(ep.method)}`}
                        >
                          {ep.method || 'N/A'}
                        </span>
                        <span className="font-mono text-slate-800 font-semibold truncate">
                          {ep.path || 'N/A'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                        <Server className="w-3.5 h-3.5 text-slate-400" />
                        {ep.service_name || 'N/A'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-700 whitespace-nowrap">
                      {formatCount(ep.request_count)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-lg border font-mono ${getLatencySeverityClass(ep.avg_ms)}`}
                      >
                        {formatLatencyMs(ep.avg_ms)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-lg border font-mono ${getLatencySeverityClass(ep.p95_ms)}`}
                      >
                        {formatLatencyMs(ep.p95_ms)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-lg border font-mono ${getLatencySeverityClass(ep.max_ms)}`}
                      >
                        {formatLatencyMs(ep.max_ms)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
