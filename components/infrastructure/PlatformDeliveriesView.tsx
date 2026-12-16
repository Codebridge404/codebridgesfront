/**
 * Author: Antigravity Team
 * Date: 2026-12-16
 * Task: SuperAdmin-FE-38 - Webhook & Notification Delivery Inspector
 */

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, RotateCcw, Eye, X, Webhook, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import {
  PlatformDeliveryLogItem,
  getPlatformDeliveriesApi,
  getPlatformDeliveryDetailApi,
  replayPlatformDeliveryApi,
} from '@/lib/api/billing';
import { useToast } from '@/components/common';

export function PlatformDeliveriesView() {
  const toast = useToast();
  const [deliveries, setDeliveries] = useState<PlatformDeliveryLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [direction, setDirection] = useState<'' | 'inbound' | 'outbound'>('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<PlatformDeliveryLogItem | null>(null);
  const [replayingId, setReplayingId] = useState<string | number | null>(null);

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
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load delivery logs.');
    } finally {
      setLoading(false);
    }
  }, [direction, statusFilter, toast]);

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
      const res: any = await replayPlatformDeliveryApi(item.id);
      const resultStatus = res?.data?.status || 'replayed';
      if (resultStatus === 'duplicate') {
        toast.info('Delivery was already settled; duplicate replay skipped safely.');
      } else {
        toast.success(`Delivery #${item.id} replayed (${resultStatus}).`);
      }
      loadDeliveries();
    } catch (err: any) {
      toast.error(err?.message || 'Replay requires manual investigation.');
    } finally {
      setReplayingId(null);
    }
  };

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Webhook className="w-4 h-4 text-brand" />
          <h2 className="text-sm font-black text-slate-900">Webhook &amp; Notification Delivery Logs</h2>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
            {deliveries.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={direction}
            onChange={(e) => setDirection(e.target.value as any)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700"
          >
            <option value="">All Directions</option>
            <option value="inbound">Inbound Webhooks</option>
            <option value="outbound">Outbound Alerts</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="delivered">Delivered</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="rejected">Rejected</option>
            <option value="pending">Pending</option>
          </select>
          <button
            type="button"
            onClick={loadDeliveries}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[10px] font-black uppercase tracking-wider text-slate-500">
              <th className="px-4 py-2.5">Event / Provider</th>
              <th className="px-4 py-2.5">Direction</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">HTTP / Attempts</th>
              <th className="px-4 py-2.5">Timestamp</th>
              <th className="px-4 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-400 font-semibold">
                  Loading platform deliveries...
                </td>
              </tr>
            ) : deliveries.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-400 font-semibold">
                  No delivery records match the current filters.
                </td>
              </tr>
            ) : (
              deliveries.map((item) => {
                const isOk = ['delivered', 'completed', 'replayed', 'processed'].includes(item.status);
                const isFail = ['failed', 'rejected'].includes(item.status);
                return (
                  <tr key={String(item.id)} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5">
                      <div className="font-bold text-slate-900">{item.event_type}</div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {item.provider} {item.source_service ? `• ${item.source_service}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700">
                        {item.direction === 'inbound' ? (
                          <ArrowDownLeft className="w-3.5 h-3.5 text-blue-600" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5 text-indigo-600" />
                        )}
                        {item.direction}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          isOk
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : isFail
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">
                      {item.http_status ?? '—'} • {item.attempts}x
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-500">
                      {item.created_at ? new Date(item.created_at).toLocaleString() : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleInspect(item)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-brand cursor-pointer"
                          title="Inspect Redacted Payload"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={replayingId === item.id}
                          onClick={() => handleReplay(item)}
                          className="px-2.5 py-1 rounded-lg bg-brand-subtle hover:bg-brand text-brand hover:text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <RotateCcw className={`w-3 h-3 ${replayingId === item.id ? 'animate-spin' : ''}`} />
                          Replay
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

      {selected && (
        <div
          className="fixed inset-0 z-[80] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[80vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900">Delivery #{selected.id}</h3>
                <p className="text-[11px] text-slate-500 font-mono">
                  {selected.provider} • {selected.event_type} • {selected.status}
                </p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3 text-xs">
              {selected.last_error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  Error: {selected.last_error}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block font-bold uppercase text-[10px]">Idempotency Key</span>
                  <span className="font-mono text-slate-800 break-all">{selected.idempotency_key || '—'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block font-bold uppercase text-[10px]">Trace / Request ID</span>
                  <span className="font-mono text-slate-800 break-all">{selected.trace_id || selected.request_id || '—'}</span>
                </div>
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1.5">
                  Sanitized Payload
                </span>
                <pre className="p-3 rounded-xl bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto">
                  {JSON.stringify(selected.sanitized_payload ?? {}, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
