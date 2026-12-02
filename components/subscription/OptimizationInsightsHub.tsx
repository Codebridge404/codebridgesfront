/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 2 - Smart Optimization Insights & Price-Hike Hub
 */

'use client';

import React from 'react';
import { AlertTriangle, Copy, Ghost, Sparkles, TrendingUp, Users } from 'lucide-react';
import { SubscriptionInsightsData } from '@/lib/api/subscriptions';
import { useTranslation } from '@/components/common';

interface OptimizationInsightsHubProps {
  insights: SubscriptionInsightsData | null;
  loading: boolean;
  onInspectSubscription?: (uuid: string) => void;
}

export function OptimizationInsightsHub({
  insights,
  loading,
  onInspectSubscription,
}: OptimizationInsightsHubProps) {
  const { translateText } = useTranslation();

  if (loading) {
    return <div className="h-40 rounded-2xl bg-white border border-slate-200 animate-pulse" />;
  }

  if (!insights) return null;

  const hasFindings =
    insights.duplicates.length > 0 ||
    insights.ghost_software.length > 0 ||
    insights.price_hikes.length > 0 ||
    insights.over_provisioned_count > 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">{translateText('Smart Optimization Insights')}</h3>
            <p className="text-[11px] text-slate-500">
              {translateText('Duplicate tools, ghost software, unused seats, and vendor price hikes')}
            </p>
          </div>
        </div>

        <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-right">
          <div className="text-[10px] font-bold uppercase text-emerald-700">{translateText('Potential Annual Savings')}</div>
          <div className="text-base font-black text-emerald-800">
            ${insights.total_potential_annual_savings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Price Hike Alert Banner */}
      {insights.price_hikes.length > 0 && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-rose-800 font-bold">
            <TrendingUp className="w-4 h-4 shrink-0" />
            <span>
              {insights.price_hikes.length} {translateText('vendor price increase(s) detected')} —{' '}
              {insights.price_hikes[0].subscription_name} (+{insights.price_hikes[0].variance_pct}%)
            </span>
          </div>
          {onInspectSubscription && insights.price_hikes[0].subscription_uuid && (
            <button
              type="button"
              onClick={() => onInspectSubscription(insights.price_hikes[0].subscription_uuid)}
              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px] hover:bg-rose-700 cursor-pointer"
            >
              {translateText('View Price Trend')}
            </button>
          )}
        </div>
      )}

      {!hasFindings ? (
        <div className="py-6 text-center text-xs text-slate-400 font-semibold">
          {translateText('No duplicate tools, ghost software, or unused seats flagged right now.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {/* Duplicates */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
            <div className="flex items-center justify-between font-extrabold text-slate-800">
              <span className="flex items-center gap-1.5">
                <Copy className="w-3.5 h-3.5 text-indigo-500" />
                {translateText('Duplicate Categories')}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px]">
                {insights.duplicates.length}
              </span>
            </div>
            {insights.duplicates.length === 0 ? (
              <p className="text-[11px] text-slate-400">{translateText('None detected')}</p>
            ) : (
              insights.duplicates.map((dup) => (
                <div key={dup.category} className="p-2 rounded-lg bg-white border border-slate-200/70">
                  <div className="font-bold text-slate-800">{dup.category} ({dup.tool_count} tools)</div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {dup.tools.map((t) => t.name).join(', ')}
                  </div>
                  <div className="text-[11px] font-bold text-emerald-600 mt-0.5">
                    Save ${dup.potential_annual_savings.toFixed(2)}/yr
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Ghost Software */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
            <div className="flex items-center justify-between font-extrabold text-slate-800">
              <span className="flex items-center gap-1.5">
                <Ghost className="w-3.5 h-3.5 text-amber-500" />
                {translateText('Ghost Software (Rating < 3)')}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px]">
                {insights.ghost_software.length}
              </span>
            </div>
            {insights.ghost_software.length === 0 ? (
              <p className="text-[11px] text-slate-400">{translateText('None detected')}</p>
            ) : (
              insights.ghost_software.map((g) => (
                <div key={g.uuid} className="p-2 rounded-lg bg-white border border-slate-200/70 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-800">{g.name}</div>
                    <div className="text-[11px] text-slate-500">Rating {g.rating}/5</div>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-600">
                    ${g.potential_annual_savings.toFixed(0)}/yr
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Seat Utilization */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
            <div className="flex items-center justify-between font-extrabold text-slate-800">
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-rose-500" />
                {translateText('Unused Seats')}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px]">
                {insights.over_provisioned_count}
              </span>
            </div>
            {insights.seat_utilization.filter((s) => s.over_provisioned).length === 0 ? (
              <p className="text-[11px] text-slate-400">{translateText('All seats well utilized')}</p>
            ) : (
              insights.seat_utilization
                .filter((s) => s.over_provisioned)
                .slice(0, 3)
                .map((s) => (
                  <div key={s.uuid} className="p-2 rounded-lg bg-white border border-slate-200/70 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-800">{s.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {s.unassigned_seats} unassigned ({s.utilization_pct}% used)
                      </div>
                    </div>
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  </div>
                ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
