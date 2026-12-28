/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Store } from 'lucide-react';
import { getOutletsApi, getAuthToken } from '@/lib/api';
import { switchActiveOutletApi } from '@/lib/api/organizationSuite';
import { useToast, useTranslation } from '@/components/common';

export function GlobalBranchSwitcher() {
  const toast = useToast();
  const { translateText } = useTranslation();
  const [outlets, setOutlets] = useState<Array<{ id: number; name: string }>>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    if (!getAuthToken()) return;
    let cancelled = false;
    void getOutletsApi()
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
        setOutlets(list);
        const stored =
          typeof window !== 'undefined' ? localStorage.getItem('active_outlet_id') || '' : '';
        if (stored && list.some((o: { id: number }) => String(o.id) === stored)) {
          setActiveId(stored);
        } else if (list.length > 0) {
          setActiveId(String(list[0].id));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (outlets.length <= 1) return null;

  const handleChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const next = e.target.value;
    if (!next) return;
    setSwitching(true);
    try {
      await switchActiveOutletApi(Number(next));
      setActiveId(next);
      if (typeof window !== 'undefined') {
        localStorage.setItem('active_outlet_id', next);
        window.dispatchEvent(
          new CustomEvent('cb_outlet_changed', { detail: { outletId: Number(next) } })
        );
      }
      toast.success(translateText('Active branch switched.'));
    } catch (err: unknown) {
      // Keep prior selection on error
      toast.error(
        err instanceof Error ? err.message : translateText('Failed to switch active branch.')
      );
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 transition-colors">
      <Store className="w-3.5 h-3.5 text-brand dark:text-blue-400 shrink-0" />
      <select
        aria-label={translateText('Switch Branch')}
        disabled={switching}
        value={activeId}
        onChange={handleChange}
        className="bg-transparent text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none max-w-[140px] truncate cursor-pointer disabled:opacity-50"
      >
        {outlets.map((o) => (
          <option
            key={o.id}
            value={String(o.id)}
            className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          >
            {o.name}
          </option>
        ))}
      </select>
    </div>
  );
}
