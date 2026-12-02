/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 1 - Interactive SVG Category Donut & Spend Trajectory Charts
 */

'use client';

import React, { useState } from 'react';
import { SubscriptionDashboardSummary } from '@/lib/api/subscriptions';
import { useTranslation } from '@/components/common';

const PALETTE = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6', '#64748b'];

interface SubscriptionChartsProps {
  summary: SubscriptionDashboardSummary | null;
  loading: boolean;
}

export function SubscriptionCharts({ summary, loading }: SubscriptionChartsProps) {
  const { translateText } = useTranslation();
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 h-72 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        <div className="lg:col-span-7 h-72 rounded-2xl bg-white border border-slate-200 animate-pulse" />
      </div>
    );
  }

  const categories = summary?.category_breakdown ?? [];
  const forecast = summary?.forecast_12_months ?? [];
  const totalMonthly = summary?.kpis.monthly_burn ?? 0;

  // Donut geometry
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativePct = 0;

  // Area chart geometry
  const chartW = 560;
  const chartH = 180;
  const padX = 24;
  const padY = 18;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;
  const maxVal = Math.max(
    10,
    ...forecast.map((f) => Math.max(f.projected_cashflow, f.normalized_burn))
  );

  const cashflowPoints = forecast.map((f, idx) => {
    const x = padX + (forecast.length > 1 ? (idx / (forecast.length - 1)) * innerW : innerW / 2);
    const y = padY + innerH - (f.projected_cashflow / maxVal) * innerH;
    return { x, y, ...f };
  });

  const linePath = cashflowPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = cashflowPoints.length
    ? `${linePath} L ${cashflowPoints[cashflowPoints.length - 1].x.toFixed(1)} ${(padY + innerH).toFixed(1)} L ${cashflowPoints[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`
    : '';

  const activeCategory = categories.find((c) => c.category === hoveredCat) ?? null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Category Spend Donut */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900">{translateText('Category Spend Breakdown')}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{translateText('Normalized monthly spend by software category')}</p>
        </div>

        {categories.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 font-semibold">
            {translateText('Add active subscriptions to view category distribution.')}
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-5 my-4">
            <div className="relative w-36 h-36 shrink-0">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                <circle cx="70" cy="70" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="18" />
                {categories.map((cat, idx) => {
                  const pct = Math.max(0, cat.percentage);
                  const dash = (pct / 100) * circumference;
                  const offset = -((cumulativePct / 100) * circumference);
                  cumulativePct += pct;
                  const color = PALETTE[idx % PALETTE.length];
                  return (
                    <circle
                      key={cat.category}
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke={color}
                      strokeWidth={hoveredCat === cat.category ? 22 : 18}
                      strokeDasharray={`${dash} ${circumference}`}
                      strokeDashoffset={offset}
                      className="transition-all duration-200 cursor-pointer"
                      onMouseEnter={() => setHoveredCat(cat.category)}
                      onMouseLeave={() => setHoveredCat(null)}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  {activeCategory ? activeCategory.category : translateText('Monthly')}
                </span>
                <span className="text-base font-black text-slate-900">
                  ${(activeCategory ? activeCategory.monthly_amount : totalMonthly).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2 max-h-40 overflow-y-auto pr-1">
              {categories.map((cat, idx) => (
                <div
                  key={cat.category}
                  onMouseEnter={() => setHoveredCat(cat.category)}
                  onMouseLeave={() => setHoveredCat(null)}
                  className="flex items-center justify-between text-xs px-2 py-1 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
                    />
                    <span className="font-semibold text-slate-700 truncate">{cat.category}</span>
                  </div>
                  <span className="font-bold text-slate-900 shrink-0 ml-2">
                    ${cat.monthly_amount.toFixed(2)} ({cat.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 12-Month Spend Trajectory Area Chart */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">{translateText('12-Month Spend Trajectory')}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{translateText('Projected renewal cashflow across the next 12 months')}</p>
          </div>
          {hoveredMonthIdx !== null && cashflowPoints[hoveredMonthIdx] && (
            <div className="px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-800">
              {cashflowPoints[hoveredMonthIdx].label}: ${cashflowPoints[hoveredMonthIdx].projected_cashflow.toFixed(2)} ({cashflowPoints[hoveredMonthIdx].renewal_count} {translateText('renewals')})
            </div>
          )}
        </div>

        {forecast.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 font-semibold">
            {translateText('No forecast data available yet.')}
          </div>
        ) : (
          <div className="mt-3">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-44 overflow-visible">
              <defs>
                <linearGradient id="subAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75, 1].map((step) => {
                const y = padY + innerH - step * innerH;
                return (
                  <line
                    key={step}
                    x1={padX}
                    y1={y}
                    x2={chartW - padX}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                );
              })}
              {areaPath && <path d={areaPath} fill="url(#subAreaGrad)" />}
              {linePath && (
                <path d={linePath} fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" />
              )}
              {cashflowPoints.map((pt, idx) => (
                <g key={pt.month}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredMonthIdx === idx ? 5.5 : 3.5}
                    fill={hoveredMonthIdx === idx ? '#4f46e5' : '#ffffff'}
                    stroke="#4f46e5"
                    strokeWidth="2"
                    className="cursor-pointer transition-all"
                    onMouseEnter={() => setHoveredMonthIdx(idx)}
                    onMouseLeave={() => setHoveredMonthIdx(null)}
                  />
                  {idx % 2 === 0 && (
                    <text
                      x={pt.x}
                      y={chartH - 2}
                      textAnchor="middle"
                      className="fill-slate-400 text-[9px] font-semibold"
                    >
                      {pt.label.split(' ')[0]}
                    </text>
                  )}
                </g>
              ))}
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
