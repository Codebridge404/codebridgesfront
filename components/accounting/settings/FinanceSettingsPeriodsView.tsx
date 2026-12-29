/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Financial Suite Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Settings, Lock, Unlock, Save, Loader2 } from 'lucide-react';
import { useTranslation, useToast } from '@/components/common';
import {
  getFinanceSettingsApi,
  updateFinanceSettingsApi,
  getFinancePeriodsApi,
  closeFinancePeriodApi,
  reopenFinancePeriodApi,
  type FinanceSettings,
  type FinancePeriod,
} from '@/lib/api/finance';

export function FinanceSettingsPeriodsView() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [yearDraft, setYearDraft] = useState(() => String(new Date().getFullYear()));
  const isValidYear = (y: number) => Number.isInteger(y) && y >= 2020 && y <= 2040;
  const [settings, setSettings] = useState<FinanceSettings>({
    fiscal_year_start_month: 1,
    base_currency: 'USD',
    exchange_rate_khr: 4100,
    vat_rate: 10,
    ptoi_rate: 1,
    wht_rate: 15,
    approval_threshold: 1000,
  });
  const [periods, setPeriods] = useState<FinancePeriod[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sRes, pRes] = await Promise.all([getFinanceSettingsApi(), getFinancePeriodsApi(year)]);
      if (sRes?.data) setSettings(sRes.data);
      setPeriods(Array.isArray(pRes?.data) ? pRes.data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load settings.'));
    } finally {
      setLoading(false);
    }
  }, [year, translateText]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await updateFinanceSettingsApi(settings);
      toast.success(translateText('Accounting settings saved.'));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to save settings.');
      setError(msg);
      toast.error(msg);
    }
  };

  const toggleMonth = async (month: number, currentlyClosed: boolean) => {
    const draftTrimmed = yearDraft.trim();
    const draftParsed = Number(draftTrimmed);
    if (!isValidYear(year) || !draftTrimmed || !isValidYear(draftParsed)) {
      toast.error(translateText('Please enter a valid year between 2020 and 2040.'));
      return;
    }
    setError(null);
    try {
      if (currentlyClosed) await reopenFinancePeriodApi(year, month);
      else await closeFinancePeriodApi(year, month);
      toast.success(translateText(currentlyClosed ? 'Fiscal period reopened.' : 'Fiscal period closed and locked.'));
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to update period lock.');
      setError(msg);
      toast.error(msg);
    }
  };

  const closedMap = new Map(periods.map((p) => [p.month, p.status === 'closed']));

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Settings className="w-4 h-4 text-brand" />
            {translateText('Accounting & Tax Settings')}
          </h3>
          <button
            type="submit"
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            {translateText('Save Settings')}
          </button>
        </div>
        {loading ? (
          <div className="py-6 text-center">
            <Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" />
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-slate-600 dark:text-slate-300">{translateText('Base Currency')}</span>
              <select
                value={settings.base_currency}
                onChange={(e) => setSettings({ ...settings, base_currency: e.target.value as 'USD' | 'KHR' })}
                className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
              >
                <option value="USD">USD</option>
                <option value="KHR">KHR</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-600 dark:text-slate-300">{translateText('FX Rate (KHR/USD)')}</span>
              <input
                type="number"
                step="0.01"
                min={100}
                value={settings.exchange_rate_khr}
                onChange={(e) => setSettings({ ...settings, exchange_rate_khr: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-600 dark:text-slate-300">{translateText('VAT Rate (%)')}</span>
              <input
                type="number"
                step="0.01"
                min={0}
                max={50}
                value={settings.vat_rate}
                onChange={(e) => setSettings({ ...settings, vat_rate: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-600 dark:text-slate-300">{translateText('PToI Rate (%)')}</span>
              <input
                type="number"
                step="0.01"
                min={0}
                max={30}
                value={settings.ptoi_rate}
                onChange={(e) => setSettings({ ...settings, ptoi_rate: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-600 dark:text-slate-300">{translateText('WHT Rate (%)')}</span>
              <input
                type="number"
                step="0.01"
                min={0}
                max={50}
                value={settings.wht_rate}
                onChange={(e) => setSettings({ ...settings, wht_rate: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-600 dark:text-slate-300">{translateText('Approval Threshold (USD)')}</span>
              <input
                type="number"
                step="0.01"
                min={0}
                value={settings.approval_threshold}
                onChange={(e) => setSettings({ ...settings, approval_threshold: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-600 dark:text-slate-300">{translateText('Fiscal Start Month')}</span>
              <input
                type="number"
                min={1}
                max={12}
                value={settings.fiscal_year_start_month}
                onChange={(e) => setSettings({ ...settings, fiscal_year_start_month: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 font-mono"
              />
            </label>
          </div>
        )}
      </form>

      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">{translateText('Fiscal Period Locks')}</h3>
          <input
            type="number"
            min={2020}
            max={2040}
            value={yearDraft}
            onChange={(e) => {
              const raw = e.target.value;
              setYearDraft(raw);
              const parsed = Number(raw);
              if (raw.trim() !== '' && isValidYear(parsed)) {
                setYear(parsed);
              }
            }}
            onBlur={() => setYearDraft(String(year))}
            className="w-24 px-2.5 py-1 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 font-mono"
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
            const closed = Boolean(closedMap.get(m));
            return (
              <button
                key={m}
                type="button"
                onClick={() => toggleMonth(m, closed)}
                className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                  closed
                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100/80 dark:hover:bg-rose-900/40'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/40'
                }`}
              >
                {closed ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                <span className="font-mono">{year}-{String(m).padStart(2, '0')}</span>
                <span className="text-[10px] uppercase">{translateText(closed ? 'Closed' : 'Open')}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
