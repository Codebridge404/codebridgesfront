/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Bell, Lock, Unlock, Webhook, Trash2, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
import {
  getInventoryAlertRulesApi,
  updateInventoryAlertRulesApi,
  getInventoryPeriodsApi,
  closeInventoryPeriodApi,
  reopenInventoryPeriodApi,
  getInventoryWebhooksApi,
  createInventoryWebhookApi,
  deleteInventoryWebhookApi,
} from '@/lib/api/inventorySuite';

export function InventoryGovernanceSuitePanel() {
  const { translateText } = useTranslation();
  const [tab, setTab] = useState<'alerts' | 'periods' | 'webhooks'>('alerts');
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [yearDraft, setYearDraft] = useState(() => String(new Date().getFullYear()));
  const [rules, setRules] = useState({ telegram_chat_id: '', alert_email: '', low_stock_threshold: 10, expiry_warning_days: 14, is_enabled: true });
  const [periods, setPeriods] = useState<Array<{ month: number; status: string }>>([]);
  const [hooks, setHooks] = useState<Array<{ id: number; url: string; events: string }>>([]);
  const [hookUrl, setHookUrl] = useState('');
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [a, p, w] = await Promise.all([getInventoryAlertRulesApi(), getInventoryPeriodsApi(year), getInventoryWebhooksApi()]);
      if (a?.data) setRules({ telegram_chat_id: a.data.telegram_chat_id || '', alert_email: a.data.alert_email || '', low_stock_threshold: a.data.low_stock_threshold ?? 10, expiry_warning_days: a.data.expiry_warning_days ?? 14, is_enabled: Boolean(a.data.is_enabled) });
      setPeriods(Array.isArray(p?.data) ? p.data : []);
      setHooks(Array.isArray(w?.data?.webhooks) ? w.data.webhooks : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load governance settings.'));
    } finally {
      setLoading(false);
    }
  }, [year, translateText]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const closedMap = new Map(periods.map((p) => [p.month, p.status === 'closed']));

  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-4 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <button type="button" onClick={() => setTab('alerts')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${tab === 'alerts' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}><Bell className="w-3.5 h-3.5" />{translateText('Telegram & Email Alerts')}</button>
        <button type="button" onClick={() => setTab('periods')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${tab === 'periods' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}><Lock className="w-3.5 h-3.5" />{translateText('Inventory Period Locks')}</button>
        <button type="button" onClick={() => setTab('webhooks')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${tab === 'webhooks' ? 'bg-brand text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}><Webhook className="w-3.5 h-3.5" />{translateText('Event Webhooks')}</button>
      </div>
      {error && <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">{error}</div>}
      {notice && <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">{notice}</div>}
      {loading && <div className="py-4 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400 dark:text-slate-500" /></div>}

      {!loading && tab === 'alerts' && (
        <form onSubmit={async (e) => { e.preventDefault(); setError(null); try { await updateInventoryAlertRulesApi(rules); setNotice(translateText('Alert rules saved.')); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to save alerts.')); } }} className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs max-w-2xl">
          <input placeholder={translateText('Telegram Chat ID')} value={rules.telegram_chat_id} onChange={(e) => setRules({ ...rules, telegram_chat_id: e.target.value })} className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100" />
          <input type="email" placeholder={translateText('Alert Email')} value={rules.alert_email} onChange={(e) => setRules({ ...rules, alert_email: e.target.value })} className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100" />
          <input type="number" min={0} max={100000} placeholder={translateText('Low Stock Threshold')} value={rules.low_stock_threshold} onChange={(e) => setRules({ ...rules, low_stock_threshold: Number(e.target.value) })} className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100" />
          <input type="number" min={1} max={365} placeholder={translateText('Expiry Warning Days')} value={rules.expiry_warning_days} onChange={(e) => setRules({ ...rules, expiry_warning_days: Number(e.target.value) })} className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100" />
          <label className="md:col-span-2 flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={rules.is_enabled} onChange={(e) => setRules({ ...rules, is_enabled: e.target.checked })} />
            {translateText('Enable Automated Alerts')}
          </label>
          <button type="submit" className="md:col-span-2 px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold cursor-pointer">{translateText('Save Alert Settings')}</button>
        </form>
      )}

      {!loading && tab === 'periods' && (
        <div className="space-y-3">
          <input
            type="number"
            min={2020}
            max={2040}
            value={yearDraft}
            onChange={(e) => {
              const raw = e.target.value;
              setYearDraft(raw);
              const parsed = Number(raw);
              if (raw.trim() !== '' && Number.isInteger(parsed) && parsed >= 2020 && parsed <= 2040) {
                setYear(parsed);
              }
            }}
            onBlur={() => setYearDraft(String(year))}
            className="w-24 px-2.5 py-1 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
          />
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
              const closed = Boolean(closedMap.get(m));
              return (
                <button key={m} type="button" onClick={async () => { setError(null); try { if (closed) await reopenInventoryPeriodApi(year, m); else await closeInventoryPeriodApi(year, m); await loadData(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to toggle period.')); } }} className={`p-2.5 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 cursor-pointer ${closed ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300' : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300'}`}>
                  {closed ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  <span>{year}-{String(m).padStart(2, '0')}</span>
                  <span className="text-[10px] uppercase">{translateText(closed ? 'Closed' : 'Open')}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!loading && tab === 'webhooks' && (
        <div className="space-y-3">
          {revealedSecret && (
            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/60 text-xs space-y-1">
              <p className="font-bold text-amber-900 dark:text-amber-200">{translateText('Copy this secret now — it will not be shown again:')}</p>
              <p className="font-mono break-all bg-white dark:bg-slate-900 px-2.5 py-1 rounded-xl border border-amber-200 dark:border-amber-800/60 select-all">{revealedSecret}</p>
              <button type="button" onClick={() => setRevealedSecret(null)} className="text-[11px] font-bold text-amber-800 dark:text-amber-300 underline cursor-pointer">{translateText('Dismiss')}</button>
            </div>
          )}
          <form onSubmit={async (e) => { e.preventDefault(); setError(null); try { const r = await createInventoryWebhookApi({ url: hookUrl, events: ['stock.low', 'stock.adjusted', 'po.received', 'transfer.completed'] }); setHookUrl(''); if (r?.data?.signing_secret) setRevealedSecret(r.data.signing_secret); setNotice(translateText('Webhook created.')); await loadData(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to create webhook.')); } }} className="flex gap-2">
            <input required type="url" placeholder="https://example.com/webhooks/inventory" value={hookUrl} onChange={(e) => setHookUrl(e.target.value)} className="flex-1 px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100" />
            <button type="submit" className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer">{translateText('Add Webhook')}</button>
          </form>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {hooks.map((h) => (
              <li key={h.id} className="py-2 flex items-center justify-between"><span className="font-mono">{h.url}</span><button type="button" onClick={async () => { setError(null); try { await deleteInventoryWebhookApi(h.id); await loadData(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to delete webhook.')); } }} className="text-rose-500 hover:text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
