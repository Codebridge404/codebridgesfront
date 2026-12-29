/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Financial Suite Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Check, X, History, Loader2 } from 'lucide-react';
import { useTranslation, useToast } from '@/components/common';
import {
  getFinanceApprovalsApi,
  approveFinanceRequestApi,
  rejectFinanceRequestApi,
  getFinanceAuditLogsApi,
  type FinanceApproval,
  type FinanceAuditLog,
} from '@/lib/api/finance';

export function FinanceApprovalsAuditView() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [approvals, setApprovals] = useState<FinanceApproval[]>([]);
  const [logs, setLogs] = useState<FinanceAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [aRes, lRes] = await Promise.all([getFinanceApprovalsApi(), getFinanceAuditLogsApi()]);
      setApprovals(Array.isArray(aRes?.data) ? aRes.data : []);
      setLogs(Array.isArray(lRes?.data) ? lRes.data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load governance records.'));
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleDecision = async (id: number, decision: 'approve' | 'reject') => {
    setError(null);
    try {
      if (decision === 'approve') await approveFinanceRequestApi(id);
      else await rejectFinanceRequestApi(id);
      toast.success(translateText(decision === 'approve' ? 'Request approved.' : 'Request rejected.'));
      await loadData();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : translateText('Action failed.');
      setError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          {error}
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-3">
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-brand" />
          {translateText('Maker-Checker Approval Queue')}
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2 text-left font-bold uppercase">{translateText('Entity')}</th>
                <th className="px-3 py-2 text-left font-bold uppercase">{translateText('Reason')}</th>
                <th className="px-3 py-2 text-right font-bold uppercase">{translateText('Amount')}</th>
                <th className="px-3 py-2 text-left font-bold uppercase">{translateText('Status')}</th>
                <th className="px-3 py-2 text-right font-bold uppercase">{translateText('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center">
                    <Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" />
                  </td>
                </tr>
              ) : approvals.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400 dark:text-slate-500">
                    {translateText('No approval requests in queue.')}
                  </td>
                </tr>
              ) : (
                approvals.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-3 py-2 font-mono font-bold uppercase text-slate-900 dark:text-slate-100">
                      {translateText(a.entity_type)} #{a.entity_id}
                    </td>
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{a.reason || '-'}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      ${Number(a.amount).toFixed(2)}
                    </td>
                    <td className="px-3 py-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {translateText(a.status)}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right space-x-1">
                      {a.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDecision(a.id, 'approve')}
                            className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Check className="w-3 h-3" />
                            {translateText('Approve')}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecision(a.id, 'reject')}
                            className="px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <X className="w-3 h-3" />
                            {translateText('Reject')}
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-3">
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <History className="w-4 h-4 text-brand" />
          {translateText('Immutable Ledger Audit Log')}
        </h3>
        <div className="overflow-x-auto max-h-80">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2 text-left font-bold uppercase">{translateText('Timestamp')}</th>
                <th className="px-3 py-2 text-left font-bold uppercase">{translateText('User')}</th>
                <th className="px-3 py-2 text-left font-bold uppercase">{translateText('Action')}</th>
                <th className="px-3 py-2 text-left font-bold uppercase">{translateText('Target')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400 font-mono">
                    {String(l.created_at).slice(0, 19).replace('T', ' ')}
                  </td>
                  <td className="px-3 py-1.5 font-medium text-slate-800 dark:text-slate-200">
                    {l.user_name || (l.user_id ? `#${l.user_id}` : translateText('System'))}
                  </td>
                  <td className="px-3 py-1.5 font-mono text-slate-800 dark:text-slate-200">{l.action}</td>
                  <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400">
                    {l.entity_type ? translateText(l.entity_type) : '-'} #{l.entity_id}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
