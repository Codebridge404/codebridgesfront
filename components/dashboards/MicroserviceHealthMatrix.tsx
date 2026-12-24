/**
 * Author: Antigravity Team
 * Date: 2026-12-23
 * Task: UX-SUPERADMIN-DASHBOARD-REDESIGN - 100% live dynamic microservice & infrastructure telemetry matrix
 */

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Server,
  Database,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  HardDrive,
  Cpu,
} from 'lucide-react';
import { ClusterTelemetrySummary, ServiceHealthTelemetry } from './useSuperAdminDashboard';
import { useTranslation } from '@/components/common';

interface MicroserviceHealthMatrixProps {
  telemetry: ServiceHealthTelemetry[];
  summary?: ClusterTelemetrySummary;
  onRefresh?: () => void;
  isLoading?: boolean;
}

export function MicroserviceHealthMatrix({
  telemetry,
  summary,
  onRefresh,
  isLoading = false,
}: MicroserviceHealthMatrixProps) {
  const { translateText } = useTranslation();
  const [isPinging, setIsPinging] = useState(false);

  const handlePing = async () => {
    setIsPinging(true);
    if (onRefresh) {
      await onRefresh();
    }
    setTimeout(() => setIsPinging(false), 450);
  };

  const healthyCount = summary?.healthyCount ?? telemetry.filter((s) => s.status === 'healthy').length;
  const totalCount = summary?.totalCount ?? telemetry.length;
  const allHealthy = totalCount > 0 && healthyCount === totalCount;

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_22px_-8px_rgba(15,23,42,0.07)] transition-shadow">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 text-emerald-600 border border-emerald-200/60 flex items-center justify-center shrink-0">
            <Server className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-slate-900">
              {translateText('Microservices & Infrastructure Telemetry')}
            </h3>
            <p className="text-[11px] text-slate-500 font-medium">
              {translateText('Live service probes and gateway connectivity')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {totalCount > 0 && (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold border tabular-nums ${
                allHealthy
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200/80'
                  : 'bg-amber-50 text-amber-800 border-amber-200/80'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                  allHealthy ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {allHealthy
                ? translateText('All Systems Operational')
                : `${healthyCount}/${totalCount} ${translateText('Nodes Online')}`}
            </span>
          )}

          <button
            type="button"
            onClick={handlePing}
            disabled={isPinging || isLoading}
            className="px-3 py-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isPinging || isLoading ? 'animate-spin text-brand' : ''}`} />
            <span>{translateText('Ping')}</span>
          </button>

          <Link
            href="/super-admin/infrastructure"
            className="text-xs font-extrabold text-brand hover:text-brand-hover transition-colors pl-1"
          >
            {translateText('Details')} →
          </Link>
        </div>
      </div>

      {/* Live Services Grid */}
      {isLoading ? (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 rounded-xl bg-slate-100/80 animate-pulse" />
          ))}
        </div>
      ) : telemetry.length === 0 ? (
        <div className="mt-4 py-8 text-center text-xs text-slate-400 font-semibold">
          {translateText('No live telemetry data available.')}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          {telemetry.map((svc) => {
            const isHealthy = svc.status === 'healthy';
            const isDegraded = svc.status === 'degraded';

            return (
              <div
                key={svc.id}
                className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/50 hover:bg-slate-100/70 hover:-translate-y-[1px] hover:shadow-xs transition-all flex items-center justify-between gap-3 group"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-xs text-slate-900 truncate">{svc.name}</span>
                    {svc.port > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-700 font-mono text-[9px] shrink-0">
                        :{svc.port}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 font-medium truncate">
                    {svc.domain} {svc.memory && svc.memory !== 'N/A' ? `· ${svc.memory}` : ''}
                  </p>
                  <p className="text-[10px] text-slate-400 font-mono truncate">
                    {svc.uptime && svc.uptime !== 'N/A' ? svc.uptime : svc.status}
                  </p>
                </div>

                <div className="text-right shrink-0 space-y-1">
                  <div
                    className={`inline-flex items-center justify-end gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full border ${
                      isHealthy
                        ? 'text-emerald-700 bg-emerald-50 border-emerald-200/70'
                        : isDegraded
                          ? 'text-amber-700 bg-amber-50 border-amber-200'
                          : 'text-rose-700 bg-rose-50 border-rose-200'
                    }`}
                  >
                    {isHealthy ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    ) : isDegraded ? (
                      <AlertTriangle className="w-3 h-3 text-amber-600" />
                    ) : (
                      <XCircle className="w-3 h-3 text-rose-600" />
                    )}
                    <span className="font-mono tabular-nums">
                      {svc.latencyMs > 0 ? `${svc.latencyMs}ms` : svc.status}
                    </span>
                  </div>
                  <span className="block text-[9px] text-slate-400 font-semibold">{svc.lastChecked}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 100% Dynamic Live Cluster Summary Strip */}
      {summary && totalCount > 0 && (
        <div className="mt-4 pt-3.5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="px-3.5 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/60 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Database className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="font-bold text-slate-600 text-[11px] truncate">
                {translateText('Database Storage')}
              </span>
            </div>
            <span className="font-mono font-extrabold text-slate-900 text-[11px] tabular-nums shrink-0">
              {summary.dbSizeMb !== null ? `${summary.dbSizeMb} MB` : '—'}
              {summary.threadsConnected !== null ? ` · ${summary.threadsConnected}` : ''}
            </span>
          </div>

          <div className="px-3.5 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/60 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <HardDrive className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="font-bold text-slate-600 text-[11px] truncate">
                {translateText('Redis Cache')}
              </span>
            </div>
            <span className="font-mono font-extrabold text-slate-900 text-[11px] shrink-0">
              {summary.redisMemory && summary.redisMemory !== 'N/A'
                ? summary.redisMemory
                : summary.redisStatus || '—'}
            </span>
          </div>

          <div className="px-3.5 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/60 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Cpu className="w-3.5 h-3.5 text-brand shrink-0" />
              <span className="font-bold text-slate-600 text-[11px] truncate">
                {translateText('Host Load')}
              </span>
            </div>
            <span className="font-mono font-extrabold text-slate-900 text-[11px] tabular-nums shrink-0">
              {summary.hostCpuPercent !== null ? `${summary.hostCpuPercent}%` : '—'}
              {summary.hostMemoryPercent !== null ? ` / ${summary.hostMemoryPercent}%` : ''}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
