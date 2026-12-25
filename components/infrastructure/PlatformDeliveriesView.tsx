/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Infrastructure view to match unique.md
 */

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RefreshCw,
  RotateCcw,
  Eye,
  X,
  Webhook,
  ArrowDownLeft,
  ArrowUpRight,
  Loader2,
} from 'lucide-react';
import {
  PlatformDeliveryLogItem,
  getPlatformDeliveriesApi,
  getPlatformDeliveryDetailApi,
  replayPlatformDeliveryApi,
} from '@/lib/api/billing';
import { useToast, useTranslation } from '@/components/common';

export function PlatformDeliveriesView() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [deliveries, setDeliveries] = useState<PlatformDeliveryLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [direction, setDirection] = useState<'' | 'inbound' | 'outbound'>('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<PlatformDeliveryLogItem | null>(null);
  const [replayingId, setReplayingId] = useState<string | number | null>(null);

  useEffect(() => {
    if (!selected) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelected(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selected]);

  const loadDeliveries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getPlatformDeliveriesApi({
        direction: direction || undefined,
        status: statusFilter || undefined,
        per_page: 50,
      });
      const authRows = Array.isArray(res?.data) ? res.data : [];
      const opsRows = Array.isArray(res?.operations_deliveries) ? res.operations_deliveries : [];
      setDeliveries([...authRows, ...opsRows]);
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : translateText('Failed to load delivery logs.')
      );
    } finally {
      setLoading(false);
    }
  }, [direction, statusFilter, toast, translateText]);

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries]);

  const handleInspect = async (item: PlatformDeliveryLogItem) => {
    setSelected(item);
    try {
      const res = await getPlatformDeliveryDetailApi(item.id);
      if (res?.data) setSelected(res.data);
    } catch {
      // Keep summary item if detail lookup fails
    }
  };

  const handleReplay = async (item: PlatformDeliveryLogItem) => {
    setReplayingId(item.id);
    try {
      const res = (await replayPlatformDeliveryApi(item.id)) as {
        data?: { status?: string };
      } | null;
      const resultStatus = res?.data?.status || 'replayed';
      if (resultStatus === 'duplicate') {
        toast.info(
          translateText('Delivery was already settled; duplicate replay skipped safely.')
        );
      } else {
        toast.success(
          `${translateText('Delivery')} #${item.id} ${translateText('replayed')} (${translateText(
            resultStatus
          )}).`
        );
      }
      loadDeliveries();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : translateText('Replay requires manual investigation.')
      );
    } finally {
      setReplayingId(null);
    }
  };

  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden w-full">
      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Webhook className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <h2 className="text-sm font-black text-slate-900 dark:text-slate-50">
            {translateText('Webhook & Notification Delivery Logs')}
          </h2>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono tabular-nums">
            {deliveries.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={direction}
            onChange={(e) => setDirection(e.target.value as '' | 'inbound' | 'outbound')}
            aria-label={translateText('Filter by direction')}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/70 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          >
            <option value="">{translateText('All Directions')}</option>
            <option value="inbound">{translateText('Inbound Webhooks')}</option>
            <option value="outbound">{translateText('Outbound Alerts')}</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label={translateText('Filter by status')}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/70 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          >
            <option value="">{translateText('All Statuses')}</option>
            <option value="delivered">{translateText('Delivered')}</option>
            <option value="completed">{translateText('Completed')}</option>
            <option value="failed">{translateText('Failed')}</option>
            <option value="rejected">{translateText('Rejected')}</option>
            <option value="pending">{translateText('Pending')}</option>
          </select>
          <button
            type="button"
            onClick={loadDeliveries}
            disabled={loading}
            className="px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{translateText('Refresh')}</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/90 dark:bg-slate-900/70 border-b border-slate-200/80 dark:border-slate-800 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="px-4 py-2.5">{translateText('Event / Provider')}</th>
              <th className="px-4 py-2.5">{translateText('Direction')}</th>
              <th className="px-4 py-2.5">{translateText('Status')}</th>
              <th className="px-4 py-2.5">{translateText('HTTP / Attempts')}</th>
              <th className="px-4 py-2.5">{translateText('Timestamp')}</th>
              <th className="px-4 py-2.5 text-right">{translateText('Actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
            {loading ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-slate-400 dark:text-slate-500 font-semibold"
                >
                  <div className="inline-flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
                    <span>{translateText('Loading platform deliveries...')}</span>
                  </div>
                </td>
              </tr>
            ) : deliveries.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-slate-400 dark:text-slate-500 font-semibold"
                >
                  {translateText('No delivery records match the current filters.')}
                </td>
              </tr>
            ) : (
              deliveries.map((item) => {
                const isOk = ['delivered', 'completed', 'replayed', 'processed'].includes(
                  item.status
                );
                const isFail = ['failed', 'rejected'].includes(item.status);
                return (
                  <tr
                    key={String(item.id)}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="px-4 py-2.5">
                      <div className="font-bold text-slate-900 dark:text-slate-50">
                        {item.event_type}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {item.provider} {item.source_service ? `• ${item.source_service}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                        {item.direction === 'inbound' ? (
                          <ArrowDownLeft className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        )}
                        {translateText(item.direction)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                          isOk
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                            : isFail
                              ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
                              : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                        }`}
                      >
                        {translateText(item.status)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                      {item.http_status ?? '—'} • {item.attempts}x
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-500 dark:text-slate-400">
                      {item.created_at ? new Date(item.created_at).toLocaleString() : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleInspect(item)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer transition-colors"
                          title={translateText('Inspect Redacted Payload')}
                          aria-label={translateText('Inspect Redacted Payload')}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={replayingId === item.id}
                          onClick={() => handleReplay(item)}
                          className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-600 text-blue-700 dark:text-blue-300 hover:text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <RotateCcw
                            className={`w-3 h-3 ${replayingId === item.id ? 'animate-spin' : ''}`}
                          />
                          <span>{translateText('Replay')}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Delivery Payload Inspector Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl w-full max-w-xl max-h-[80vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-slate-900 dark:text-slate-50">
                    {translateText('Delivery')} #{selected.id}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                    {selected.provider} • {selected.event_type} • {translateText(selected.status)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label={translateText('Close modal')}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 overflow-y-auto space-y-3 text-xs custom-scrollbar">
                {selected.last_error && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-semibold">
                    {translateText('Error')}: {selected.last_error}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70">
                    <span className="text-slate-400 dark:text-slate-500 block font-bold uppercase text-[10px]">
                      {translateText('Idempotency Key')}
                    </span>
                    <span className="font-mono text-slate-800 dark:text-slate-200 break-all">
                      {selected.idempotency_key || '—'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70">
                    <span className="text-slate-400 dark:text-slate-500 block font-bold uppercase text-[10px]">
                      {translateText('Trace / Request ID')}
                    </span>
                    <span className="font-mono text-slate-800 dark:text-slate-200 break-all">
                      {selected.trace_id || selected.request_id || '—'}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-1.5">
                    {translateText('Sanitized Payload')}
                  </span>
                  <pre className="p-3 rounded-xl bg-slate-900 dark:bg-slate-950 border border-slate-800 text-slate-100 text-[11px] font-mono overflow-x-auto custom-scrollbar">
                    {JSON.stringify(selected.sanitized_payload ?? {}, null, 2)}
                  </pre>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
