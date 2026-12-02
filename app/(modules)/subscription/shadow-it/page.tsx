/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 5 (#26) - Shadow IT Discovery Radar
 */

'use client';

import React, { useEffect, useState } from 'react';
import { Radar, ShieldAlert, Check, Ban } from 'lucide-react';
import { getShadowItApi, resolveShadowItApi } from '@/lib/api/subscriptions';
import { useTranslation } from '@/components/common';

export default function ShadowItPage() {
  const { translateText } = useTranslation();
  const [items, setItems] = useState<any[]>([]);
  const [toolName, setToolName] = useState('');
  const [spend, setSpend] = useState('');

  const load = async () => {
    const res = await getShadowItApi().catch(() => null);
    if (res?.success) setItems(res.data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!toolName) return;
    await resolveShadowItApi({
      action: 'report',
      tool_name: toolName,
      monthly_estimated_spend: parseFloat(spend) || 0,
      risk_score: 70,
    });
    setToolName('');
    setSpend('');
    await load();
  };

  return (
    <div className="space-y-5 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Radar className="w-5 h-5 text-rose-500" />
          <h1 className="text-xl font-black text-slate-900">{translateText('Shadow IT Discovery Radar')}</h1>
        </div>
        <form onSubmit={handleReport} className="flex gap-2 text-xs">
          <input
            type="text"
            value={toolName}
            onChange={(e) => setToolName(e.target.value)}
            placeholder="Flag unmanaged tool..."
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white"
          />
          <input
            type="number"
            value={spend}
            onChange={(e) => setSpend(e.target.value)}
            placeholder="$/mo"
            className="w-24 px-3 py-1.5 rounded-xl border border-slate-200 bg-white"
          />
          <button type="submit" className="px-3.5 py-1.5 rounded-xl bg-brand text-white font-bold cursor-pointer">
            Flag Tool
          </button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 text-xs">
        {items.length === 0 ? (
          <div className="p-10 text-center text-slate-400 font-semibold">
            {translateText('No unmanaged Shadow IT detections currently queued.')}
          </div>
        ) : (
          items.map((item) => (
            <div key={item.uuid} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <ShieldAlert className="w-4 h-4 text-rose-500" />
                <div>
                  <div className="font-extrabold text-slate-900">{item.tool_name}</div>
                  <div className="text-[11px] text-slate-500">
                    Risk: {item.risk_score}/100 • Est. ${(Number(item.monthly_estimated_spend) * 12).toFixed(0)}/yr • Status: {item.status}
                  </div>
                </div>
              </div>
              {item.status === 'pending' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await resolveShadowItApi({ action: 'approve', uuid: item.uuid });
                      await load();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve & Track</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await resolveShadowItApi({ action: 'deprovision', uuid: item.uuid });
                      await load();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Flag & Deprovision</span>
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
