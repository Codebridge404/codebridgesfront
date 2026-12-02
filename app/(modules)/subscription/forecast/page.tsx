/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 5 (#35) - Multi-Scenario Spend Modeler
 */

'use client';

import React, { useEffect, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { getAnnualScenarioForecastApi } from '@/lib/api/subscriptions';
import { useTranslation } from '@/components/common';

export default function ScenarioForecastPage() {
  const { translateText } = useTranslation();
  const [growth, setGrowth] = useState(15);
  const [scenarios, setScenarios] = useState<any[]>([]);

  useEffect(() => {
    getAnnualScenarioForecastApi(growth)
      .then((res) => {
        if (res?.success) setScenarios(res.data ?? []);
      })
      .catch(() => {});
  }, [growth]);

  return (
    <div className="space-y-5 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-brand" />
          <h1 className="text-xl font-black text-slate-900">{translateText('Executive SaaS Spend Scenario Modeler')}</h1>
        </div>
        <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">
          <span>Headcount Growth: {growth}%</span>
          <input type="range" min="0" max="100" value={growth} onChange={(e) => setGrowth(parseInt(e.target.value, 10))} />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto text-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-black text-slate-500">
              <th className="px-4 py-3">Month</th>
              <th className="px-4 py-3">Conservative</th>
              <th className="px-4 py-3">Moderate</th>
              <th className="px-4 py-3">Aggressive</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {scenarios.map((s) => (
              <tr key={s.month}>
                <td className="px-4 py-3 font-bold text-slate-900">{s.month}</td>
                <td className="px-4 py-3 text-emerald-700 font-bold">${Number(s.conservative).toFixed(2)}</td>
                <td className="px-4 py-3 text-indigo-700 font-bold">${Number(s.moderate).toFixed(2)}</td>
                <td className="px-4 py-3 text-rose-700 font-bold">${Number(s.aggressive).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
