/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Super Admin Profile UI Redesign
 */

'use client';

import React, { useEffect, useState } from 'react';
import { Clock, Activity, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  getSessionSettingsApi,
  updateSessionSettingsApi,
  pingSessionApi,
} from '@/lib/api/sessions';
import { useTranslation } from '@/components/common/LanguageContext';

export function SessionInactivityCard() {
  const { translateText } = useTranslation();
  const [days, setDays] = useState<number>(180);
  const [options, setOptions] = useState<number[]>([7, 30, 90, 180, 365]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pinging, setPinging] = useState(false);
  const [lastPing, setLastPing] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    getSessionSettingsApi()
      .then((res) => {
        if (!mounted || !res?.data) return;
        setDays(res.data.session_inactivity_days || 180);
        if (Array.isArray(res.data.available_options) && res.data.available_options.length > 0) {
          setOptions(res.data.available_options);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSave = async (nextDays: number) => {
    setDays(nextDays);
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await updateSessionSettingsApi(nextDays);
      setStatusMsg(
        `${translateText('Idle session timeout updated to')} ${nextDays} ${translateText('Days')}.`
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '';
      setErrorMsg(message || translateText('Failed to update session timeout.'));
    } finally {
      setSaving(false);
    }
  };

  const handlePing = async () => {
    setPinging(true);
    setErrorMsg(null);
    try {
      const res = await pingSessionApi();
      setLastPing(res?.data?.last_used_at || new Date().toISOString());
      setStatusMsg(translateText('Session heartbeat acknowledged.'));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '';
      setErrorMsg(message || translateText('Heartbeat failed.'));
    } finally {
      setPinging(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-brand-subtle dark:bg-brand/15 text-brand border border-brand/20 dark:border-brand/30 flex items-center justify-center shadow-xs shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              {translateText('Session Inactivity Timeout & Heartbeat')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {translateText('Automatically expire inactive device sessions after the selected retention window.')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handlePing}
          disabled={pinging}
          className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
        >
          <Activity className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>{pinging ? translateText('Pinging...') : translateText('Send Heartbeat')}</span>
        </button>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            disabled={loading || saving}
            onClick={() => handleSave(opt)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-50 ${
              days === opt
                ? 'bg-brand text-white border-brand shadow-xs'
                : 'bg-slate-50/70 dark:bg-slate-900/50 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {opt} {translateText('Days')}
          </button>
        ))}
      </div>

      {lastPing && (
        <p className="text-[11px] text-slate-400 dark:text-slate-500">
          {translateText('Last heartbeat acknowledged:')} {new Date(lastPing).toLocaleString()}
        </p>
      )}
    </div>
  );
}
