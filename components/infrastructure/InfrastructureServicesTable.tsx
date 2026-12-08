/**
 * Author: Antigravity Team
 * Date: 2026-12-08
 * Task: Redesign Infrastructure Services Table to compact OONE Enterprise Light Mode (docs/unique.md)
 */

'use client';

import React, { useState } from 'react';
import { Server, CheckCircle2, AlertTriangle, XCircle, Cpu, HardDrive } from 'lucide-react';
import { ServiceStatus } from './types';
import { useTranslation } from '@/components/common';

interface InfrastructureServicesTableProps {
  services: ServiceStatus[];
}

export function InfrastructureServicesTable({ services }: InfrastructureServicesTableProps) {
  const { translateText } = useTranslation();
  const [filterScope, setFilterScope] = useState<'all' | 'auth' | 'operations' | 'infra'>('all');

  const filteredServices = services.filter((s) => {
    if (filterScope === 'auth') return s.id.includes('auth');
    if (filterScope === 'operations') return s.id.includes('operations');
    if (filterScope === 'infra') return s.id.includes('gateway') || s.id.includes('minio');
    return true;
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden">
      {/* Scope Sub-filter */}
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {[
            { id: 'all', label: 'All Services', count: services.length },
            { id: 'auth', label: 'Auth Subsystem', count: services.filter((s) => s.id.includes('auth')).length },
            { id: 'operations', label: 'Operations Subsystem', count: services.filter((s) => s.id.includes('operations')).length },
            { id: 'infra', label: 'Gateway & Storage', count: services.filter((s) => s.id.includes('gateway') || s.id.includes('minio')).length },
          ].map((scope) => (
            <button
              key={scope.id}
              type="button"
              onClick={() => setFilterScope(scope.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                filterScope === scope.id
                  ? 'bg-brand text-white shadow-xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200/80'
              }`}
            >
              <span>{translateText(scope.label)}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[0.6875rem] font-black ${
                  filterScope === scope.id ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-600'
                }`}
              >
                {scope.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full min-w-[1180px] text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200/80 bg-slate-50 text-[0.6875rem] font-black uppercase tracking-wider text-slate-400">
              <th className="sticky left-0 z-30 bg-slate-50 min-w-[290px] px-4 py-3 whitespace-nowrap border-r border-slate-200 shadow-[4px_0_10px_-3px_rgba(0,0,0,0.06)]">
                {translateText('Service Node')}
              </th>
              <th className="px-4 py-3 min-w-[165px] whitespace-nowrap">{translateText('Subsystem Scope')}</th>
              <th className="px-4 py-3 min-w-[230px] whitespace-nowrap">{translateText('Docker Container')}</th>
              <th className="px-4 py-3 min-w-[145px] whitespace-nowrap">{translateText('Round-Trip Latency')}</th>
              <th className="px-4 py-3 min-w-[165px] whitespace-nowrap">{translateText('Memory & CPU')}</th>
              <th className="px-4 py-3 min-w-[125px] whitespace-nowrap">{translateText('Active Pool')}</th>
              <th className="px-4 py-3 min-w-[120px] text-right whitespace-nowrap">{translateText('Node Health')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
            {filteredServices.map((s) => {
              const isHealthy = s.status === 'healthy';
              const isDegraded = s.status === 'degraded';

              const isAuth = s.id.includes('auth');
              const isOps = s.id.includes('operations');

              return (
                <tr key={s.id} className="group hover:bg-slate-50/80 transition-colors">
                  <td className="sticky left-0 z-20 bg-white group-hover:bg-slate-50 min-w-[290px] px-4 py-3 whitespace-nowrap border-r border-slate-200/80 shadow-[4px_0_10px_-3px_rgba(0,0,0,0.06)] transition-colors">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-brand-subtle border border-brand-border/60 text-brand flex items-center justify-center shrink-0">
                        <Server className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <p className="font-extrabold text-slate-900 text-xs whitespace-nowrap">{s.name}</p>
                        <p className="text-[0.6875rem] font-mono text-slate-400 whitespace-nowrap">Port :{s.port} &bull; {s.version}</p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold border ${
                        isAuth
                          ? 'bg-sky-50 text-sky-700 border-sky-200/80'
                          : isOps
                          ? 'bg-violet-50 text-violet-700 border-violet-200/80'
                          : 'bg-slate-100 text-slate-600 border-slate-200/80'
                      }`}
                    >
                      {s.service || (isAuth ? 'Auth Service' : isOps ? 'Operations Service' : 'Platform Infra')}
                    </span>
                  </td>

                  <td className="px-4 py-2.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200/80 text-slate-700 text-xs font-semibold">
                      {s.container}
                    </span>
                  </td>

                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <span
                      className={`font-mono font-extrabold px-2 py-0.5 rounded-lg text-xs ${
                        s.latency <= 15
                          ? 'text-emerald-700 bg-emerald-50 border border-emerald-200/70'
                          : s.latency <= 50
                          ? 'text-amber-700 bg-amber-50 border border-amber-200/70'
                          : 'text-rose-700 bg-rose-50 border border-rose-200/70'
                      }`}
                    >
                      {s.latency} ms
                    </span>
                  </td>

                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <div className="space-y-0.5">
                      <p className="font-bold text-slate-800 text-xs flex items-center gap-1">
                        <HardDrive className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{s.memory}</span>
                      </p>
                      <p className="text-[0.6875rem] text-slate-400 font-mono flex items-center gap-1">
                        <Cpu className="w-3 h-3 text-slate-300 shrink-0" />
                        <span>CPU: {s.cpu}</span>
                      </p>
                    </div>
                  </td>

                  <td className="px-4 py-2.5 font-bold text-slate-800 font-mono text-xs whitespace-nowrap">
                    {s.connections}{' '}
                    <span className="text-[0.6875rem] font-normal text-slate-400 font-sans">
                      {translateText('threads')}
                    </span>
                  </td>

                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-black text-[0.6875rem] uppercase border inline-flex items-center gap-1 ${
                        isHealthy
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                          : isDegraded
                          ? 'bg-amber-50 text-amber-700 border-amber-200/80'
                          : 'bg-rose-50 text-rose-700 border-rose-200/80'
                      }`}
                    >
                      {isHealthy ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>{translateText('Online')}</span>
                        </>
                      ) : isDegraded ? (
                        <>
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          <span>{translateText('Degraded')}</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3 h-3 text-rose-600" />
                          <span>{translateText('Offline')}</span>
                        </>
                      )}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
