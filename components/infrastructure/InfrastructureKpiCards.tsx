/**
 * Author: Antigravity Team
 * Date: 2026-12-08
 * Task: Redesign Infrastructure KPI Cards to compact OONE Enterprise Light Mode (docs/unique.md)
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
}

export function InfrastructureKpiCards({
  services,
  totalHealthy,
  avgLatency,
  telemetry,
}: InfrastructureKpiCardsProps) {
  const { translateText } = useTranslation();
  const healthPct = services.length > 0 ? Math.round((totalHealthy / services.length) * 100) : 100;
  const authDb = telemetry?.authDb;
  const opsDb = telemetry?.operationsDb;

  const totalDbSize = telemetry?.dbSizeMb ?? Number(((authDb?.sizeMb ?? 0) + (opsDb?.sizeMb ?? 0)).toFixed(2));
  const totalTables = (authDb?.tables?.length ?? 0) + (opsDb?.tables?.length ?? 0);
  const totalThreads = (authDb?.threadsConnected ?? 0) + (opsDb?.threadsConnected ?? 0);

  const cards = [
    {
      label: 'Cluster Node Health',
      value: `${totalHealthy}`,
      unit: `/ ${services.length} ${translateText('Nodes')}`,
      sub: `${healthPct}% ${translateText('operational')}`,
      subIcon: CheckCircle2,
      subClass: 'text-emerald-600',
      icon: ShieldCheck,
      badgeClass: 'bg-emerald-50 text-emerald-600 border-emerald-200/70',
      hoverBorder: 'hover:border-emerald-300',
    },
    {
      label: 'Avg Cluster Latency',
      value: `${avgLatency}`,
      unit: translateText('ms round-trip'),
      sub: translateText('Auth & Ops micro-tier'),
      subIcon: Zap,
      subClass: 'text-brand',
      icon: Zap,
      badgeClass: 'bg-brand-subtle text-brand border-brand-border/60',
      hoverBorder: 'hover:border-brand-border',
    },
    {
      label: 'Container Mesh Fleet',
      value: `${services.length}`,
      unit: translateText('Services Active'),
      sub: translateText('Dual Engines & Caches'),
      subIcon: CheckCircle2,
      subClass: 'text-violet-600',
      icon: Server,
      badgeClass: 'bg-violet-50 text-violet-600 border-violet-200/70',
      hoverBorder: 'hover:border-violet-300',
    },
    {
      label: 'Dual MySQL Storage',
      value: `${totalDbSize}`,
      unit: `MB · ${totalTables} ${translateText('tables')}`,
      sub: `${totalThreads} ${translateText('active threads')}`,
      subIcon: Database,
      subClass: 'text-sky-600',
      icon: Database,
      badgeClass: 'bg-sky-50 text-sky-600 border-sky-200/70',
      hoverBorder: 'hover:border-sky-300',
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
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: idx * 0.04 }}
            whileHover={{ y: -2 }}
            className={`bg-white px-3 py-2 rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] ${card.hoverBorder} transition-colors flex items-center justify-between gap-2 select-none`}
          >
            <div className="min-w-0">
              <p className="text-[0.6875rem] font-bold text-slate-500 truncate">
                {translateText(card.label)}
              </p>
              <p className="font-black text-slate-900 tracking-tight text-lg leading-snug truncate">
                {card.value}{' '}
                <span className="text-xs font-semibold text-slate-400">{card.unit}</span>
              </p>
              <p className={`text-[0.6875rem] font-semibold truncate flex items-center gap-1 ${card.subClass}`}>
                <SubIcon className="w-3 h-3 shrink-0" />
                <span className="truncate">{card.sub}</span>
              </p>
            </div>
            <div
              className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${card.badgeClass}`}
            >
              <Icon className="w-4 h-4" />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
