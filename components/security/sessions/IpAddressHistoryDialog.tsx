'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  X,
  Globe,
  MapPin,
  Clock,
  ShieldAlert,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertTriangle,
  History,
} from 'lucide-react';
import {
  getUserSessionIpHistoryApi,
  SessionIpHistoryItem,
} from '@/lib/api/sessions';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';
import { formatLocationSource } from './sessionHelpers';

export interface IpAddressHistoryDialogProps {
  open: boolean;
  sessionId: string | number | null;
  sessionLabel?: string;
  onClose: () => void;
}

export const IpAddressHistoryDialog: React.FC<IpAddressHistoryDialogProps> = ({
  open,
  sessionId,
  sessionLabel,
  onClose,
}) => {
  const { translateText } = useTranslation();
  const [items, setItems] = useState<SessionIpHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loginIp, setLoginIp] = useState<string | null>(null);
  const [latestIp, setLatestIp] = useState<string | null>(null);

  const loadHistory = useCallback(
    async (targetPage: number, signal?: AbortSignal) => {
      if (!sessionId) return;
      try {
        setLoading(true);
        setError(null);
        const res = await getUserSessionIpHistoryApi(
          sessionId,
          { page: targetPage, per_page: 10 },
          { signal }
        );
        if (signal?.aborted) return;

        const rows = Array.isArray(res?.data) ? res.data : [];
        // Ensure latest changes are sorted first
        const sorted = [...rows].sort((a, b) => {
          const ta = new Date(a.observed_at).getTime();
          const tb = new Date(b.observed_at).getTime();
          return tb - ta;
        });

        setItems(sorted);
        setLastPage(res?.meta?.last_page ?? 1);
        setTotal(res?.meta?.total ?? sorted.length);
        setLoginIp(res?.meta?.login_ip_address ?? null);
        setLatestIp(res?.meta?.last_ip_address ?? null);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        const msg = err instanceof Error ? err.message : translateText('Failed to load IP address history.');
        setError(msg);
        setItems([]);
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [sessionId, translateText]
  );

  useEffect(() => {
    if (!open || !sessionId) return;
    setPage(1);
  }, [open, sessionId]);

  useEffect(() => {
    if (!open || !sessionId) return;
    const controller = new AbortController();
    loadHistory(page, controller.signal);
    return () => controller.abort();
  }, [open, sessionId, page, loadHistory]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !sessionId) return null;

  return (
    <Portal>
      <div
        className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ip-history-dialog-title"
      >
        <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-blue-500/10 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20 flex items-center justify-center shrink-0">
                <History className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2
                  id="ip-history-dialog-title"
                  className="text-base font-black text-slate-900 dark:text-slate-100 truncate"
                >
                  {translateText('IP Address History')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
                  {sessionLabel || `${translateText('Session')}: ${sessionId}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => loadHistory(page)}
                disabled={loading}
                className="p-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                title={translateText('Refresh IP history')}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label={translateText('Close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Summary Strip */}
          {(latestIp || loginIp) && (
            <div className="px-6 py-3 bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-200/60 dark:border-slate-800 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
              <div>
                <span className="text-slate-500 dark:text-slate-400 font-semibold">
                  {translateText('Latest IP')}:{' '}
                </span>
                <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                  {latestIp || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 font-semibold">
                  {translateText('Login IP')}:{' '}
                </span>
                <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                  {loginIp || '—'}
                </span>
              </div>
              <div className="ml-auto text-slate-500 dark:text-slate-400 font-semibold">
                {total} {translateText(total === 1 ? 'record' : 'records')}
              </div>
            </div>
          )}

          {/* Body */}
          <div className="flex-1 overflow-auto p-6">
            {loading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin text-brand" />
                <span className="text-xs font-semibold">{translateText('Loading IP address history...')}</span>
              </div>
            ) : error ? (
              <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
                <AlertTriangle className="w-7 h-7 text-rose-500" />
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 max-w-md">{error}</p>
                <button
                  type="button"
                  onClick={() => loadHistory(page)}
                  className="px-3.5 py-1.5 rounded-xl bg-brand text-white text-xs font-bold cursor-pointer"
                >
                  {translateText('Retry')}
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="py-12 text-center space-y-1">
                <Globe className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  {translateText('No IP changes recorded for this session yet.')}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 pr-3">{translateText('Previous IP')}</th>
                      <th className="py-2.5 px-3">{translateText('New IP')}</th>
                      <th className="py-2.5 px-3">{translateText('Location')}</th>
                      <th className="py-2.5 px-3">{translateText('Location Source')}</th>
                      <th className="py-2.5 px-3">{translateText('ISP / ASN')}</th>
                      <th className="py-2.5 px-3">{translateText('Changed At')}</th>
                      <th className="py-2.5 pl-3">{translateText('Risk Level')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                    {items.map((row) => {
                      const locSource = formatLocationSource(row.location_source);
                      return (
                        <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                          <td className="py-3 pr-3 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {row.previous_ip_address || translateText('Initial Login')}
                          </td>
                          <td className="py-3 px-3 font-mono text-[11px] font-bold text-slate-900 dark:text-slate-100">
                            {row.ip_address}
                          </td>
                          <td className="py-3 px-3 text-slate-700 dark:text-slate-300">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                              {row.location || translateText('Unknown')}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              title={translateText(locSource.description)}
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                locSource.type === 'gps'
                                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                                  : locSource.type === 'ip'
                                    ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/30'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              {locSource.label}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-[11px] text-slate-500 dark:text-slate-400">
                            {row.isp_asn || '—'}
                          </td>
                          <td className="py-3 px-3 text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                              {row.observed_at ? new Date(row.observed_at).toLocaleString() : '—'}
                            </span>
                          </td>
                          <td className="py-3 pl-3">
                            {row.risk_level ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                                <ShieldAlert className="w-3 h-3" />
                                {row.risk_level}
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Pagination Footer */}
          {lastPage > 1 && (
            <div className="px-6 py-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-semibold">
                {translateText('Page')} {page} / {lastPage}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold disabled:opacity-40 cursor-pointer flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  {translateText('Prev')}
                </button>
                <button
                  type="button"
                  disabled={page >= lastPage || loading}
                  onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold disabled:opacity-40 cursor-pointer flex items-center gap-1"
                >
                  {translateText('Next')}
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Portal>
  );
};
