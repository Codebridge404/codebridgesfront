/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Archive, Download, Loader2 } from 'lucide-react';
import { useToast, useTranslation } from '@/components/common';
import {
  getTenantExportsApi,
  createTenantExportApi,
  downloadTenantExportApi,
} from '@/lib/api/organizationSuite';

export function WorkspaceDataExportTab() {
  const toast = useToast();
  const { translateText } = useTranslation();
  const [exportsList, setExportsList] = useState<
    Array<{ id: number; reference: string; format: string; status: string; record_count: number; created_at: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getTenantExportsApi();
      setExportsList(Array.isArray(res?.data) ? res.data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load export archives.'));
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRequest = async () => {
    setCreating(true);
    setError(null);
    setNotice(null);
    try {
      await createTenantExportApi();
      const msg = translateText('Compliance archive generated and ready for download.');
      setNotice(msg);
      toast.success(msg);
      await load();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : translateText('Export request failed.');
      setError(msg);
      toast.error(msg);
    } finally {
      setCreating(false);
    }
  };

  const handleDownload = async (id: number, reference: string) => {
    setError(null);
    try {
      await downloadTenantExportApi(id, reference);
      toast.success(translateText('Export archive download started.'));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Download failed.');
      setError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="bg-white dark:bg-[#111827] p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-brand dark:text-blue-400 flex items-center justify-center shrink-0">
            <Archive className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              {translateText('Workspace Data Export & Backup Center')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {translateText(
                'Download a complete JSON compliance archive of your tenant workspace records.'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={creating}
          onClick={handleRequest}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-brand text-white hover:bg-brand-hover active:scale-[0.98] transition-all disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
        >
          {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Archive className="w-3.5 h-3.5" />}
          {translateText('Request Full Export')}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="py-6 text-center">
          <Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400 dark:text-slate-500" />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full text-xs">
            <thead className="bg-slate-50/70 dark:bg-slate-900/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-3.5 py-2.5 text-left">{translateText('Reference')}</th>
                <th className="px-3.5 py-2.5 text-left">{translateText('Created')}</th>
                <th className="px-3.5 py-2.5 text-right">{translateText('Records')}</th>
                <th className="px-3.5 py-2.5 text-left">{translateText('Status')}</th>
                <th className="px-3.5 py-2.5 text-right">{translateText('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-200">
              {exportsList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400 dark:text-slate-500 font-medium">
                    {translateText('No export archives generated yet.')}
                  </td>
                </tr>
              ) : (
                exportsList.map((ex) => (
                  <tr
                    key={ex.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-3.5 py-2.5 font-mono font-bold text-slate-900 dark:text-slate-100">
                      {ex.reference}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {String(ex.created_at).slice(0, 19).replace('T', ' ')}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                      {ex.record_count}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
                        {translateText(ex.status)}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDownload(ex.id, ex.reference)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold inline-flex items-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        {translateText('Download')}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
