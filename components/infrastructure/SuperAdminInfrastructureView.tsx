/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: SuperAdmin Frontend Part B - Add Backups & Exports and Slow Queries & 5xx tabs (FE #20, #39, #40)
 */
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Server, RefreshCw, Database, Sparkles, CheckCircle2, HardDrive, Layers, Webhook, Archive, Activity } from 'lucide-react';
import { INITIAL_SERVICES, ServiceStatus } from './types';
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
import { StudioSubSidebar } from '@/components/common/StudioSubSidebar';

export function SuperAdminInfrastructureView() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [services, setServices] = useState<ServiceStatus[]>(INITIAL_SERVICES);
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [activeTab, setActiveTab] = useState<'microservices' | 'databases' | 'storage' | 'queues' | 'deliveries' | 'backups' | 'slow-queries'>('microservices');

  const fetchTelemetry = useCallback(async (isManual = false) => {
    try {
      setRefreshing(true);
      const res = await getInfrastructureTelemetryApi();
      if (res?.success && res.data) {
        setTelemetry(res.data);
        if (Array.isArray(res.data.services) && res.data.services.length > 0) {
          setServices(res.data.services as ServiceStatus[]);
        }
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
    }
  }, [toast]);

  useEffect(() => {
    fetchTelemetry(false);
  }, [fetchTelemetry]);

  const totalHealthy = services.filter((s) => s.status === 'healthy').length;
  const avgLatency = services.length > 0
    ? Math.round(services.reduce((acc, curr) => acc + curr.latency, 0) / services.length)
    : 1;

  return (
    <div className="flex flex-col gap-3 w-full font-sans md:h-[calc(100vh-5.5rem)] md:overflow-hidden pb-4 md:pb-0">
      {/* 1. Pinned Top Section: Compact OONE Command Header + KPI Strip */}
      <div className="shrink-0 space-y-2.5">
        <div className="bg-white border border-slate-200/80 rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-subtle text-brand border border-brand-border/60 flex items-center justify-center shrink-0">
              <Server className="w-4.5 h-4.5 text-brand" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-black text-slate-900 tracking-tight">
                  {translateText('Server Health & Telemetry')}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[0.6875rem] font-extrabold bg-brand-subtle text-brand border border-brand-border/60 inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-brand" />
                  {translateText('Live Telemetry')}
                </span>
                <span className="text-[0.6875rem] font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/80 inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>
                    {totalHealthy}/{services.length} {translateText('Nodes Operational')}
                  </span>
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                {translateText(
                  'Real-time socket heartbeats, MySQL pools, MinIO S3 storage, and API latency benchmarks.'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-xs text-slate-500 font-medium hidden sm:inline bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200/80 font-mono">
              {translateText('Last Ping')}: {lastRefreshed.toLocaleTimeString()}
            </span>
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => fetchTelemetry(true)}
              disabled={refreshing}
              className="px-3.5 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>
                {refreshing
                  ? translateText('Pinging Cluster...')
                  : translateText('Ping Cluster')}
              </span>
            </motion.button>
          </div>
        </div>

        {/* 2. Pinned Compact 4-Column Dynamic KPI Telemetry Cards */}
        <InfrastructureKpiCards
          services={services}
          totalHealthy={totalHealthy}
          avgLatency={avgLatency}
          telemetry={telemetry}
        />
      </div>

      {/* 3. Pinned Sub-Sidebar + Independently Scrollable Content Viewport */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-3.5 items-stretch md:overflow-hidden">
        <div className="shrink-0 md:overflow-y-auto custom-scrollbar">
          <StudioSubSidebar
            title="Telemetry Studio"
            subtitle="Cluster & Infrastructure Health"
            activeId={activeTab}
            onChange={setActiveTab}
            items={[
              {
                id: 'microservices',
                label: 'Containers & Services',
                description: 'Live microservice nodes & latency',
                icon: Server,
                badge: services.length,
              },
              {
                id: 'databases',
                label: 'Dual Databases',
                description: 'Auth & Operations MySQL pools',
                icon: Database,
              },
              {
                id: 'storage',
                label: 'MinIO / S3 Storage',
                description: 'Object storage buckets & usage',
                icon: HardDrive,
              },
              {
                id: 'queues',
                label: 'Queues & Cron',
                description: 'Horizon workers & scheduled jobs',
                icon: Layers,
              },
              {
                id: 'deliveries',
                label: 'Delivery Logs & Replay',
                description: 'Webhooks, alerts & 1-click replay',
                icon: Webhook,
              },
              {
                id: 'backups',
                label: 'Backups & Exports',
                description: 'System snapshots & tenant archives',
                icon: Archive,
              },
              {
                id: 'slow-queries',
                label: 'Slow Queries & 5xx',
                description: 'Latency traces & error log explorer',
                icon: Activity,
              },
            ]}
            footer={
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span className="truncate">{translateText('Real-Time Socket Telemetry')}</span>
              </div>
            }
          />
        </div>

        <div className="flex-1 min-w-0 min-h-0 w-full md:overflow-y-auto custom-scrollbar md:pr-1 pb-4">
          {activeTab === 'microservices' ? (
            <InfrastructureServicesTable services={services} />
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
    </div>
  );
}
