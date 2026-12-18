/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Inventory-Phase-5 - Master Data Audit Trail (#34)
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
    <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-3">
      <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2"><History className="w-4 h-4 text-brand" />{translateText('Master Data Revision Audit Trail')}</h3>
      {error && <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}
      {loading ? <div className="py-4 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" /></div> : (
        <div className="overflow-x-auto max-h-72">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b"><tr><th className="px-3 py-2 text-left">{translateText('Timestamp')}</th><th className="px-3 py-2 text-left">{translateText('User')}</th><th className="px-3 py-2 text-left">{translateText('IP')}</th><th className="px-3 py-2 text-left">{translateText('Action')}</th><th className="px-3 py-2 text-left">{translateText('Target')}</th></tr></thead>
            <tbody className="divide-y">
              {logs.map((l) => <tr key={l.id}><td className="px-3 py-1.5 font-mono text-slate-500">{String(l.created_at).slice(0, 19).replace('T', ' ')}</td><td className="px-3 py-1.5">{l.user_name || '-'}</td><td className="px-3 py-1.5 font-mono text-slate-500">{l.ip_address || '-'}</td><td className="px-3 py-1.5 font-mono">{translateText(String(l.action).replace(/_/g, ' '))}</td><td className="px-3 py-1.5">{translateText(String(l.entity_type).replace(/_/g, ' '))} #{l.entity_id}</td></tr>)}
              {logs.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-slate-400">{translateText('No audit revisions recorded yet.')}</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
