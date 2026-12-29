/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { History, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
import { getInventoryAuditLogsApi } from '@/lib/api/inventorySuite';

export function InventorySecurityAuditPanel() {
  const { translateText } = useTranslation();
  const [logs, setLogs] = useState<Array<{ id: number; user_name?: string; ip_address?: string; entity_type: string; entity_id: string; action: string; created_at: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void getInventoryAuditLogsApi()
      .then((res) => {
        if (!cancelled) setLogs(Array.isArray(res?.data) ? res.data : []);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : translateText('Failed to load audit logs.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [translateText]);

  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-3 text-slate-900 dark:text-slate-100">
      <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2"><History className="w-4 h-4 text-brand" />{translateText('Master Data Revision Audit Trail')}</h3>
      {error && <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">{error}</div>}
      {loading ? <div className="py-4 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400 dark:text-slate-500" /></div> : (
        <div className="overflow-x-auto max-h-72">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"><tr><th className="px-3 py-2 text-left">{translateText('Timestamp')}</th><th className="px-3 py-2 text-left">{translateText('User')}</th><th className="px-3 py-2 text-left">{translateText('IP')}</th><th className="px-3 py-2 text-left">{translateText('Action')}</th><th className="px-3 py-2 text-left">{translateText('Target')}</th></tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {logs.map((l) => <tr key={l.id}><td className="px-3 py-1.5 font-mono text-slate-500 dark:text-slate-400">{String(l.created_at).slice(0, 19).replace('T', ' ')}</td><td className="px-3 py-1.5">{l.user_name || '-'}</td><td className="px-3 py-1.5 font-mono text-slate-500 dark:text-slate-400">{l.ip_address || '-'}</td><td className="px-3 py-1.5 font-mono">{translateText(String(l.action).replace(/_/g, ' '))}</td><td className="px-3 py-1.5">{translateText(String(l.entity_type).replace(/_/g, ' '))} #{l.entity_id}</td></tr>)}
              {logs.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-slate-400 dark:text-slate-500">{translateText('No audit revisions recorded yet.')}</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
