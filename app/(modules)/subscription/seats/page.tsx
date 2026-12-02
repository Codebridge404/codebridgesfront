/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 5 (#28 & #18) - Inactive User Seat Audit & SSO Sync
 */

'use client';

import React, { useState } from 'react';
import { Users, RefreshCw } from 'lucide-react';
import { reclaimSubscriptionMemberApi, syncSsoLicensesApi } from '@/lib/api/subscriptions';
import { useTranslation } from '@/components/common';

export default function SubscriptionSeatsPage() {
  const { translateText } = useTranslation();
  const [members, setMembers] = useState<any[]>([]);
  const [flagged, setFlagged] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSync = async () => {
    setBusy(true);
    try {
      const res = await syncSsoLicensesApi();
      if (res?.success) {
        setFlagged(res.dormant_flagged ?? 0);
        setMembers(res.data ?? []);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-brand" />
          <h1 className="text-xl font-black text-slate-900">{translateText('Inactive User Seat Audit')}</h1>
        </div>
        <button
          type="button"
          onClick={handleSync}
          disabled={busy}
          className="px-4 py-2 rounded-xl bg-brand text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
          <span>{translateText('Run SSO / HRM Dormancy Sync')}</span>
        </button>
      </div>

      {flagged !== null && (
        <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-800">
          {flagged} dormant/offboarded seat(s) flagged during sync.
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 text-xs">
        {members.length === 0 ? (
          <div className="p-10 text-center text-slate-400 font-semibold">
            {translateText('Click "Run SSO / HRM Dormancy Sync" to audit inactive license seats.')}
          </div>
        ) : (
          members.map((m) => (
            <div key={m.id} className="p-4 flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-900">{m.member_name} ({m.member_email})</div>
                <div className="text-[11px] text-slate-500">{m.subscription_name} • Status: {m.seat_status}</div>
              </div>
              {m.seat_status !== 'reclaimed' && (
                <button
                  type="button"
                  onClick={async () => {
                    await reclaimSubscriptionMemberApi(m.subscription_uuid, m.id);
                    await handleSync();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 font-bold cursor-pointer"
                >
                  Reclaim License
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
