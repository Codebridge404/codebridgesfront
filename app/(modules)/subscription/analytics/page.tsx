/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 5 (#27) - Market Benchmarks & Negotiation Helper
 */

'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { getCategoryBenchmarkApi } from '@/lib/api/subscriptions';
import { useTranslation } from '@/components/common';

const CATEGORIES = ['Productivity', 'Communication', 'Engineering', 'Design', 'Cloud & Hosting', 'CRM & Marketing'];

export default function SubscriptionBenchmarksPage() {
  const { translateText } = useTranslation();
  const [category, setCategory] = useState('Engineering');
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    getCategoryBenchmarkApi(category)
      .then((res) => {
        if (res?.success) setData(res.data);
      })
      .catch(() => {});
  }, [category]);

  return (
    <div className="space-y-5 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-brand" />
          <h1 className="text-xl font-black text-slate-900">{translateText('Market Benchmarks & Negotiation')}</h1>
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold cursor-pointer"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {data && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="text-slate-500 font-bold">Your Cost / Seat</div>
            <div className="text-2xl font-black text-slate-900 mt-1">${data.org_cost_per_seat}</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="text-slate-500 font-bold">Market Median / Seat</div>
            <div className="text-2xl font-black text-indigo-600 mt-1">${data.market_median_per_seat}</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="text-slate-500 font-bold">Variance vs Market</div>
            <div className={`text-2xl font-black mt-1 ${data.variance_pct > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {data.variance_pct > 0 ? `+${data.variance_pct}%` : `${data.variance_pct}%`}
            </div>
          </div>
        </div>
      )}

      {data?.negotiation_draft && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2 text-xs">
          <div className="font-extrabold text-slate-900">{translateText('Vendor Price Negotiation Email Draft')}</div>
          <textarea
            readOnly
            rows={4}
            value={data.negotiation_draft}
            className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700"
          />
        </div>
      )}
    </div>
  );
}
