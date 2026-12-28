/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 1 — Super Admin Frontend Enhancements (#43-#45)
 */
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Server,
  RefreshCw,
  Database,
  CheckCircle2,
  HardDrive,
  Layers,
  Webhook,
  Archive,
  Activity,
  ExternalLink,
} from 'lucide-react';
import { ServiceStatus } from './types';
import { InfrastructureKpiCards } from './InfrastructureKpiCards';
import { InfrastructureServicesTable } from './InfrastructureServicesTable';
import { DatabaseTelemetryView } from './DatabaseTelemetryView';
import { MinioStorageGovernanceView } from './MinioStorageGovernanceView';
import { QueueMonitorView } from './QueueMonitorView';
import { PlatformDeliveriesView } from './PlatformDeliveriesView';
import { BackupsAndExportsView } from './BackupsAndExportsView';
import { SlowQueriesAndErrorsView } from './SlowQueriesAndErrorsView';
import { getInfrastructureTelemetryApi, TelemetryData } from '@/lib/api';
import { useToast, useTranslation } from '@/components/common';

type InfrastructureTabId =
  | 'microservices'
  | 'databases'
  | 'storage'
  | 'queues'
  | 'deliveries'
  | 'backups'
  | 'slow-queries';

export function SuperAdminInfrastructureView() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
  const [activeTab, setActiveTab] = useState<InfrastructureTabId>('microservices');

  const fetchTelemetry = useCallback(
    async (isManual = false) => {
      try {
        setRefreshing(true);
        const res = await getInfrastructureTelemetryApi();
        if (res?.success && res.data) {
          setTelemetry(res.data);
          setServices(
            Array.isArray(res.data.services) ? (res.data.services as ServiceStatus[]) : []
          );
          setLastRefreshed(new Date(res.data.timestamp || Date.now()));
          if (isManual) {
            toast.success(
              translateText('Live cluster telemetry and container health synchronized!')
            );
          }
        }
      } catch {
        if (isManual) {
          toast.error(translateText('Failed to ping cluster nodes.'));
        }
      } finally {
        setRefreshing(false);
        setInitialLoading(false);
      }
    },
    [toast, translateText]
  );

  useEffect(() => {
    fetchTelemetry(false);
  }, [fetchTelemetry]);

  const totalHealthy = services.filter((s) => s.status === 'healthy').length;
  const avgLatency =
    services.length > 0
      ? Math.round(services.reduce((acc, curr) => acc + curr.latency, 0) / services.length)
      : 0;

  const tabs: Array<{
    id: InfrastructureTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    {
      id: 'microservices',
      label: 'Containers & Services',
      icon: Server,
      badge: services.length,
    },
    {
      id: 'databases',
      label: 'Dual Databases',
      icon: Database,
    },
    {
      id: 'storage',
      label: 'MinIO / S3 Storage',
      icon: HardDrive,
    },
    {
      id: 'queues',
      label: 'Queues & Cron',
      icon: Layers,
    },
    {
      id: 'deliveries',
      label: 'Delivery Logs & Replay',
      icon: Webhook,
    },
    {
      id: 'backups',
      label: 'Backups & Exports',
      icon: Archive,
    },
    {
      id: 'slow-queries',
      label: 'Slow Queries & 5xx',
      icon: Activity,
    },
  ];

  return (
    <div className="space-y-3 w-full font-sans pb-8">
      {/* 1. Compact Executive Header */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative overflow-hidden bg-white dark:bg-[#111827] px-5 py-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.07),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_60%)]" />
        <div className="relative flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/25">
            <Server className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
                {translateText('Server Health')}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-extrabold uppercase">
                {translateText('Live Telemetry')}
              </span>
              <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-0.5 rounded-full border border-emerald-200/80 dark:border-emerald-500/30 inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>
                  {initialLoading && services.length === 0
                    ? translateText('Syncing Nodes...')
                    : `${totalHealthy}/${services.length} ${translateText('Nodes Operational')}`}
                </span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-relaxed">
              {translateText(
                'Real-time socket heartbeats, MySQL pools, MinIO S3 storage, and API latency benchmarks.'
              )}
            </p>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-2 shrink-0">
          {lastRefreshed && (
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium hidden sm:inline bg-slate-50 dark:bg-slate-800/80 px-2.5 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700/80 font-mono">
              {translateText('Last Ping')}: {lastRefreshed.toLocaleTimeString()}
            </span>
          )}
          <a
            href="/status"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>{translateText('Public Status Page')}</span>
          </a>
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => fetchTelemetry(true)}
            disabled={refreshing}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm shadow-blue-600/20 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>
              {refreshing ? translateText('Pinging Cluster...') : translateText('Ping Cluster')}
            </span>
          </motion.button>
        </div>
      </motion.div>

      {/* 2. Compact 4-Column Dynamic KPI Telemetry Cards */}
      <InfrastructureKpiCards
        services={services}
        totalHealthy={totalHealthy}
        avgLatency={avgLatency}
        telemetry={telemetry}
        loading={initialLoading}
      />

      {/* 3. Full-Width Telemetry Studio Navigation Bar */}
      <div className="bg-white dark:bg-[#111827] px-3 py-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar py-0.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{translateText(tab.label)}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-black font-mono tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="hidden xl:flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 px-2 shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>{translateText('Real-Time Socket Telemetry')}</span>
        </div>
      </div>

      {/* 4. Full-Width Active Tab Viewport */}
      <div className="w-full min-w-0">
        {activeTab === 'microservices' ? (
          <InfrastructureServicesTable services={services} loading={initialLoading} />
        ) : activeTab === 'databases' ? (
          <DatabaseTelemetryView
            telemetry={telemetry}
            refreshing={refreshing}
            onRefresh={() => fetchTelemetry(true)}
          />
        ) : activeTab === 'storage' ? (
          <MinioStorageGovernanceView />
        ) : activeTab === 'queues' ? (
          <QueueMonitorView />
        ) : activeTab === 'deliveries' ? (
          <PlatformDeliveriesView />
        ) : activeTab === 'backups' ? (
          <BackupsAndExportsView />
        ) : (
          <SlowQueriesAndErrorsView />
        )}
      </div>
    </div>
  );
}
