/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Infrastructure view to match unique.md
 */

'use client';

import React, { useState } from 'react';
import { Server, CheckCircle2, AlertTriangle, XCircle, Cpu, HardDrive, Loader2 } from 'lucide-react';
import { ServiceStatus } from './types';
import { useTranslation } from '@/components/common';

interface InfrastructureServicesTableProps {
  services: ServiceStatus[];
  loading?: boolean;
}

type ScopeFilter = 'all' | 'auth' | 'operations' | 'infra';

export function InfrastructureServicesTable({
  services,
  loading = false,
}: InfrastructureServicesTableProps) {
  const { translateText } = useTranslation();
  const [filterScope, setFilterScope] = useState<ScopeFilter>('all');

  const filteredServices = services.filter((s) => {
    if (filterScope === 'auth') return s.id.includes('auth');
    if (filterScope === 'operations') return s.id.includes('operations');
    if (filterScope === 'infra') return s.id.includes('gateway') || s.id.includes('minio');
    return true;
  });

  const scopes: Array<{ id: ScopeFilter; label: string; count: number }> = [
    { id: 'all', label: 'All Services', count: services.length },
    {
      id: 'auth',
      label: 'Auth Subsystem',
      count: services.filter((s) => s.id.includes('auth')).length,
    },
    {
      id: 'operations',
      label: 'Operations Subsystem',
      count: services.filter((s) => s.id.includes('operations')).length,
    },
    {
      id: 'infra',
      label: 'Gateway & Storage',
      count: services.filter((s) => s.id.includes('gateway') || s.id.includes('minio')).length,
    },
  ];

  return (
    <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
      {/* Scope Sub-filter */}
      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {scopes.map((scope) => (
            <button
              key={scope.id}
              type="button"
              onClick={() => setFilterScope(scope.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                filterScope === scope.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80'
              }`}
            >
              <span>{translateText(scope.label)}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[11px] font-black tabular-nums ${
                  filterScope === scope.id
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {scope.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full min-w-[1120px] text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="sticky left-0 z-30 bg-slate-50 dark:bg-slate-900 min-w-[290px] px-4 py-3 whitespace-nowrap border-r border-slate-200/80 dark:border-slate-800 shadow-[4px_0_10px_-3px_rgba(0,0,0,0.06)]">
                {translateText('Service Node')}
              </th>
              <th className="px-4 py-3 min-w-[165px] whitespace-nowrap">
                {translateText('Subsystem Scope')}
              </th>
              <th className="px-4 py-3 min-w-[230px] whitespace-nowrap">
                {translateText('Docker Container')}
              </th>
              <th className="px-4 py-3 min-w-[145px] whitespace-nowrap">
                {translateText('Round-Trip Latency')}
              </th>
              <th className="px-4 py-3 min-w-[165px] whitespace-nowrap">
                {translateText('Memory & CPU')}
              </th>
              <th className="px-4 py-3 min-w-[185px] whitespace-nowrap">
                {translateText('Workers & Connections')}
              </th>
              <th className="px-4 py-3 min-w-[120px] text-right whitespace-nowrap">
                {translateText('Node Health')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs font-semibold text-slate-700 dark:text-slate-300">
            {loading && services.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-12 text-center text-slate-400 dark:text-slate-500 font-semibold"
                >
                  <div className="inline-flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
                    <span>{translateText('Loading cluster services...')}</span>
                  </div>
                </td>
              </tr>
            ) : filteredServices.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-12 text-center text-slate-400 dark:text-slate-500 font-semibold"
                >
                  {translateText('No services match the current filter.')}
                </td>
              </tr>
            ) : (
              filteredServices.map((s) => {
                const isHealthy = s.status === 'healthy';
                const isDegraded = s.status === 'degraded';
                const isAuth = s.id.includes('auth');
                const isOps = s.id.includes('operations');

                return (
                  <tr
                    key={s.id}
                    className="group hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="sticky left-0 z-20 bg-white dark:bg-[#111827] group-hover:bg-slate-50 dark:group-hover:bg-slate-800/80 min-w-[290px] px-4 py-3 whitespace-nowrap border-r border-slate-200/80 dark:border-slate-800 shadow-[4px_0_10px_-3px_rgba(0,0,0,0.06)] transition-colors">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-500/15 border border-blue-200/60 dark:border-blue-500/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                          <Server className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <p className="font-extrabold text-slate-900 dark:text-slate-50 text-xs whitespace-nowrap">
                            {s.name}
                          </p>
                          <p className="text-[11px] font-mono text-slate-400 dark:text-slate-500 whitespace-nowrap">
                            {translateText('Port')} :{s.port} &bull; {s.version}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          isAuth
                            ? 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-500/30'
                            : isOps
                              ? 'bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-200/80 dark:border-violet-500/30'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700'
                        }`}
                      >
                        {s.service ||
                          (isAuth
                            ? translateText('Auth Service')
                            : isOps
                              ? translateText('Operations Service')
                              : translateText('Platform Infra'))}
                      </span>
                    </td>

                    <td className="px-4 py-2.5 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold">
                        {s.container}
                      </span>
                    </td>

                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span
                        className={`font-mono font-extrabold px-2 py-0.5 rounded-lg text-xs tabular-nums ${
                          s.latency <= 50
                            ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-500/30'
                            : s.latency <= 150
                              ? 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 border border-amber-200/70 dark:border-amber-500/30'
                              : 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 border border-rose-200/70 dark:border-rose-500/30'
                        }`}
                      >
                        {s.latency} ms
                      </span>
                    </td>

                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <div className="space-y-0.5">
                        <p className="font-bold text-slate-800 dark:text-slate-100 text-xs flex items-center gap-1">
                          <HardDrive className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{s.memory}</span>
                        </p>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono flex items-center gap-1">
                          <Cpu className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>
                            {translateText('CPU')}: {s.cpu}
                          </span>
                        </p>
                      </div>
                    </td>

                    <td className="px-4 py-2.5 text-xs whitespace-nowrap tabular-nums">
                      {(() => {
                        const isValidCount = (v: unknown): v is number =>
                          typeof v === 'number' && Number.isFinite(v) && v >= 0;

                        const formatConnections = (allowLegacyFallback: boolean): string => {
                          if (s.connectionsAvailable === false) return 'N/A';
                          if (s.connectionsAvailable === true) {
                            return isValidCount(s.connections) ? String(s.connections) : 'N/A';
                          }
                          // Rolling-update compatibility for older payloads without connectionsAvailable
                          if (!allowLegacyFallback || s.status === 'offline') return 'N/A';
                          return isValidCount(s.connections) ? String(s.connections) : 'N/A';
                        };

                        if (s.id === 'auth-service' || s.id === 'operations-service') {
                          const workersText = isValidCount(s.fpmWorkers) ? String(s.fpmWorkers) : 'N/A';
                          const dbConnsText = formatConnections(true);
                          return (
                            <div className="space-y-0.5">
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {translateText('PHP-FPM workers')}:{' '}
                                <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                                  {workersText}
                                </span>
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {translateText('DB connections')}:{' '}
                                <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                                  {dbConnsText}
                                </span>
                              </p>
                            </div>
                          );
                        }

                        if (s.id === 'gateway') {
                          return (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {translateText('Active connections')}:{' '}
                              <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                                {formatConnections(true)}
                              </span>
                            </p>
                          );
                        }

                        if (s.id === 'auth-mysql-db' || s.id === 'operations-mysql-db') {
                          return (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {translateText('DB connections')}:{' '}
                              <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                                {formatConnections(true)}
                              </span>
                            </p>
                          );
                        }

                        if (s.id === 'auth-redis-cache' || s.id === 'operations-redis-cache') {
                          return (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {translateText('Connected clients')}:{' '}
                              <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                                {formatConnections(true)}
                              </span>
                            </p>
                          );
                        }

                        if (s.id === 'minio-storage') {
                          const minioConns = formatConnections(false);
                          if (minioConns === 'N/A') {
                            return (
                              <span className="font-mono font-bold text-slate-500 dark:text-slate-400">
                                N/A
                              </span>
                            );
                          }
                          return (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {translateText('Active connections')}:{' '}
                              <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                                {minioConns}
                              </span>
                            </p>
                          );
                        }

                        return (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {translateText('Active connections')}:{' '}
                            <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                              {formatConnections(true)}
                            </span>
                          </p>
                        );
                      })()}
                    </td>

                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-black text-[11px] uppercase border inline-flex items-center gap-1 ${
                          isHealthy
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30'
                            : isDegraded
                              ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-500/30'
                              : 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-500/30'
                        }`}
                      >
                        {isHealthy ? (
                          <>
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            <span>{translateText('Online')}</span>
                          </>
                        ) : isDegraded ? (
                          <>
                            <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                            <span>{translateText('Degraded')}</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                            <span>{translateText('Offline')}</span>
                          </>
                        )}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
