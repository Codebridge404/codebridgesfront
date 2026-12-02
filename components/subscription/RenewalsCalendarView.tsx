/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 1 - Interactive Renewals Calendar & 30/60/90-Day Timeline Queue
 */

'use client';

import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import { SaasSubscriptionItem } from '@/lib/api/subscriptions';
import { useTranslation } from '@/components/common';

interface RenewalsCalendarViewProps {
  subscriptions: SaasSubscriptionItem[];
  onSelectSubscription: (sub: SaasSubscriptionItem) => void;
}

type CalendarMode = 'month' | 'week' | 'list';

export function RenewalsCalendarView({
  subscriptions,
  onSelectSubscription,
}: RenewalsCalendarViewProps) {
  const { translateText } = useTranslation();
  const [mode, setMode] = useState<CalendarMode>('month');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [cursorDate, setCursorDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const categories = useMemo(() => {
    return Array.from(new Set(subscriptions.map((s) => s.category).filter(Boolean))).sort();
  }, [subscriptions]);

  const filtered = useMemo(() => {
    return subscriptions.filter((s) => {
      if (s.status !== 'active' && s.status !== 'trial') return false;
      if (categoryFilter && s.category !== categoryFilter) return false;
      return Boolean(s.next_renewal_date);
    });
  }, [subscriptions, categoryFilter]);

  const byDate = useMemo(() => {
    const map = new Map<string, SaasSubscriptionItem[]>();
    filtered.forEach((s) => {
      const key = s.next_renewal_date;
      const list = map.get(key) ?? [];
      list.push(s);
      map.set(key, list);
    });
    return map;
  }, [filtered]);

  // Rolling 30/60/90-day queue
  const rollingQueue = useMemo(() => {
    return [...filtered]
      .filter((s) => (s.days_until_renewal ?? 999) >= 0 && (s.days_until_renewal ?? 999) <= 90)
      .sort((a, b) => (a.days_until_renewal ?? 999) - (b.days_until_renewal ?? 999));
  }, [filtered]);

  const year = cursorDate.getFullYear();
  const month = cursorDate.getMonth();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthCells = useMemo(() => {
    const cells: Array<{ dateStr: string | null; day: number | null }> = [];
    for (let i = 0; i < firstDayOffset; i++) {
      cells.push({ dateStr: null, day: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ dateStr: `${year}-${mm}-${dd}`, day: d });
    }
    return cells;
  }, [year, month, firstDayOffset, daysInMonth]);

  const weekCells = useMemo(() => {
    const base = new Date();
    const start = new Date(base);
    start.setDate(base.getDate() - base.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return {
        dateStr: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
      };
    });
  }, []);

  const getCountdownBadge = (days: number | null) => {
    if (days === null) return { label: '-', cls: 'bg-slate-100 text-slate-600' };
    if (days <= 3) return { label: `${days}d`, cls: 'bg-rose-50 text-rose-700 border border-rose-200' };
    if (days <= 14) return { label: `${days}d`, cls: 'bg-amber-50 text-amber-700 border border-amber-200' };
    if (days <= 30) return { label: `${days}d`, cls: 'bg-indigo-50 text-indigo-700 border border-indigo-200' };
    return { label: `${days}d`, cls: 'bg-slate-100 text-slate-700' };
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Calendar Panel */}
      <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-brand" />
            <h3 className="text-sm font-extrabold text-slate-900">{translateText('Renewals Calendar')}</h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <option value="">{translateText('All Categories')}</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>

            <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-bold">
              {(['month', 'week', 'list'] as CalendarMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`px-2.5 py-1 rounded-lg capitalize cursor-pointer ${
                    mode === m ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {translateText(m)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {mode === 'month' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-800">
                {cursorDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCursorDate(new Date(year, month - 1, 1))}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setCursorDate(new Date(year, month + 1, 1))}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-[10px] font-bold uppercase text-slate-400 text-center">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1">{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {monthCells.map((cell, idx) => {
                const items = cell.dateStr ? (byDate.get(cell.dateStr) ?? []) : [];
                return (
                  <div
                    key={idx}
                    className={`min-h-16 p-1.5 rounded-xl border text-[11px] ${
                      cell.day ? 'border-slate-200/70 bg-slate-50/40' : 'border-transparent bg-transparent'
                    }`}
                  >
                    {cell.day && (
                      <>
                        <div className="font-bold text-slate-500 text-[10px] mb-1">{cell.day}</div>
                        <div className="space-y-0.5">
                          {items.slice(0, 2).map((sub) => (
                            <button
                              key={sub.uuid}
                              type="button"
                              onClick={() => onSelectSubscription(sub)}
                              className="w-full text-left px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold truncate hover:bg-indigo-100 cursor-pointer text-[10px]"
                              title={`${sub.name} — $${sub.amount}`}
                            >
                              {sub.name}
                            </button>
                          ))}
                          {items.length > 2 && (
                            <div className="text-[9px] font-bold text-slate-400 px-1">+{items.length - 2} more</div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {mode === 'week' && (
          <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
            {weekCells.map((cell) => {
              const items = byDate.get(cell.dateStr) ?? [];
              return (
                <div key={cell.dateStr} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2 min-h-28">
                  <div className="text-[10px] font-extrabold text-slate-600">{cell.label}</div>
                  {items.length === 0 ? (
                    <div className="text-[10px] text-slate-400">{translateText('No renewals')}</div>
                  ) : (
                    items.map((sub) => (
                      <button
                        key={sub.uuid}
                        type="button"
                        onClick={() => onSelectSubscription(sub)}
                        className="w-full text-left p-1.5 rounded-lg bg-white border border-indigo-200 text-[11px] font-bold text-slate-800 hover:border-brand cursor-pointer"
                      >
                        <div className="truncate">{sub.name}</div>
                        <div className="text-[10px] text-brand">${sub.amount.toFixed(2)}</div>
                      </button>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        )}

        {mode === 'list' && (
          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">{translateText('No upcoming renewals.')}</div>
            ) : (
              filtered.map((sub) => (
                <div
                  key={sub.uuid}
                  onClick={() => onSelectSubscription(sub)}
                  className="py-2.5 flex items-center justify-between text-xs hover:bg-slate-50 px-2 rounded-lg cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-slate-900">{sub.name}</div>
                    <div className="text-[11px] text-slate-500">{sub.category} • {sub.next_renewal_date}</div>
                  </div>
                  <div className="font-extrabold text-slate-900">${sub.amount.toFixed(2)}</div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Rolling 30/60/90-Day Queue */}
      <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col">
        <div className="flex items-center gap-2 mb-3">
          <Clock className="w-4 h-4 text-amber-500" />
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">{translateText('30 / 60 / 90-Day Queue')}</h3>
            <p className="text-[11px] text-slate-500">{translateText('Upcoming renewal countdowns')}</p>
          </div>
        </div>

        <div className="space-y-2.5 flex-1 overflow-y-auto max-h-80 pr-1">
          {rollingQueue.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 font-semibold">
              {translateText('No renewals in the next 90 days.')}
            </div>
          ) : (
            rollingQueue.map((sub) => {
              const badge = getCountdownBadge(sub.days_until_renewal);
              return (
                <button
                  key={sub.uuid}
                  type="button"
                  onClick={() => onSelectSubscription(sub)}
                  className="w-full text-left p-3 rounded-xl border border-slate-200/80 hover:border-brand/50 hover:bg-slate-50/70 transition-all flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-900 truncate">{sub.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {sub.next_renewal_date} • {sub.payment_method || translateText('Unspecified')}
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <div className="text-xs font-black text-slate-900">${sub.amount.toFixed(2)}</div>
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
