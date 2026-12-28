/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 1 — Super Admin Frontend Enhancements (#43-#45)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  RefreshCw,
  Server,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { getPublicStatusApi, PublicStatusData } from '@/lib/api';
import { useTranslation } from '@/components/common';

function formatTimestamp(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getOverallStatusMeta(status: string): {
  label: string;
  badgeClass: string;
  dotClass: string;
  iconBgClass: string;
  glowClass: string;
} {
  switch (status) {
    case 'operational':
      return {
        label: 'All Systems Operational',
        badgeClass:
          'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30',
        dotClass: 'bg-emerald-500',
        iconBgClass: 'from-emerald-500 to-teal-600 shadow-emerald-500/25',
        glowClass:
          'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.09),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_60%)]',
      };
    case 'maintenance':
      return {
        label: 'Scheduled Maintenance',
        badgeClass:
          'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
        dotClass: 'bg-amber-500',
        iconBgClass: 'from-amber-500 to-orange-500 shadow-amber-500/25',
        glowClass:
          'bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.09),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.14),transparent_60%)]',
      };
    case 'partial_outage':
      return {
        label: 'Partial System Outage',
        badgeClass:
          'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30',
        dotClass: 'bg-rose-500',
        iconBgClass: 'from-rose-500 to-red-600 shadow-rose-500/25',
        glowClass:
          'bg-[radial-gradient(circle_at_top_right,rgba(244,63,94,0.09),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(244,63,94,0.14),transparent_60%)]',
      };
    case 'major_outage':
      return {
        label: 'Major System Outage',
        badgeClass:
          'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30',
        dotClass: 'bg-rose-500',
        iconBgClass: 'from-rose-600 to-red-700 shadow-rose-600/25',
        glowClass:
          'bg-[radial-gradient(circle_at_top_right,rgba(244,63,94,0.10),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(244,63,94,0.16),transparent_60%)]',
      };
    default:
      return {
        label: status ? status.replace(/_/g, ' ') : 'Status Unknown',
        badgeClass:
          'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
        dotClass: 'bg-slate-400',
        iconBgClass: 'from-blue-600 to-indigo-600 shadow-blue-600/25',
        glowClass:
          'bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.07),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_60%)]',
      };
  }
}

function getServiceDotClass(status: string): string {
  const normalized = status.toLowerCase();
  if (normalized === 'operational' || normalized === 'healthy') {
    return 'bg-emerald-500';
  }
  if (normalized === 'maintenance' || normalized === 'degraded') {
    return 'bg-amber-500';
  }
  return 'bg-rose-500';
}

function getServiceStatusBadgeClass(status: string): string {
  const normalized = status.toLowerCase();
  if (normalized === 'operational' || normalized === 'healthy') {
    return 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30';
  }
  if (normalized === 'maintenance' || normalized === 'degraded') {
    return 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30';
  }
  return 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30';
}

function getIncidentSeverityClass(severity: string): string {
  const normalized = severity.toLowerCase();
  if (normalized === 'critical' || normalized === 'major') {
    return 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30';
  }
  if (normalized === 'minor' || normalized === 'warning' || normalized === 'maintenance') {
    return 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30';
  }
  return 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/30';
}

function getIncidentStatusClass(status: string): string {
  const normalized = status.toLowerCase();
  if (normalized === 'resolved' || normalized === 'completed') {
    return 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30';
  }
  if (normalized === 'monitoring' || normalized === 'identified') {
    return 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30';
  }
  return 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30';
}

export default function PublicStatusPage() {
  const { translateText } = useTranslation();
  const [statusData, setStatusData] = useState<PublicStatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = useCallback(
    async (isManual = false) => {
      try {
        if (isManual) setRefreshing(true);
        else setLoading(true);
        setError(null);

        const res = await getPublicStatusApi();
        if (res?.data) {
          setStatusData(res.data);
        } else {
          setStatusData(null);
          setError(translateText('Platform status telemetry returned an empty response.'));
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : translateText('Unable to reach the platform status endpoint.');
        setError(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [translateText]
  );

  useEffect(() => {
    loadStatus(false);
  }, [loadStatus]);

  const overallMeta = getOverallStatusMeta(statusData?.overall_status ?? '');
  const services = statusData?.services ?? [];
  const incidents = statusData?.incidents ?? [];

  const renderOverallIcon = () => {
    switch (statusData?.overall_status) {
      case 'operational':
        return <ShieldCheck className="w-5 h-5" />;
      case 'maintenance':
        return <Wrench className="w-5 h-5" />;
      case 'partial_outage':
      case 'major_outage':
        return <AlertTriangle className="w-5 h-5" />;
      default:
        return <Activity className="w-5 h-5" />;
    }
  };

  return (
    <div className="min-h-screen bg-canvas dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 font-sans">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
        {/* Compact Executive Status Banner */}
        <header className="relative overflow-hidden bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${overallMeta.glowClass}`} />

          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <div
                className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${overallMeta.iconBgClass} text-white shadow-sm flex items-center justify-center shrink-0`}
              >
                {renderOverallIcon()}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
                    {translateText('CodeBridges Platform Status')}
                  </h1>
                  {!loading && statusData && (
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border inline-flex items-center gap-1.5 ${overallMeta.badgeClass}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${overallMeta.dotClass} animate-pulse`} />
                      <span>{translateText(overallMeta.label)}</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
                  {translateText(
                    'Live microservice availability, SLA uptime telemetry, and incident updates.'
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {statusData?.updated_at && (
                <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-300">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    {translateText('Updated')}: {formatTimestamp(statusData.updated_at)}
                  </span>
                </span>
              )}
              <button
                type="button"
                onClick={() => loadStatus(true)}
                disabled={loading || refreshing}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm shadow-blue-600/20 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading || refreshing ? 'animate-spin' : ''}`} />
                <span>
                  {refreshing ? translateText('Refreshing...') : translateText('Refresh')}
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* Error Banner */}
        {error && (
          <div className="p-4 rounded-3xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200 text-xs font-semibold flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => loadStatus(true)}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold transition-colors cursor-pointer"
            >
              {translateText('Retry')}
            </button>
          </div>
        )}

        {/* Microservice Health List */}
        <section className="relative overflow-hidden bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.05),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.09),transparent_60%)]"
          />

          <div className="relative flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-500/15 border border-blue-200/80 dark:border-blue-500/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Server className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-slate-50 tracking-tight">
                  {translateText('Microservice Health')}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  {translateText('Real-time status of core platform services and infrastructure nodes.')}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80">
              {services.length} {translateText('Services')}
            </span>
          </div>

          {loading ? (
            <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-3 animate-pulse">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={`svc-skel-${idx}`}
                  className="h-14 rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70"
                />
              ))}
            </div>
          ) : services.length === 0 ? (
            <div className="relative py-8 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
              {translateText('No microservice health probes reported.')}
            </div>
          ) : (
            <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-3">
              {services.map((service) => (
                <div
                  key={service.name}
                  className="px-4 py-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${getServiceDotClass(service.status)}`}
                    />
                    <span className="text-xs font-black text-slate-900 dark:text-slate-50 truncate">
                      {service.name}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border capitalize shrink-0 ${getServiceStatusBadgeClass(
                      service.status
                    )}`}
                  >
                    {translateText(service.status.replace(/_/g, ' '))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Incidents Timeline */}
        <section className="relative overflow-hidden bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200/80 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-slate-50 tracking-tight">
                  {translateText('Recent Incidents Timeline')}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  {translateText('Active investigations, maintenance notices, and resolved incidents.')}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80">
              {incidents.length} {translateText('Incidents')}
            </span>
          </div>

          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[0, 1].map((idx) => (
                <div
                  key={`inc-skel-${idx}`}
                  className="h-24 rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70"
                />
              ))}
            </div>
          ) : incidents.length === 0 ? (
            <div className="p-8 rounded-2xl bg-emerald-50/50 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/25 text-center space-y-2">
              <CheckCircle2 className="w-7 h-7 mx-auto text-emerald-600 dark:text-emerald-400" />
              <p className="text-sm font-black text-emerald-900 dark:text-emerald-200">
                {translateText('All systems operational — no recent incidents')}
              </p>
              <p className="text-xs font-medium text-emerald-700/80 dark:text-emerald-300/80">
                {translateText('No active disruptions or recent platform incidents have been reported.')}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {incidents.map((incident) => (
                <article
                  key={incident.uuid}
                  className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-sm font-black text-slate-900 dark:text-slate-50">
                        {incident.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-[10px] font-mono font-bold text-slate-700 dark:text-slate-300">
                          {incident.service}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border capitalize ${getIncidentSeverityClass(
                            incident.severity
                          )}`}
                        >
                          {translateText(incident.severity)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border capitalize ${getIncidentStatusClass(
                            incident.status
                          )}`}
                        >
                          {translateText(incident.status.replace(/_/g, ' '))}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 font-medium leading-relaxed">
                    {incident.message}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    <span>
                      {translateText('Started')}: {formatTimestamp(incident.started_at)}
                    </span>
                    <span>
                      {translateText('Resolved')}:{' '}
                      {incident.resolved_at
                        ? formatTimestamp(incident.resolved_at)
                        : translateText('Ongoing')}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Clean Footer Link */}
        <footer className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{translateText('CodeBridges Enterprise Cloud Platform')}</span>
          <Link
            href="/launchpad"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{translateText('Back to Launchpad')}</span>
          </Link>
        </footer>
      </div>
    </div>
  );
}
