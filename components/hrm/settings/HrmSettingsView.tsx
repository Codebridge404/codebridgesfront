/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Settings, Calendar, Bell, Save, Plus, Trash2, Download, Send } from 'lucide-react';
import {
  createHrmHolidayApi,
  deleteHrmHolidayApi,
  dispatchHrmExpiringAlertsApi,
  getHrmHolidaysApi,
  getHrmSettingsApi,
  importHrmHolidayPresetApi,
  updateHrmSettingsApi,
} from '@/lib/api/hrm';
import { useToast, useTranslation } from '@/components/common';

export function HrmSettingsView() {
  const toast = useToast();
  const { translateText } = useTranslation();
  const [subTab, setSubTab] = useState<'policy' | 'holidays' | 'alerts'>('policy');
  const [settings, setSettings] = useState<any>(null);
  const [holidays, setHolidays] = useState<any[]>([]);
  const [year, setYear] = useState(new Date().getFullYear());
  const [saving, setSaving] = useState(false);
  const [newHoliday, setNewHoliday] = useState({ name: '', holiday_date: '' });

  const loadAll = useCallback(async () => {
    const [sRes, hRes] = await Promise.allSettled([getHrmSettingsApi(), getHrmHolidaysApi(year)]);
    if (sRes.status === 'fulfilled' && sRes.value?.data) setSettings(sRes.value.data);
    if (hRes.status === 'fulfilled') {
      setHolidays(Array.isArray(hRes.value?.data) ? hRes.value.data : []);
    }
  }, [year]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      await updateHrmSettingsApi(settings);
      toast.success(translateText('HRM policies saved.'));
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to save HRM settings.'));
    } finally {
      setSaving(false);
    }
  };

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHoliday.name.trim() || !newHoliday.holiday_date) return;
    try {
      await createHrmHolidayApi({
        name: newHoliday.name.trim(),
        holiday_date: newHoliday.holiday_date,
        country_code: 'KH',
      });
      toast.success(translateText('Holiday added.'));
      setNewHoliday({ name: '', holiday_date: '' });
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to add holiday.'));
    }
  };

  const handleImportPreset = async () => {
    try {
      const res: any = await importHrmHolidayPresetApi(year, 'KH');
      toast.success(
        `${translateText('Imported')} ${res?.inserted ?? 0} ${translateText('Cambodia national holiday(s) for')} ${year}.`
      );
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to import holiday preset.'));
    }
  };

  const handleDeleteHoliday = async (id: number) => {
    try {
      await deleteHrmHolidayApi(id);
      toast.success(translateText('Holiday removed.'));
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to remove holiday.'));
    }
  };

  const handleDispatchAlerts = async () => {
    try {
      const res: any = await dispatchHrmExpiringAlertsApi();
      toast.success(
        `${translateText('Dispatched')} ${res?.data?.alerts_dispatched ?? 0} ${translateText('expiring document alert(s).')}`
      );
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to dispatch alerts.'));
    }
  };

  return (
    <div className="space-y-4 text-slate-900 dark:text-slate-100">
      <div className="inline-flex bg-white dark:bg-slate-900 p-1 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs font-extrabold">
        <button
          type="button"
          onClick={() => setSubTab('policy')}
          className={`px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
            subTab === 'policy'
              ? 'bg-brand text-white'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Settings className="w-3.5 h-3.5" /> {translateText('Work-Hour & OT Policy')}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('holidays')}
          className={`px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
            subTab === 'holidays'
              ? 'bg-brand text-white'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" /> {translateText('Public Holidays')} ({holidays.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('alerts')}
          className={`px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
            subTab === 'alerts'
              ? 'bg-brand text-white'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Bell className="w-3.5 h-3.5" /> {translateText('HR Alert Rules')}
        </button>
      </div>

      {subTab === 'policy' && settings && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {[
              { key: 'daily_work_hours', label: 'Daily Work Hours', step: '0.5' },
              { key: 'grace_minutes', label: 'Late Grace (Minutes)', step: '1' },
              { key: 'weekday_ot_multiplier', label: 'Weekday OT Multiplier', step: '0.1' },
              { key: 'holiday_ot_multiplier', label: 'Holiday OT Multiplier', step: '0.1' },
              { key: 'nssf_employee_rate', label: 'NSSF Employee (%)', step: '0.1' },
              { key: 'nssf_employer_rate', label: 'NSSF Employer (%)', step: '0.1' },
              { key: 'nssf_cap_khr', label: 'NSSF Wage Cap (KHR)', step: '1000' },
              { key: 'exchange_rate_khr', label: 'Tax FX Rate (KHR/USD)', step: '10' },
            ].map((field) => (
              <div key={field.key}>
                <label className="block text-[11px] font-black uppercase text-slate-500 dark:text-slate-400 mb-1">
                  {translateText(field.label)}
                </label>
                <input
                  type="number"
                  step={field.step}
                  value={settings[field.key] ?? 0}
                  onChange={(e) =>
                    setSettings((s: any) => ({ ...s, [field.key]: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold text-slate-800 dark:text-slate-100"
                />
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? translateText('Saving...') : translateText('Save Policy')}
            </button>
          </div>
        </form>
      )}

      {subTab === 'holidays' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-24 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-mono font-bold"
              />
              <button
                type="button"
                onClick={handleImportPreset}
                className="px-3 py-1.5 rounded-xl bg-brand/10 dark:bg-brand/20 hover:bg-brand text-brand dark:text-blue-400 hover:text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {translateText('Import Cambodia Holiday Preset')} ({year})
              </button>
            </div>
            <form onSubmit={handleAddHoliday} className="flex items-center gap-2">
              <input
                required
                value={newHoliday.name}
                onChange={(e) => setNewHoliday((h) => ({ ...h, name: e.target.value }))}
                placeholder={translateText('Holiday name')}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-xs font-medium"
              />
              <input
                required
                type="date"
                value={newHoliday.holiday_date}
                onChange={(e) => setNewHoliday((h) => ({ ...h, holiday_date: e.target.value }))}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-medium"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> {translateText('Add')}
              </button>
            </form>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-100 dark:border-slate-800 rounded-xl overflow-hidden">
            {holidays.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 font-semibold">
                {translateText('No holidays configured for this year.')}
              </div>
            ) : (
              holidays.map((h) => (
                <div
                  key={h.id}
                  className="px-4 py-2.5 flex items-center justify-between text-xs hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <div>
                    <span className="font-bold text-slate-900 dark:text-slate-100">{h.name}</span>
                    <span className="ml-2 font-mono text-slate-500 dark:text-slate-400">
                      {h.holiday_date}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteHoliday(h.id)}
                    className="text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 p-1 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'alerts' && settings && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
                {translateText('HR Notification Channels & Alert Rules')}
              </h3>
              <p className="text-slate-500 dark:text-slate-400">
                {translateText(
                  'Automated alerts for leave approvals, payslip release, and expiring documents.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDispatchAlerts}
              className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Send className="w-3.5 h-3.5" /> {translateText('Dispatch Expiring Doc Alerts')}
            </button>
          </div>
          <div className="flex flex-wrap gap-5 font-bold text-slate-700 dark:text-slate-300">
            {(['in_app', 'email', 'telegram'] as const).map((ch) => (
              <label key={ch} className="inline-flex items-center gap-2 cursor-pointer uppercase">
                <input
                  type="checkbox"
                  checked={Boolean(settings.alert_channels?.[ch])}
                  onChange={(e) =>
                    setSettings((s: any) => ({
                      ...s,
                      alert_channels: { ...(s.alert_channels || {}), [ch]: e.target.checked },
                    }))
                  }
                />
                {ch.replace('_', '-')}
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={handleSaveSettings}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors"
          >
            <Save className="w-3.5 h-3.5" /> {translateText('Save Alert Preferences')}
          </button>
        </div>
      )}
    </div>
  );
}
