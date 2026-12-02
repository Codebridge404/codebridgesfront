/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 4 - Freemium Quota Badge & Outbound Webhooks Manager
 */

'use client';

import React, { useEffect, useState } from 'react';
import { BellRing, Crown, Plus, Trash2 } from 'lucide-react';
import {
  createSubscriptionWebhookApi,
  deleteSubscriptionWebhookApi,
  getSubscriptionQuotaStatusApi,
  getSubscriptionWebhooksApi,
} from '@/lib/api/subscriptions';
import { useTranslation } from '@/components/common';

export function WebhooksAndQuotaBanner() {
  const { translateText } = useTranslation();
  const [quota, setQuota] = useState<any>(null);
  const [webhooks, setWebhooks] = useState<any[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const [name, setName] = useState('');
  const [channel, setChannel] = useState<'telegram' | 'slack' | 'zapier' | 'custom'>('telegram');
  const [url, setUrl] = useState('');

  const load = async () => {
    const [qRes, wRes] = await Promise.all([
      getSubscriptionQuotaStatusApi().catch(() => null),
      getSubscriptionWebhooksApi().catch(() => null),
    ]);
    if (qRes?.success) setQuota(qRes.data);
    if (wRes?.success) setWebhooks(wRes.data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAddWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !url) return;
    await createSubscriptionWebhookApi({ name, channel, endpoint_url: url });
    setName('');
    setUrl('');
    await load();
  };

  return (
    <div className="space-y-4">
      {quota && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50 via-white to-purple-50 border border-indigo-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <Crown className="w-4 h-4" />
            </div>
            <div>
              <div className="font-extrabold text-slate-900">
                {quota.is_free_forever ? translateText('Free Forever Plan') : translateText('Pro / Enterprise Plan')}
                {quota.limit !== null && ` (${quota.active_count} / ${quota.limit} subscriptions)`}
              </div>
              <div className="text-[11px] text-slate-500">
                {quota.is_free_forever
                  ? translateText('Track up to 5 active tools free forever with zero account lockouts.')
                  : translateText('Unlimited SaaS subscriptions, procurement workflows & compliance active.')}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowCompare(!showCompare)}
            className="px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-indigo-700 font-bold hover:bg-indigo-50 cursor-pointer"
          >
            {showCompare ? translateText('Hide Plans') : translateText('Compare Plans')}
          </button>
        </div>
      )}

      {showCompare && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {[
            { name: 'Free Forever', price: '$0/mo', desc: 'Up to 5 subscriptions, renewal calendar & CSV export' },
            { name: 'Pro', price: '$29/mo', desc: 'Unlimited tools, OCR scanner, cost splits, webhooks & KHQR' },
            { name: 'Enterprise', price: '$79/mo', desc: 'Shadow IT radar, virtual cards, compliance, WHT/VAT & scenarios' },
          ].map((plan) => (
            <div key={plan.name} className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-1">
              <div className="font-black text-slate-900 text-sm">{plan.name}</div>
              <div className="font-extrabold text-brand text-base">{plan.price}</div>
              <p className="text-[11px] text-slate-500">{plan.desc}</p>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4 text-brand" />
            <h3 className="text-sm font-extrabold text-slate-900">{translateText('Outbound Webhooks')}</h3>
          </div>
          <form onSubmit={handleAddWebhook} className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alert Name"
              className="px-3 py-1.5 rounded-xl border border-slate-200 w-36"
            />
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 font-semibold"
            >
              <option value="telegram">Telegram</option>
              <option value="slack">Slack</option>
              <option value="zapier">Zapier</option>
              <option value="custom">Custom</option>
            </select>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://hooks.example.com/..."
              className="px-3 py-1.5 rounded-xl border border-slate-200 w-52"
            />
            <button type="submit" className="px-3 py-1.5 rounded-xl bg-brand text-white font-bold inline-flex items-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </form>
        </div>

        {webhooks.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            {webhooks.map((w) => (
              <div key={w.uuid} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                <div className="min-w-0">
                  <div className="font-bold text-slate-800">{w.name} ({w.channel})</div>
                  <div className="text-[11px] text-slate-400 truncate">{w.endpoint_url}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteSubscriptionWebhookApi(w.uuid);
                    await load();
                  }}
                  className="text-slate-400 hover:text-rose-600 cursor-pointer ml-2"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
