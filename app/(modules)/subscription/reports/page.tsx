/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 5 (#32) - Intercompany Chargeback Matrix
 */

'use client';

import React, { useEffect, useState } from 'react';
import { Building2, Plus, BookOpenCheck } from 'lucide-react';
import {
  createIntercompanyRechargeApi,
  getIntercompanyRechargesApi,
  getSubscriptionLedgerSyncsApi,
} from '@/lib/api/subscriptions';
import { useTranslation } from '@/components/common';

export default function IntercompanyReportsPage() {
  const { translateText } = useTranslation();
  const [rows, setRows] = useState<any[]>([]);
  const [ledgerSyncs, setLedgerSyncs] = useState<any[]>([]);
  const [source, setSource] = useState('CodeBridges Holding');
  const [target, setTarget] = useState('');
  const [amount, setAmount] = useState('');

  const load = async () => {
    const [rechargesRes, syncsRes] = await Promise.all([
      getIntercompanyRechargesApi().catch(() => null),
      getSubscriptionLedgerSyncsApi().catch(() => null),
    ]);
    if (rechargesRes?.success) setRows(rechargesRes.data ?? []);
    if (syncsRes?.success) setLedgerSyncs(syncsRes.data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target || !amount) return;
    await createIntercompanyRechargeApi({ source_entity: source, target_entity: target, amount: parseFloat(amount) || 0 });
    setTarget('');
    setAmount('');
    await load();
  };

  return (
    <div className="space-y-5 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Building2 className="w-5 h-5 text-brand" />
          <h1 className="text-xl font-black text-slate-900">{translateText('Intercompany Chargeback Ledger')}</h1>
        </div>
        <form onSubmit={handleCreate} className="flex flex-wrap gap-2 text-xs">
          <input type="text" value={source} onChange={(e) => setSource(e.target.value)} placeholder="Parent Entity" className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white" />
          <input type="text" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Subsidiary Entity" className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white" />
          <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount ($)" className="w-28 px-3 py-1.5 rounded-xl border border-slate-200 bg-white" />
          <button type="submit" className="px-3.5 py-1.5 rounded-xl bg-brand text-white font-bold inline-flex items-center gap-1 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Issue Debit Note
          </button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 text-xs">
        {rows.length === 0 ? (
          <div className="p-10 text-center text-slate-400 font-semibold">No intercompany recharges issued yet.</div>
        ) : (
          rows.map((r) => (
            <div key={r.uuid} className="p-4 flex items-center justify-between">
              <div>
                <div className="font-extrabold text-slate-900">{r.debit_note_number}</div>
                <div className="text-[11px] text-slate-500">{r.source_entity} → {r.target_entity} ({r.period_month})</div>
              </div>
              <div className="font-black text-slate-900">{r.currency} {Number(r.amount).toFixed(2)}</div>
            </div>
          ))
        )}
      </div>

      {/* General Ledger Sync History */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center gap-2">
          <BookOpenCheck className="w-5 h-5 text-brand" />
          <h2 className="text-base font-black text-slate-900">{translateText('General Ledger Sync History')}</h2>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 text-xs">
          {ledgerSyncs.length === 0 ? (
            <div className="p-8 text-center text-slate-400 font-semibold">
              {translateText('No general ledger sync records yet.')}
            </div>
          ) : (
            ledgerSyncs.map((sync) => (
              <div key={sync.id || sync.uuid} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="font-extrabold text-slate-900">{sync.subscription_name}</div>
                  <div className="text-[11px] text-slate-500">
                    {sync.journal_ref || sync.external_journal_id || 'GL'} •{' '}
                    {sync.synced_at ? new Date(sync.synced_at).toLocaleString() : '—'}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] uppercase">
                    {sync.sync_status || sync.status || 'synced'}
                  </span>
                  <div className="font-black text-slate-900">
                    {sync.currency || 'USD'} {Number(sync.amount ?? 0).toFixed(2)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
