/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 2 - Budget Progress Trackers & Spending Ceiling Gauges
 */

'use client';

import React, { useState } from 'react';
import { Gauge, Plus, Trash2 } from 'lucide-react';
import {
  SubscriptionBudgetItem,
  deleteSubscriptionBudgetApi,
  saveSubscriptionBudgetApi,
} from '@/lib/api/subscriptions';
import { useTranslation } from '@/components/common';

interface BudgetTrackerPanelProps {
  budgets: SubscriptionBudgetItem[];
  onRefresh: () => Promise<void>;
}

export function BudgetTrackerPanel({ budgets, onRefresh }: BudgetTrackerPanelProps) {
  const { translateText } = useTranslation();
  const [period, setPeriod] = useState<'monthly' | 'annual'>('monthly');
  const [amount, setAmount] = useState('');
  const [warningPct, setWarningPct] = useState('80');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount) return;
    try {
      setSaving(true);
      await saveSubscriptionBudgetApi({
        budget_amount: parseFloat(amount),
        period,
        warning_threshold_pct: parseFloat(warningPct) || 80,
      });
      setAmount('');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    await deleteSubscriptionBudgetApi(id);
    await onRefresh();
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Gauge className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">{translateText('Spending Ceiling Budgets')}</h3>
            <p className="text-[11px] text-slate-500">
              {translateText('80% cautionary warning & 100% hard-limit gauges')}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as 'monthly' | 'annual')}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 font-semibold cursor-pointer"
          >
            <option value="monthly">{translateText('Monthly')}</option>
            <option value="annual">{translateText('Annual')}</option>
          </select>
          <input
            type="number"
            min="1"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={translateText('Limit ($)')}
            className="w-28 px-3 py-1.5 rounded-xl border border-slate-200"
          />
          <input
            type="number"
            min="10"
            max="99"
            value={warningPct}
            onChange={(e) => setWarningPct(e.target.value)}
            title={translateText('Warning %')}
            className="w-16 px-2 py-1.5 rounded-xl border border-slate-200 text-center"
          />
          <button
            type="submit"
            disabled={saving || !amount}
            className="px-3 py-1.5 rounded-xl bg-brand text-white font-bold inline-flex items-center gap-1 hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{translateText('Set Cap')}</span>
          </button>
        </form>
      </div>

      {budgets.length === 0 ? (
        <div className="py-6 text-center text-xs text-slate-400 font-semibold">
          {translateText('No spending ceilings configured yet. Set a monthly or annual cap above.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {budgets.map((b) => {
            const barColor =
              b.threshold_status === 'exceeded_100'
                ? 'bg-rose-500'
                : b.threshold_status === 'warning_80'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500';
            const badgeCls =
              b.threshold_status === 'exceeded_100'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : b.threshold_status === 'warning_80'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200';

            return (
              <div key={b.id} className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <div className="font-extrabold text-slate-900 capitalize">
                    {b.period} {translateText('Budget')}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${badgeCls}`}>
                      {b.utilization_pct}%
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(b.id)}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${Math.min(100, b.utilization_pct)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold">
                  <span>
                    ${b.current_spend.toLocaleString(undefined, { minimumFractionDigits: 2 })} spent
                  </span>
                  <span>
                    Cap: ${b.budget_amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} (Warn @ {b.warning_threshold_pct}%)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
