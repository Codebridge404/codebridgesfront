/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Organization-15 - Workspace Full Data Export & Compliance Archive Tab
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Archive, Download, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
import { getTenantExportsApi, createTenantExportApi, downloadTenantExportApi } from '@/lib/api/organizationSuite';

export function WorkspaceDataExportTab() {
  const { translateText } = useTranslation();
  const [exportsList, setExportsList] = useState<Array<{ id: number; reference: string; format: string; status: string; record_count: number; created_at: string }>>([]);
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
      setNotice(translateText('Compliance archive generated and ready for download.'));
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Export request failed.'));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2"><Archive className="w-4 h-4 text-brand" />{translateText('Workspace Data Export & Backup Center')}</h3>
          <p className="text-xs text-slate-500">{translateText('Download a complete JSON compliance archive of your tenant workspace records.')}</p>
        </div>
        <button type="button" disabled={creating} onClick={handleRequest} className="px-3.5 py-2 rounded-xl text-xs font-bold bg-brand text-white hover:bg-brand-hover disabled:opacity-50 flex items-center gap-1.5">
          {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Archive className="w-3.5 h-3.5" />}
          {translateText('Request Full Export')}
        </button>
      </div>
      {error && <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}
      {notice && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">{notice}</div>}
      {loading ? <div className="py-4 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" /></div> : (
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b"><tr><th className="px-3 py-2 text-left">{translateText('Reference')}</th><th className="px-3 py-2 text-left">{translateText('Created')}</th><th className="px-3 py-2 text-right">{translateText('Records')}</th><th className="px-3 py-2 text-left">{translateText('Status')}</th><th className="px-3 py-2 text-right">{translateText('Actions')}</th></tr></thead>
          <tbody className="divide-y">
            {exportsList.length === 0 ? <tr><td colSpan={5} className="py-6 text-center text-slate-400">{translateText('No export archives generated yet.')}</td></tr> : exportsList.map((ex) => (
              <tr key={ex.id}>
                <td className="px-3 py-2 font-mono font-bold">{ex.reference}</td>
                <td className="px-3 py-2 font-mono text-slate-500">{String(ex.created_at).slice(0, 19).replace('T', ' ')}</td>
                <td className="px-3 py-2 text-right font-mono">{ex.record_count}</td>
                <td className="px-3 py-2"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-700">{translateText(ex.status)}</span></td>
                <td className="px-3 py-2 text-right">
                  <button type="button" onClick={async () => { setError(null); try { await downloadTenantExportApi(ex.id, ex.reference); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Download failed.')); } }} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold inline-flex items-center gap-1"><Download className="w-3 h-3" />{translateText('Download')}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
