/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 5 (#29) - Virtual Corporate Card Deck
 */

'use client';

import React, { useEffect, useState } from 'react';
import { CreditCard, Pause, Play, Plus } from 'lucide-react';
import { createVirtualCardApi, getVirtualCardsApi, toggleVirtualCardApi } from '@/lib/api/subscriptions';
import { useTranslation } from '@/components/common';

export default function VirtualCardsPage() {
  const { translateText } = useTranslation();
  const [cards, setCards] = useState<any[]>([]);
  const [vendor, setVendor] = useState('');
  const [cap, setCap] = useState('');

  const load = async () => {
    const res = await getVirtualCardsApi().catch(() => null);
    if (res?.success) setCards(res.data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendor || !cap) return;
    await createVirtualCardApi({ vendor_name: vendor, monthly_cap: parseFloat(cap) || 50 });
    setVendor('');
    setCap('');
    await load();
  };

  return (
    <div className="space-y-5 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-brand" />
          <h1 className="text-xl font-black text-slate-900">{translateText('Merchant-Locked Virtual Cards')}</h1>
        </div>
        <form onSubmit={handleCreate} className="flex gap-2 text-xs">
          <input
            type="text"
            value={vendor}
            onChange={(e) => setVendor(e.target.value)}
            placeholder="Vendor (e.g. Figma)"
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white"
          />
          <input
            type="number"
            value={cap}
            onChange={(e) => setCap(e.target.value)}
            placeholder="Monthly Cap ($)"
            className="w-32 px-3 py-1.5 rounded-xl border border-slate-200 bg-white"
          />
          <button type="submit" className="px-3.5 py-1.5 rounded-xl bg-brand text-white font-bold inline-flex items-center gap-1 cursor-pointer">
            <Plus className="w-3.5 h-3.5" />
            <span>Issue Card</span>
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map((c) => (
          <div key={c.uuid} className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-950 text-white shadow-lg space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold">{c.vendor_name}</span>
              <span className="px-2 py-0.5 rounded-full bg-white/15 uppercase text-[10px] font-bold">{c.status}</span>
            </div>
            <div className="font-mono text-lg tracking-widest">•••• •••• •••• {c.card_last4}</div>
            <div className="flex items-center justify-between text-xs">
              <span>Cap: ${Number(c.monthly_cap).toFixed(2)}/mo</span>
              <button
                type="button"
                onClick={async () => {
                  await toggleVirtualCardApi(c.uuid);
                  await load();
                }}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 inline-flex items-center gap-1 cursor-pointer"
              >
                {c.status === 'active' ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{c.status === 'active' ? 'Freeze' : 'Unfreeze'}</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
