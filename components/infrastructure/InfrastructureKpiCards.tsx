/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Infrastructure view to match unique.md
 */

'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, ShieldCheck, Zap, Server, Database } from 'lucide-react';
import { ServiceStatus } from './types';
import { TelemetryData } from '@/lib/api';
import { useTranslation } from '@/components/common';

interface InfrastructureKpiCardsProps {
  services: ServiceStatus[];
  totalHealthy: number;
  avgLatency: number;
  telemetry?: TelemetryData | null;
  loading?: boolean;
}

export function InfrastructureKpiCards({
  services,
  totalHealthy,
  avgLatency,
  telemetry,
  loading = false,
}: InfrastructureKpiCardsProps) {
  const { translateText } = useTranslation();
  const healthPct = services.length > 0 ? Math.round((totalHealthy / services.length) * 100) : 0;
  const authDb = telemetry?.authDb;
  const opsDb = telemetry?.operationsDb;

  const hasDbTelemetry = Boolean(telemetry);
  const totalDbSize =
    telemetry?.dbSizeMb ?? Number(((authDb?.sizeMb ?? 0) + (opsDb?.sizeMb ?? 0)).toFixed(2));
  const totalTables = (authDb?.tables?.length ?? 0) + (opsDb?.tables?.length ?? 0);

  const isMeasuredDb = (db?: typeof authDb): boolean => {
    if (!db) return false;
    const available = db.connectionsAvailable ?? db.connected;
    return (
      available === true &&
      typeof db.threadsConnected === 'number' &&
      Number.isFinite(db.threadsConnected) &&
      db.threadsConnected >= 0
    );
  };

  const hasCompleteDbConnections = isMeasuredDb(authDb) && isMeasuredDb(opsDb);
  const totalDbConnections = hasCompleteDbConnections
    ? (authDb?.threadsConnected ?? 0) + (opsDb?.threadsConnected ?? 0)
    : null;

  const cards = [
    {
      label: translateText('Cluster Node Health'),
      value: loading && services.length === 0 ? '—' : `${totalHealthy}`,
      unit:
        loading && services.length === 0
          ? ''
          : `/ ${services.length} ${translateText('Nodes')}`,
      sub:
        loading && services.length === 0
          ? translateText('Syncing telemetry...')
          : `${healthPct}% ${translateText('operational')}`,
      subIcon: CheckCircle2,
      subClass: 'text-emerald-600 dark:text-emerald-400',
      icon: ShieldCheck,
      gradient: 'from-emerald-500 to-teal-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_65%)]',
    },
    {
      label: translateText('Avg Cluster Latency'),
      value: loading && services.length === 0 ? '—' : `${avgLatency}`,
      unit: loading && services.length === 0 ? '' : translateText('ms round-trip'),
      sub: translateText('Auth & Ops micro-tier'),
      subIcon: Zap,
      subClass: 'text-blue-600 dark:text-blue-400',
      icon: Zap,
      gradient: 'from-blue-600 to-indigo-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.22),transparent_65%)]',
    },
    {
      label: translateText('Container Mesh Fleet'),
      value: loading && services.length === 0 ? '—' : `${services.length}`,
      unit: loading && services.length === 0 ? '' : translateText('Services Active'),
      sub: translateText('Dual Engines & Caches'),
      subIcon: CheckCircle2,
      subClass: 'text-violet-600 dark:text-violet-400',
      icon: Server,
      gradient: 'from-violet-600 to-purple-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(124,58,237,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.22),transparent_65%)]',
    },
    {
      label: translateText('Dual MySQL Storage'),
      value: !hasDbTelemetry ? '—' : `${totalDbSize}`,
      unit: !hasDbTelemetry ? '' : `MB · ${totalTables} ${translateText('tables')}`,
      sub: !hasDbTelemetry
        ? translateText('Awaiting DB probe')
        : totalDbConnections !== null
          ? `${totalDbConnections} ${translateText('DB connections')}`
          : `${translateText('DB connections')}: N/A`,
      subIcon: Database,
      subClass: 'text-sky-600 dark:text-sky-400',
      icon: Database,
      gradient: 'from-sky-500 to-cyan-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(14,165,233,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.22),transparent_65%)]',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        const SubIcon = card.subIcon;
        return (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: idx * 0.04 }}
            whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
            className="group relative overflow-hidden bg-white dark:bg-[#111827] px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] transition-shadow flex items-center justify-between gap-2.5 select-none"
          >
            <div className={`pointer-events-none absolute inset-0 ${card.glow}`} />
            <div className="relative min-w-0 flex-1">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                {card.label}
              </p>
              <p className="font-black text-slate-900 dark:text-slate-50 tracking-tight text-lg tabular-nums leading-snug truncate">
                {card.value}
                {card.unit ? (
                  <span className="ml-1 text-xs font-semibold text-slate-400 dark:text-slate-500">
                    {card.unit}
                  </span>
                ) : null}
              </p>
              <p
                className={`text-[10px] font-semibold truncate flex items-center gap-1 ${card.subClass}`}
              >
                <SubIcon className="w-3 h-3 shrink-0" />
                <span className="truncate">{card.sub}</span>
              </p>
            </div>
            <div
              className={`relative w-8 h-8 rounded-xl bg-gradient-to-br ${card.gradient} text-white flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3`}
            >
              <Icon className="w-4 h-4" />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
