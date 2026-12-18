/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Organization-14 - Workspace Developer API Keys & Webhooks Tab
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { KeyRound, Webhook, Trash2, Plus, Loader2 } from 'lucide-react';
import { useConfirm, useTranslation } from '@/components/common';
import {
  getOrgApiKeysApi,
  createOrgApiKeyApi,
  deleteOrgApiKeyApi,
  createOrgWebhookApi,
  deleteOrgWebhookApi,
} from '@/lib/api/organizationSuite';

export function WorkspaceDeveloperApiTab() {
  const confirm = useConfirm();
  const { translateText } = useTranslation();
  const [keys, setKeys] = useState<Array<{ id: number; name: string; key_prefix: string; created_at: string }>>([]);
  const [hooks, setHooks] = useState<Array<{ id: number; url: string; events: string }>>([]);
  const [keyName, setKeyName] = useState('');
  const [hookUrl, setHookUrl] = useState('');
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [creatingKey, setCreatingKey] = useState(false);
  const [creatingHook, setCreatingHook] = useState(false);
  const [busyKeyId, setBusyKeyId] = useState<number | null>(null);
  const [busyHookId, setBusyHookId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getOrgApiKeysApi();
      setKeys(Array.isArray(res?.data?.api_keys) ? res.data.api_keys : []);
      setHooks(Array.isArray(res?.data?.webhooks) ? res.data.webhooks : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load developer credentials.'));
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      {error && <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}
      {revealedSecret && (
        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-300 text-xs space-y-1">
          <p className="font-bold text-amber-900">{translateText('Copy this secret now — it will not be shown again:')}</p>
          <p className="font-mono break-all bg-white px-2.5 py-1.5 rounded-xl border border-amber-200 select-all">{revealedSecret}</p>
          <button type="button" onClick={() => setRevealedSecret(null)} className="text-[11px] font-bold text-amber-800 underline">{translateText('Dismiss')}</button>
        </div>
      )}

      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-3">
        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2"><KeyRound className="w-4 h-4 text-brand" />{translateText('Workspace API Keys')}</h3>
        <form onSubmit={async (e) => { e.preventDefault(); if (creatingKey) return; setError(null); setCreatingKey(true); try { const r = await createOrgApiKeyApi({ name: keyName.trim(), scopes: ['read', 'write'] }); setKeyName(''); if (r?.data?.plain_key) setRevealedSecret(r.data.plain_key); await load(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to create API key.')); } finally { setCreatingKey(false); } }} className="flex gap-2">
          <input required placeholder={translateText('Key label (e.g. ERP Sync)')} value={keyName} onChange={(e) => setKeyName(e.target.value)} className="flex-1 px-3 py-1.5 text-xs border rounded-xl" />
          <button type="submit" disabled={creatingKey} className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-brand text-white flex items-center gap-1 disabled:opacity-50"><Plus className="w-3.5 h-3.5" />{translateText('Generate Key')}</button>
        </form>
        {loading ? <div className="py-4 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" /></div> : (
          <ul className="divide-y text-xs">
            {keys.map((k) => (
              <li key={k.id} className="py-2 flex items-center justify-between">
                <div><span className="font-bold">{k.name}</span> <span className="font-mono text-slate-500 ml-2">{k.key_prefix}…</span></div>
                <button type="button" aria-label={translateText('Revoke API key')} disabled={busyKeyId === k.id} onClick={async () => { if (busyKeyId === k.id) return; const ok = await confirm({ title: translateText('Revoke API Key'), description: `${translateText('Are you sure you want to revoke')} "${k.name}"?`, variant: 'danger', confirmText: translateText('Revoke'), cancelText: translateText('Cancel') }); if (!ok) return; setBusyKeyId(k.id); setError(null); try { await deleteOrgApiKeyApi(k.id); await load(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to revoke key.')); } finally { setBusyKeyId(null); } }} className="text-rose-500 disabled:opacity-50"><Trash2 className="w-3.5 h-3.5" /></button>
              </li>
            ))}
            {keys.length === 0 && <li className="py-4 text-center text-slate-400">{translateText('No API keys created yet.')}</li>}
          </ul>
        )}
      </div>

      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-3">
        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2"><Webhook className="w-4 h-4 text-brand" />{translateText('Workspace Webhooks (HTTPS)')}</h3>
        <form onSubmit={async (e) => { e.preventDefault(); if (creatingHook) return; setError(null); setCreatingHook(true); try { const r = await createOrgWebhookApi({ url: hookUrl.trim(), events: ['outlet.updated', 'staff.transferred', 'billing.upgraded'] }); setHookUrl(''); if (r?.data?.signing_secret) setRevealedSecret(r.data.signing_secret); await load(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to create webhook.')); } finally { setCreatingHook(false); } }} className="flex gap-2">
          <input required type="url" placeholder="https://example.com/webhooks" value={hookUrl} onChange={(e) => setHookUrl(e.target.value)} className="flex-1 px-3 py-1.5 text-xs border rounded-xl font-mono" />
          <button type="submit" disabled={creatingHook} className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-brand text-white disabled:opacity-50">{translateText('Add Webhook')}</button>
        </form>
        <ul className="divide-y text-xs">
          {hooks.map((h) => (
            <li key={h.id} className="py-2 flex items-center justify-between">
              <span className="font-mono truncate">{h.url}</span>
              <button type="button" aria-label={translateText('Delete webhook')} disabled={busyHookId === h.id} onClick={async () => { if (busyHookId === h.id) return; const ok = await confirm({ title: translateText('Delete Webhook'), description: `${translateText('Are you sure you want to delete webhook')} "${h.url}"?`, variant: 'danger', confirmText: translateText('Delete'), cancelText: translateText('Cancel') }); if (!ok) return; setBusyHookId(h.id); setError(null); try { await deleteOrgWebhookApi(h.id); await load(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to delete webhook.')); } finally { setBusyHookId(null); } }} className="text-rose-500 disabled:opacity-50"><Trash2 className="w-3.5 h-3.5" /></button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
