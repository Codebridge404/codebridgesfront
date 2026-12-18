/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Financial-Phase-1 - Bilingual Accounting Settings & Fiscal Period Locks (#12)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Settings, Lock, Unlock, Save, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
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
  const [notice, setNotice] = useState<string | null>(null);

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
    setNotice(null);
    try {
      await updateFinanceSettingsApi(settings);
      setNotice(translateText('Accounting settings saved.'));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to save settings.'));
    }
  };

  const toggleMonth = async (month: number, currentlyClosed: boolean) => {
    const draftTrimmed = yearDraft.trim();
    const draftParsed = Number(draftTrimmed);
    if (!isValidYear(year) || !draftTrimmed || !isValidYear(draftParsed)) {
      setError(translateText('Please enter a valid year between 2020 and 2040.'));
      return;
    }
    setError(null);
    setNotice(null);
    try {
      if (currentlyClosed) await reopenFinancePeriodApi(year, month);
      else await closeFinancePeriodApi(year, month);
      setNotice(translateText(currentlyClosed ? 'Fiscal period reopened.' : 'Fiscal period closed and locked.'));
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to update period lock.'));
    }
  };

  const closedMap = new Map(periods.map((p) => [p.month, p.status === 'closed']));

  return (
    <div className="space-y-4">
      {error && <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}
      {notice && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">{notice}</div>}

      <form onSubmit={handleSave} className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Settings className="w-4 h-4 text-brand" />
            {translateText('Accounting & Tax Settings')}
          </h3>
          <button type="submit" className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-brand text-white flex items-center gap-1"><Save className="w-3.5 h-3.5" />{translateText('Save Settings')}</button>
        </div>
        {loading ? (
          <div className="py-6 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" /></div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1"><span className="font-bold text-slate-600">{translateText('Base Currency')}</span>
              <select value={settings.base_currency} onChange={(e) => setSettings({ ...settings, base_currency: e.target.value as 'USD' | 'KHR' })} className="w-full px-2.5 py-1.5 border rounded-xl">
                <option value="USD">USD</option><option value="KHR">KHR</option>
              </select>
            </label>
            <label className="space-y-1"><span className="font-bold text-slate-600">{translateText('FX Rate (KHR/USD)')}</span>
              <input type="number" step="0.01" min={100} value={settings.exchange_rate_khr} onChange={(e) => setSettings({ ...settings, exchange_rate_khr: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border rounded-xl font-mono" />
            </label>
            <label className="space-y-1"><span className="font-bold text-slate-600">{translateText('VAT Rate (%)')}</span>
              <input type="number" step="0.01" min={0} max={50} value={settings.vat_rate} onChange={(e) => setSettings({ ...settings, vat_rate: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border rounded-xl font-mono" />
            </label>
            <label className="space-y-1"><span className="font-bold text-slate-600">{translateText('PToI Rate (%)')}</span>
              <input type="number" step="0.01" min={0} max={30} value={settings.ptoi_rate} onChange={(e) => setSettings({ ...settings, ptoi_rate: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border rounded-xl font-mono" />
            </label>
            <label className="space-y-1"><span className="font-bold text-slate-600">{translateText('WHT Rate (%)')}</span>
              <input type="number" step="0.01" min={0} max={50} value={settings.wht_rate} onChange={(e) => setSettings({ ...settings, wht_rate: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border rounded-xl font-mono" />
            </label>
            <label className="space-y-1"><span className="font-bold text-slate-600">{translateText('Approval Threshold (USD)')}</span>
              <input type="number" step="0.01" min={0} value={settings.approval_threshold} onChange={(e) => setSettings({ ...settings, approval_threshold: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border rounded-xl font-mono" />
            </label>
            <label className="space-y-1"><span className="font-bold text-slate-600">{translateText('Fiscal Start Month')}</span>
              <input type="number" min={1} max={12} value={settings.fiscal_year_start_month} onChange={(e) => setSettings({ ...settings, fiscal_year_start_month: Number(e.target.value) })} className="w-full px-2.5 py-1.5 border rounded-xl font-mono" />
            </label>
          </div>
        )}
      </form>

      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-900">{translateText('Fiscal Period Locks')}</h3>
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
            className="w-24 px-2.5 py-1 text-xs border rounded-xl font-mono"
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
            const closed = Boolean(closedMap.get(m));
            return (
              <button key={m} type="button" onClick={() => toggleMonth(m, closed)} className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 ${closed ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
                {closed ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                <span>{year}-{String(m).padStart(2, '0')}</span>
                <span className="text-[10px] uppercase">{translateText(closed ? 'Closed' : 'Open')}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
