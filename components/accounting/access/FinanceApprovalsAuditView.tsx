/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Financial-Phase-5 - Bilingual Maker-Checker Approvals & Audit Log (#22)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Check, X, History, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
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
  const [approvals, setApprovals] = useState<FinanceApproval[]>([]);
  const [logs, setLogs] = useState<FinanceAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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
    setNotice(null);
    try {
      if (decision === 'approve') await approveFinanceRequestApi(id);
      else await rejectFinanceRequestApi(id);
      setNotice(translateText(decision === 'approve' ? 'Request approved.' : 'Request rejected.'));
      await loadData();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Action failed.'));
    }
  };

  return (
    <div className="space-y-4">
      {error && <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}
      {notice && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">{notice}</div>}

      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-3">
        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-brand" />
          {translateText('Maker-Checker Approval Queue')}
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="px-3 py-2 text-left">{translateText('Entity')}</th>
                <th className="px-3 py-2 text-left">{translateText('Reason')}</th>
                <th className="px-3 py-2 text-right">{translateText('Amount')}</th>
                <th className="px-3 py-2 text-left">{translateText('Status')}</th>
                <th className="px-3 py-2 text-right">{translateText('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr><td colSpan={5} className="py-6 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" /></td></tr>
              ) : approvals.length === 0 ? (
                <tr><td colSpan={5} className="py-6 text-center text-slate-400">{translateText('No approval requests in queue.')}</td></tr>
              ) : approvals.map((a) => (
                <tr key={a.id}>
                  <td className="px-3 py-2 font-mono font-bold uppercase">{translateText(a.entity_type)} #{a.entity_id}</td>
                  <td className="px-3 py-2">{a.reason || '-'}</td>
                  <td className="px-3 py-2 text-right font-mono">${Number(a.amount).toFixed(2)}</td>
                  <td className="px-3 py-2"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100">{translateText(a.status)}</span></td>
                  <td className="px-3 py-2 text-right space-x-1">
                    {a.status === 'pending' && (
                      <>
                        <button type="button" onClick={() => handleDecision(a.id, 'approve')} className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold inline-flex items-center gap-1"><Check className="w-3 h-3" />{translateText('Approve')}</button>
                        <button type="button" onClick={() => handleDecision(a.id, 'reject')} className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold inline-flex items-center gap-1"><X className="w-3 h-3" />{translateText('Reject')}</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-3">
        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <History className="w-4 h-4 text-brand" />
          {translateText('Immutable Ledger Audit Log')}
        </h3>
        <div className="overflow-x-auto max-h-80">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="px-3 py-2 text-left">{translateText('Timestamp')}</th>
                <th className="px-3 py-2 text-left">{translateText('User')}</th>
                <th className="px-3 py-2 text-left">{translateText('Action')}</th>
                <th className="px-3 py-2 text-left">{translateText('Target')}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-3 py-1.5 text-slate-500 font-mono">{String(l.created_at).slice(0, 19).replace('T', ' ')}</td>
                  <td className="px-3 py-1.5 font-medium">{l.user_name || (l.user_id ? `#${l.user_id}` : translateText('System'))}</td>
                  <td className="px-3 py-1.5 font-mono text-slate-800">{l.action}</td>
                  <td className="px-3 py-1.5 text-slate-500">{l.entity_type ? translateText(l.entity_type) : '-'} #{l.entity_id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
