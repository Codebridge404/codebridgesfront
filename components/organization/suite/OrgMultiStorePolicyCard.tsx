/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, AlertTriangle, Sparkles, Loader2 } from 'lucide-react';
import { useToast, useTranslation } from '@/components/common';
import { getMultiStorePolicyApi, activateMultiStoreBundleApi } from '@/lib/api/organizationSuite';

export function OrgMultiStorePolicyCard() {
  const toast = useToast();
  const { translateText } = useTranslation();
  const [policy, setPolicy] = useState<{
    outlet_count: number;
    missing_modules: string[];
    can_add_more_stores: boolean;
  } | null>(null);
  const [includeFin, setIncludeFin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getMultiStorePolicyApi();
      setPolicy(res?.data ?? null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load multi-store policy.'));
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleActivate = async () => {
    setActivating(true);
    setError(null);
    setNotice(null);
    try {
      const res = await activateMultiStoreBundleApi(includeFin);
      setPolicy(res?.data ?? null);
      const msg = translateText('Multi-store prerequisite modules activated.');
      setNotice(msg);
      toast.success(msg);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : translateText('Failed to activate modules.');
      setError(msg);
      toast.error(msg);
    } finally {
      setActivating(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-[#111827] p-4 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
        <Loader2 className="w-4 h-4 animate-spin text-brand" />
        {translateText('Checking multi-store policy...')}
      </div>
    );
  }

  if (!policy) {
    return error ? (
      <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">
        {error}
      </div>
    ) : null;
  }

  const compliant = policy.can_add_more_stores;

  return (
    <div
      className={`p-5 rounded-3xl border shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-3 ${
        compliant
          ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-800/60'
          : 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200/80 dark:border-amber-800/60'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              compliant
                ? 'bg-emerald-100/80 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-100/80 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
            }`}
          >
            {compliant ? <ShieldCheck className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          </div>
          <div className="space-y-0.5">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              {translateText('Multi-Store Enterprise Policy')}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {compliant
                ? translateText('Your workspace meets all prerequisites for multi-branch operations.')
                : `${translateText(
                    'Adding a 2nd+ store requires active Inventory and HRM modules. Missing'
                  )}: ${policy.missing_modules.map((m) => translateText(m)).join(', ')}`}
            </p>
          </div>
        </div>
        {!compliant && (
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeFin}
                onChange={(e) => setIncludeFin(e.target.checked)}
                className="rounded accent-brand w-3.5 h-3.5 cursor-pointer"
              />
              {translateText('Include Financial add-on')}
            </label>
            <button
              type="button"
              disabled={activating}
              onClick={handleActivate}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-brand text-white hover:bg-brand-hover active:scale-[0.98] transition-all disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {activating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              {translateText('Activate Bundle (1-Click)')}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-2.5 rounded-xl bg-emerald-100/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold">
          {notice}
        </div>
      )}
    </div>
  );
}
