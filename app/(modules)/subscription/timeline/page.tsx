/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 5 (#33) - Contract Co-Terming Canvas
 */

'use client';

import React, { useEffect, useState } from 'react';
import { CalendarRange } from 'lucide-react';
import { getCoTermingApi } from '@/lib/api/subscriptions';
import { useTranslation } from '@/components/common';

export default function CoTermingTimelinePage() {
  const { translateText } = useTranslation();
  const [groups, setGroups] = useState<any[]>([]);

  useEffect(() => {
    getCoTermingApi().then((r) => {
      if (r?.success) setGroups(r.data ?? []);
    }).catch(() => {});
  }, []);

  return (
    <div className="space-y-5 font-sans">
      <div className="flex items-center gap-2">
        <CalendarRange className="w-5 h-5 text-brand" />
        <h1 className="text-xl font-black text-slate-900">{translateText('Enterprise Contract Co-Terming Roadmap')}</h1>
      </div>

      <div className="space-y-3 text-xs">
        {groups.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400 font-semibold">
            No active contracts available for co-terming analysis.
          </div>
        ) : (
          groups.map((g) => (
            <div key={g.category} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-sm text-slate-900">{g.category} ({g.tool_count} tools)</span>
                <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 font-bold">
                  Recommended Co-Term Date: {g.recommended_coterm_date}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {g.tools.map((t: any) => (
                  <div key={t.uuid} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="font-bold text-slate-800">{t.name}</div>
                    <div className="text-[11px] text-slate-500">Current: {t.current_renewal_date} • ${t.amount}</div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
