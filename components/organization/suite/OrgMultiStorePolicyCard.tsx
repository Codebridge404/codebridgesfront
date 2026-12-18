/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Organization-13 - Multi-Store Enterprise Policy & 1-Click Prerequisite Bundle Card
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, AlertTriangle, Sparkles, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
import { getMultiStorePolicyApi, activateMultiStoreBundleApi } from '@/lib/api/organizationSuite';

export function OrgMultiStorePolicyCard() {
  const { translateText } = useTranslation();
  const [policy, setPolicy] = useState<{ outlet_count: number; missing_modules: string[]; can_add_more_stores: boolean } | null>(null);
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
      setNotice(translateText('Multi-store prerequisite modules activated.'));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to activate modules.'));
    } finally {
      setActivating(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white p-4 rounded-3xl border border-slate-200/90 shadow-xs flex items-center gap-2 text-xs text-slate-400">
        <Loader2 className="w-4 h-4 animate-spin" />{translateText('Checking multi-store policy...')}
      </div>
    );
  }

  if (!policy) {
    return error ? (
      <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>
    ) : null;
  }

  const compliant = policy.can_add_more_stores;

  return (
    <div className={`p-5 rounded-3xl border shadow-xs space-y-3 ${compliant ? 'bg-emerald-50/50 border-emerald-200' : 'bg-amber-50/70 border-amber-200'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            {compliant ? <ShieldCheck className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-amber-600" />}
            {translateText('Multi-Store Enterprise Policy')}
          </h3>
          <p className="text-xs text-slate-600">
            {compliant
              ? translateText('Your workspace meets all prerequisites for multi-branch operations.')
              : `${translateText('Adding a 2nd+ store requires active Inventory and HRM modules. Missing')}: ${policy.missing_modules.map((m) => translateText(m)).join(', ')}`}
          </p>
        </div>
        {!compliant && (
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <input type="checkbox" checked={includeFin} onChange={(e) => setIncludeFin(e.target.checked)} />
              {translateText('Include Financial add-on')}
            </label>
            <button type="button" disabled={activating} onClick={handleActivate} className="px-3.5 py-2 rounded-xl text-xs font-bold bg-brand text-white hover:bg-brand-hover disabled:opacity-50 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />{translateText('Activate Bundle (1-Click)')}
            </button>
          </div>
        )}
      </div>
      {error && <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}
      {notice && <div className="p-2 rounded-xl bg-emerald-100/70 border border-emerald-200 text-emerald-800 text-xs font-semibold">{notice}</div>}
    </div>
  );
}
