/**
 * Author: Antigravity Team
 * Date: 2026-12-16
 * Task: Organization-FE-10 - Workspace Audit Trail & Activity Viewer
 */

'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ShieldCheck, RefreshCw, Search } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';

interface AuditRow {
  id: string | number;
  user_name?: string;
  actor_name?: string;
  action: string;
  module?: string;
  ip_address?: string;
  created_at?: string;
}

export function WorkspaceAuditTrailTab() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/audit-logs?per_page=100');
      const rows = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setLogs(rows);
    } catch (err: any) {
      setError(err?.message || 'Unable to load workspace audit logs.');
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        (l.action || '').toLowerCase().includes(q) ||
        (l.module || '').toLowerCase().includes(q) ||
        (l.user_name || l.actor_name || '').toLowerCase().includes(q) ||
        (l.ip_address || '').toLowerCase().includes(q)
    );
  }, [logs, search]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-brand" />
          <div>
            <h2 className="text-sm font-black text-slate-900">Workspace Audit Trail</h2>
            <p className="text-[11px] text-slate-500">
              Immutable security activity log scoped strictly to your organization
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter actor, action, IP..."
              className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium w-48 focus:outline-none focus:border-brand"
            />
          </div>
          <button
            type="button"
            onClick={loadLogs}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="mx-5 mt-3 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {error}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[10px] font-black uppercase tracking-wider text-slate-500">
              <th className="px-4 py-2.5">Actor</th>
              <th className="px-4 py-2.5">Action</th>
              <th className="px-4 py-2.5">Module</th>
              <th className="px-4 py-2.5">IP Address</th>
              <th className="px-4 py-2.5">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-400 font-semibold">
                  Loading workspace audit trail...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-400 font-semibold">
                  No audit events found.
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr key={String(row.id)} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 font-bold text-slate-900">
                    {row.user_name || row.actor_name || 'System'}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-slate-700">{row.action}</td>
                  <td className="px-4 py-2.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-600">
                      {row.module || 'organization'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-500">{row.ip_address || '—'}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-500">
                    {row.created_at ? new Date(row.created_at).toLocaleString() : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
