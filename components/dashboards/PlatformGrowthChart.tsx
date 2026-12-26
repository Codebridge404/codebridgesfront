/**
 * Author: Antigravity Team
 * Date: 2026-12-23
 * Task: UX-SUPERADMIN-DASHBOARD-REDESIGN - Interactive SVG smooth area & cohort chart powered by live tenant data
 */

'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { GrowthPoint } from './useSuperAdminDashboard';
import { useTranslation } from '@/components/common';

interface PlatformGrowthChartProps {
  growthData: GrowthPoint[];
  isLoading?: boolean;
}

export function PlatformGrowthChart({ growthData, isLoading = false }: PlatformGrowthChartProps) {
  const { translateText } = useTranslation();
  const [metric, setMetric] = useState<'mrr' | 'orgs' | 'signups'>('mrr');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (isLoading) {
    return (
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-[0_2px_8px_rgba(15,23,42,0.03)] animate-pulse h-80 flex flex-col justify-between">
        <div className="h-5 bg-slate-100 rounded w-56" />
        <div className="h-48 bg-slate-100/70 rounded-xl w-full" />
      </div>
    );
  }

  const values = growthData.map((d) => d[metric]);
  const maxVal = Math.max(...values, 1);
  const latestVal = values.length > 0 ? values[values.length - 1] : 0;
  const prevVal = values.length > 1 ? values[values.length - 2] : 0;
  const deltaPct = prevVal > 0 ? Math.round(((latestVal - prevVal) / prevVal) * 100) : null;

  const activeIdx = hoveredIdx ?? (growthData.length > 0 ? growthData.length - 1 : null);
  const activePoint = activeIdx !== null ? growthData[activeIdx] : null;

  const W = 600;
  const H = 190;
  const padX = 28;
  const padTop = 20;
  const padBottom = 16;
  const chartH = H - padTop - padBottom;
  const stepX = growthData.length > 1 ? (W - padX * 2) / (growthData.length - 1) : 0;

  const points = growthData.map((d, i) => {
    const x = growthData.length === 1 ? W / 2 : padX + i * stepX;
    const ratio = d[metric] / maxVal;
    const y = padTop + chartH - ratio * (chartH - 8);
    return { x, y, val: d[metric], month: d.month };
  });

  const linePath = points.reduce((acc, pt, i, arr) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = arr[i - 1];
    const cx = (prev.x + pt.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
  }, '');

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${H - padBottom} L ${points[0].x} ${H - padBottom} Z`
      : '';

  const formatMetricVal = (v: number) =>
    metric === 'mrr' ? `$${v.toLocaleString()}` : v.toLocaleString();

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_22px_-8px_rgba(15,23,42,0.07)] transition-shadow">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-subtle to-blue-50 text-brand border border-brand-border/50 flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-extrabold text-sm text-slate-900">
                {translateText('Platform Trajectory & Growth Cohorts')}
              </h3>
              {deltaPct !== null && (
                <span
                  className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold border tabular-nums ${
                    deltaPct >= 0
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                      : 'bg-rose-50 text-rose-700 border-rose-200/80'
                  }`}
                >
                  {deltaPct >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                  {deltaPct >= 0 ? `+${deltaPct}%` : `${deltaPct}%`}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              {translateText('Monthly trajectory aggregated from live tenant registrations')}
            </p>
          </div>
        </div>

        {/* Metric Switcher */}
        <div className="inline-flex p-1 bg-slate-100/90 rounded-xl text-[11px] font-bold self-start">
          {(['mrr', 'orgs', 'signups'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setMetric(key)}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                metric === key
                  ? 'bg-white text-brand shadow-xs font-extrabold'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {key === 'mrr'
                ? 'MRR ($)'
                : key === 'orgs'
                  ? translateText('Organizations')
                  : translateText('New Signups')}
            </button>
          ))}
        </div>
      </div>

      {/* Live Highlight Summary Bar */}
      {activePoint && (
        <div className="mt-4 flex items-center justify-between bg-slate-50/70 border border-slate-100 rounded-xl px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-brand" />
            <span className="font-bold text-slate-600">{activePoint.month}</span>
            <span className="font-black text-slate-900 font-mono tabular-nums text-sm">
              {formatMetricVal(activePoint[metric])}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 font-semibold tabular-nums">
            {translateText('Latest')}:{' '}
            <strong className="text-slate-800 font-mono">{formatMetricVal(latestVal)}</strong>
          </div>
        </div>
      )}

      {/* Smooth SVG Area + Interactive Points Chart */}
      <div className="mt-3 relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-48 overflow-visible"
          preserveAspectRatio="none"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id="cbGrowthAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-brand, #2563eb)" stopOpacity="0.24" />
              <stop offset="100%" stopColor="var(--color-brand, #2563eb)" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Subtle dashed horizontal guide lines */}
          {[0.25, 0.5, 0.75, 1].map((frac) => {
            const y = padTop + chartH * frac;
            return (
              <line
                key={frac}
                x1={padX}
                y1={y}
                x2={W - padX}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-700/70"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
            );
          })}

          {/* Area fill */}
          {areaPath && (
            <motion.path
              key={`area-${metric}`}
              d={areaPath}
              fill="url(#cbGrowthAreaGrad)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45 }}
            />
          )}

          {/* Smooth line */}
          {linePath && (
            <motion.path
              key={`line-${metric}`}
              d={linePath}
              fill="none"
              stroke="var(--color-brand, #2563eb)"
              strokeWidth="2.75"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            />
          )}

          {/* Active vertical guide & interactive nodes */}
          {points.map((pt, i) => {
            const isActive = activeIdx === i;
            return (
              <g
                key={pt.month}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
              >
                {isActive && (
                  <line
                    x1={pt.x}
                    y1={pt.y}
                    x2={pt.x}
                    y2={H - padBottom}
                    stroke="var(--color-brand, #2563eb)"
                    strokeOpacity="0.3"
                    strokeDasharray="3 3"
                    strokeWidth="1.25"
                  />
                )}
                <rect x={pt.x - 28} y={0} width={56} height={H} fill="transparent" />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 6 : 4}
                  className="fill-white dark:fill-slate-900"
                  stroke="var(--color-brand, #2563eb)"
                  strokeWidth={isActive ? 3 : 2}
                />
              </g>
            );
          })}
        </svg>

        {/* X-Axis Month Labels */}
        <div className="mt-1 flex items-center justify-between px-3 sm:px-5">
          {growthData.map((d, i) => {
            const isActive = activeIdx === i;
            return (
              <button
                key={d.month}
                type="button"
                onMouseEnter={() => setHoveredIdx(i)}
                onClick={() => setHoveredIdx(i)}
                className={`text-[11px] transition-colors cursor-pointer ${
                  isActive ? 'font-black text-brand' : 'font-bold text-slate-400 hover:text-slate-700'
                }`}
              >
                {d.month}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
