/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 1 — Super Admin Frontend Enhancements (#43-#45)
 */
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Database,
  HardDrive,
  Layers,
  RefreshCw,
  RotateCcw,
  Server,
  ServerCrash,
} from 'lucide-react';
import {
  getQueueMonitorOverviewApi,
  retryFailedQueueJobApi,
  ServiceQueueMonitorNode,
} from '@/lib/api/infrastructure';
import { getRedisHealthApi, RedisHealthData } from '@/lib/api';
import { useToast, useTranslation } from '@/components/common';

function statusBadgeClasses(status: string): string {
  switch (status) {
    case 'healthy':
      return 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30';
    case 'degraded':
    case 'stale':
      return 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30';
    case 'unavailable':
    case 'unhealthy':
    case 'down':
      return 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30';
    default:
      return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700';
  }
}

export function QueueMonitorView() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [services, setServices] = useState<ServiceQueueMonitorNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryingKey, setRetryingKey] = useState<string | null>(null);

  // #44 — Live Redis AOF & Horizon Self-Healing Health
  const [redisHealth, setRedisHealth] = useState<RedisHealthData | null>(null);
  const [redisLoading, setRedisLoading] = useState(true);
  const [redisRefreshing, setRedisRefreshing] = useState(false);
  const [redisError, setRedisError] = useState<string | null>(null);

  const fetchRedisHealth = useCallback(
    async (isManual = false) => {
      try {
        if (isManual) setRedisRefreshing(true);
        else setRedisLoading(true);
        setRedisError(null);

        const res = await getRedisHealthApi();
        if (res?.data) {
          setRedisHealth(res.data);
          if (isManual) {
            toast.success(translateText('Redis AOF & Horizon health refreshed.'));
          }
        } else {
          setRedisHealth(null);
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : translateText('Failed to load Redis AOF & Horizon health.');
        setRedisError(msg);
        if (isManual) toast.error(msg);
      } finally {
        setRedisLoading(false);
        setRedisRefreshing(false);
      }
    },
    [toast, translateText]
  );

  const fetchOverview = useCallback(
    async (isManual = false) => {
      try {
        if (isManual) setRefreshing(true);
        else setLoading(true);
        setError(null);

        const res = await getQueueMonitorOverviewApi();
        const list = res?.data?.services;
        if (Array.isArray(list)) {
          setServices(list);
          if (isManual) {
            toast.success(translateText('Queue & scheduler telemetry refreshed.'));
          }
        } else {
          setServices([]);
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : translateText('Failed to load queue monitor overview.');
        setError(msg);
        if (isManual) toast.error(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast, translateText]
  );

  useEffect(() => {
    fetchOverview(false);
    fetchRedisHealth(false);
  }, [fetchOverview, fetchRedisHealth]);

  const handleRetryJob = async (serviceName: string, jobId: string) => {
    const key = `${serviceName}:${jobId}`;
    try {
      setRetryingKey(key);
      const res = await retryFailedQueueJobApi(serviceName, jobId);
      toast.success(
        res?.message ||
          `${translateText('Queued retry for job')} ${jobId} (${serviceName}).`
      );
      await fetchOverview(false);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : `${translateText('Failed to retry job')} ${jobId}.`
      );
    } finally {
      setRetryingKey(null);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 w-full">
        {[0, 1].map((idx) => (
          <div
            key={idx}
            className="h-56 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 p-5 animate-pulse space-y-4"
          >
            <div className="h-5 w-40 bg-slate-200 dark:bg-slate-800 rounded-lg" />
            <div className="grid grid-cols-3 gap-3">
              <div className="h-16 bg-slate-200/80 dark:bg-slate-800/80 rounded-xl" />
              <div className="h-16 bg-slate-200/80 dark:bg-slate-800/80 rounded-xl" />
              <div className="h-16 bg-slate-200/80 dark:bg-slate-800/80 rounded-xl" />
            </div>
            <div className="h-20 bg-slate-200/60 dark:bg-slate-800/60 rounded-xl" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3 w-full">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] rounded-2xl px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
          <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>
            {translateText('Cross-Service Queue Workers, Scheduler Heartbeats & Failed Jobs')}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            fetchOverview(true);
            fetchRedisHealth(false);
          }}
          disabled={refreshing}
          className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>
            {refreshing ? translateText('Refreshing...') : translateText('Refresh Queues')}
          </span>
        </button>
      </div>

      {/* #44: Live Redis AOF & Horizon Self-Healing Health Card */}
      <div className="relative overflow-hidden bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.06),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_60%)]"
        />

        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-black text-slate-900 dark:text-slate-50 tracking-tight">
                  {translateText('Redis AOF & Horizon Self-Healing Health')}
                </h3>
                {redisHealth && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                      redisHealth.overall_status === 'healthy'
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                        : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                    }`}
                  >
                    {translateText(redisHealth.overall_status)}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {translateText(
                  'Live persistence telemetry for Auth Redis, Operations Service, and Horizon queue workers.'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {redisHealth?.checked_at && (
              <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 px-2.5 py-1.5 rounded-xl">
                {translateText('Checked')}:{' '}
                {new Date(redisHealth.checked_at).toLocaleTimeString()}
              </span>
            )}
            <button
              type="button"
              onClick={() => fetchRedisHealth(true)}
              disabled={redisRefreshing || redisLoading}
              className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${redisRefreshing || redisLoading ? 'animate-spin' : ''}`}
              />
              <span>
                {redisRefreshing
                  ? translateText('Checking...')
                  : translateText('Refresh Redis')}
              </span>
            </button>
          </div>
        </div>

        {redisError ? (
          <div className="relative p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{redisError}</span>
          </div>
        ) : redisLoading ? (
          <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 animate-pulse">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={`redis-skel-${idx}`}
                className="h-20 rounded-xl bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70"
              />
            ))}
          </div>
        ) : redisHealth ? (
          <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {translateText('Auth Redis')}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border capitalize ${statusBadgeClasses(
                    redisHealth.auth_redis.status
                  )}`}
                >
                  {translateText(redisHealth.auth_redis.status)}
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 font-mono">
                {translateText('Memory')}:{' '}
                <strong className="font-black text-slate-900 dark:text-slate-50">
                  {redisHealth.auth_redis.used_memory_human || '—'}
                </strong>
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                  <HardDrive className="w-3 h-3" />
                  {translateText('AOF Persistence')}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                    redisHealth.auth_redis.aof_enabled === true
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                      : redisHealth.auth_redis.aof_enabled === false
                        ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {redisHealth.auth_redis.aof_enabled === true
                    ? translateText('ON')
                    : redisHealth.auth_redis.aof_enabled === false
                      ? translateText('OFF')
                      : translateText('Unknown')}
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {redisHealth.auth_redis.aof_enabled === true
                  ? translateText('Append-only durability active')
                  : redisHealth.auth_redis.aof_enabled === false
                    ? translateText('Append-only durability disabled')
                    : translateText('Durability state not reported')}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                  <Server className="w-3 h-3" />
                  {translateText('Operations Service')}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border capitalize ${statusBadgeClasses(
                    redisHealth.operations_service.status
                  )}`}
                >
                  {translateText(redisHealth.operations_service.status)}
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {translateText('Downstream microservice health probe')}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {translateText('Horizon Queue')}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold font-mono bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-500/30">
                  {redisHealth.horizon.queue_connection || '—'}
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate font-mono">
                {translateText('Scheduler')}:{' '}
                {redisHealth.horizon.scheduler_last_seen
                  ? new Date(redisHealth.horizon.scheduler_last_seen).toLocaleTimeString()
                  : translateText('Not reported')}
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {services.length === 0 && !error ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-10 text-center text-xs font-semibold text-slate-400 dark:text-slate-500">
          {translateText('No queue workers reported.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {services.map((svc) => (
            <div
              key={svc.name}
              className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-black text-slate-900 dark:text-slate-50">
                      {svc.name}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold border ${
                        svc.reachable
                          ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                          : 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
                      }`}
                    >
                      {svc.reachable
                        ? translateText('Reachable')
                        : translateText('Unreachable')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    {translateText('Connection')}:{' '}
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      {svc.queue.connection}
                    </span>
                    {svc.message ? ` — ${svc.message}` : ''}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold border inline-flex items-center gap-1 ${statusBadgeClasses(
                      svc.queue.worker_status
                    )}`}
                  >
                    <Activity className="w-3 h-3" />
                    {translateText('Worker')}: {translateText(svc.queue.worker_status)}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold border inline-flex items-center gap-1 ${statusBadgeClasses(
                      svc.scheduler.status
                    )}`}
                  >
                    <Clock className="w-3 h-3" />
                    {translateText('Cron')}: {translateText(svc.scheduler.status)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="px-3 py-2 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
                  <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    {translateText('Pending Jobs')}
                  </p>
                  <p className="text-base font-black text-slate-900 dark:text-slate-50 mt-0.5 tabular-nums">
                    {svc.queue.pending_jobs === null ? '—' : svc.queue.pending_jobs}
                  </p>
                </div>
                <div className="px-3 py-2 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
                  <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    {translateText('Failed Jobs')}
                  </p>
                  <p
                    className={`text-base font-black mt-0.5 tabular-nums ${
                      (svc.queue.failed_jobs ?? 0) > 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-900 dark:text-slate-50'
                    }`}
                  >
                    {svc.queue.failed_jobs === null ? '—' : svc.queue.failed_jobs}
                  </p>
                </div>
                <div className="px-3 py-2 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
                  <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    {translateText('Last Heartbeat')}
                  </p>
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-1 truncate font-mono">
                    {svc.scheduler.last_heartbeat_at
                      ? new Date(svc.scheduler.last_heartbeat_at).toLocaleTimeString()
                      : translateText('Not reported')}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <ServerCrash className="w-3.5 h-3.5 text-rose-500" />
                  <span>
                    {translateText('Recent Failed Jobs')} ({svc.queue.recent_failed_jobs.length})
                  </span>
                </p>

                {svc.queue.recent_failed_jobs.length === 0 ? (
                  <div className="p-3.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-500/10 border border-emerald-200/60 dark:border-emerald-500/25 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {translateText('No failed jobs recorded on')} {svc.name}.
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
                    {svc.queue.recent_failed_jobs.map((job) => {
                      const key = `${svc.name}:${job.id}`;
                      const isRetrying = retryingKey === key;
                      return (
                        <div
                          key={job.uuid || job.id}
                          className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-black text-slate-900 dark:text-slate-50 truncate">
                                {job.job_name}
                              </span>
                              <span className="px-1.5 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold font-mono">
                                #{job.id} · {job.queue}
                              </span>
                            </div>
                            <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium line-clamp-2">
                              {job.error_summary}
                            </p>
                            {job.failed_at && (
                              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                                {translateText('Failed at')}{' '}
                                {new Date(job.failed_at).toLocaleString()}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRetryJob(svc.name, job.id)}
                            disabled={isRetrying}
                            className="px-2.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-600 text-blue-700 dark:text-blue-300 hover:text-white text-[11px] font-extrabold transition-colors flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
                          >
                            <RotateCcw
                              className={`w-3 h-3 ${isRetrying ? 'animate-spin' : ''}`}
                            />
                            <span>
                              {isRetrying ? translateText('Retrying...') : translateText('Retry')}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
