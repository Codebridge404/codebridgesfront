/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { KeyRound, Webhook, Trash2, Plus, Loader2, Copy, Check } from 'lucide-react';
import { useConfirm, useToast, useTranslation } from '@/components/common';
import {
  getOrgApiKeysApi,
  createOrgApiKeyApi,
  deleteOrgApiKeyApi,
  createOrgWebhookApi,
  deleteOrgWebhookApi,
} from '@/lib/api/organizationSuite';

export function WorkspaceDeveloperApiTab() {
  const confirm = useConfirm();
  const toast = useToast();
  const { translateText } = useTranslation();
  const [keys, setKeys] = useState<Array<{ id: number; name: string; key_prefix: string; created_at: string }>>([]);
  const [hooks, setHooks] = useState<Array<{ id: number; url: string; events: string }>>([]);
  const [keyName, setKeyName] = useState('');
  const [hookUrl, setHookUrl] = useState('');
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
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

  const handleCopySecret = async () => {
    if (!revealedSecret) return;
    try {
      await navigator.clipboard.writeText(revealedSecret);
      setCopiedSecret(true);
      toast.success(translateText('Secret copied to clipboard.'));
      setTimeout(() => setCopiedSecret(false), 2000);
    } catch {
      toast.error(translateText('Failed to copy secret.'));
    }
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingKey) return;
    setError(null);
    setCreatingKey(true);
    try {
      const r = await createOrgApiKeyApi({ name: keyName.trim(), scopes: ['read', 'write'] });
      setKeyName('');
      if (r?.data?.plain_key) setRevealedSecret(r.data.plain_key);
      toast.success(translateText('API key generated.'));
      await load();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to create API key.');
      setError(msg);
      toast.error(msg);
    } finally {
      setCreatingKey(false);
    }
  };

  const handleRevokeKey = async (k: { id: number; name: string }) => {
    if (busyKeyId === k.id) return;
    const ok = await confirm({
      title: translateText('Revoke API Key'),
      description: `${translateText('Are you sure you want to revoke')} "${k.name}"?`,
      variant: 'danger',
      confirmText: translateText('Revoke'),
      cancelText: translateText('Cancel'),
    });
    if (!ok) return;
    setBusyKeyId(k.id);
    setError(null);
    try {
      await deleteOrgApiKeyApi(k.id);
      toast.success(translateText('API key revoked.'));
      await load();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to revoke key.');
      setError(msg);
      toast.error(msg);
    } finally {
      setBusyKeyId(null);
    }
  };

  const handleCreateHook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingHook) return;
    setError(null);
    setCreatingHook(true);
    try {
      const r = await createOrgWebhookApi({
        url: hookUrl.trim(),
        events: ['outlet.updated', 'staff.transferred', 'billing.upgraded'],
      });
      setHookUrl('');
      if (r?.data?.signing_secret) setRevealedSecret(r.data.signing_secret);
      toast.success(translateText('Webhook endpoint added.'));
      await load();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to create webhook.');
      setError(msg);
      toast.error(msg);
    } finally {
      setCreatingHook(false);
    }
  };

  const handleDeleteHook = async (h: { id: number; url: string }) => {
    if (busyHookId === h.id) return;
    const ok = await confirm({
      title: translateText('Delete Webhook'),
      description: `${translateText('Are you sure you want to delete webhook')} "${h.url}"?`,
      variant: 'danger',
      confirmText: translateText('Delete'),
      cancelText: translateText('Cancel'),
    });
    if (!ok) return;
    setBusyHookId(h.id);
    setError(null);
    try {
      await deleteOrgWebhookApi(h.id);
      toast.success(translateText('Webhook deleted.'));
      await load();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to delete webhook.');
      setError(msg);
      toast.error(msg);
    } finally {
      setBusyHookId(null);
    }
  };

  const inputClass =
    'flex-1 px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand/20 dark:focus:ring-brand/30 focus:border-brand transition-colors';

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          {error}
        </div>
      )}

      {revealedSecret && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-800/60 text-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="font-bold text-amber-900 dark:text-amber-200">
              {translateText('Copy this secret now — it will not be shown again:')}
            </p>
            <button
              type="button"
              onClick={() => void handleCopySecret()}
              className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/50 hover:bg-amber-200/80 dark:hover:bg-amber-900/80 text-amber-900 dark:text-amber-200 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            >
              {copiedSecret ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copiedSecret ? translateText('Copied') : translateText('Copy')}
            </button>
          </div>
          <p className="font-mono break-all bg-white dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 px-3 py-2 rounded-xl border border-amber-200/80 dark:border-amber-800/60 select-all">
            {revealedSecret}
          </p>
          <button
            type="button"
            onClick={() => setRevealedSecret(null)}
            className="text-[11px] font-bold text-amber-800 dark:text-amber-300 underline cursor-pointer"
          >
            {translateText('Dismiss')}
          </button>
        </div>
      )}

      <div className="bg-white dark:bg-[#111827] p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-brand dark:text-blue-400 flex items-center justify-center shrink-0">
            <KeyRound className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
            {translateText('Workspace API Keys')}
          </h3>
        </div>

        <form onSubmit={handleCreateKey} className="flex flex-col sm:flex-row gap-2">
          <input
            required
            placeholder={translateText('Key label (e.g. ERP Sync)')}
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
            className={inputClass}
          />
          <button
            type="submit"
            disabled={creatingKey}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white active:scale-[0.98] transition-all inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0"
          >
            {creatingKey ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            {translateText('Generate Key')}
          </button>
        </form>

        {loading ? (
          <div className="py-6 text-center">
            <Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400 dark:text-slate-500" />
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/30">
            {keys.map((k) => (
              <li
                key={k.id}
                className="px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="min-w-0">
                  <span className="font-bold text-slate-900 dark:text-slate-100">{k.name}</span>{' '}
                  <span className="font-mono text-slate-500 dark:text-slate-400 ml-2">
                    {k.key_prefix}…
                  </span>
                </div>
                <button
                  type="button"
                  aria-label={translateText('Revoke API key')}
                  disabled={busyKeyId === k.id}
                  onClick={() => void handleRevokeKey(k)}
                  className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
            {keys.length === 0 && (
              <li className="py-6 text-center text-slate-400 dark:text-slate-500 font-medium">
                {translateText('No API keys created yet.')}
              </li>
            )}
          </ul>
        )}
      </div>

      <div className="bg-white dark:bg-[#111827] p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-brand dark:text-blue-400 flex items-center justify-center shrink-0">
            <Webhook className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
            {translateText('Workspace Webhooks (HTTPS)')}
          </h3>
        </div>

        <form onSubmit={handleCreateHook} className="flex flex-col sm:flex-row gap-2">
          <input
            required
            type="url"
            placeholder="https://example.com/webhooks"
            value={hookUrl}
            onChange={(e) => setHookUrl(e.target.value)}
            className={`${inputClass} font-mono`}
          />
          <button
            type="submit"
            disabled={creatingHook}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white active:scale-[0.98] transition-all inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0"
          >
            {creatingHook ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            {translateText('Add Webhook')}
          </button>
        </form>

        <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/30">
          {hooks.map((h) => (
            <li
              key={h.id}
              className="px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors"
            >
              <span className="font-mono truncate text-slate-800 dark:text-slate-200">{h.url}</span>
              <button
                type="button"
                aria-label={translateText('Delete webhook')}
                disabled={busyHookId === h.id}
                onClick={() => void handleDeleteHook(h)}
                className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </li>
          ))}
          {hooks.length === 0 && (
            <li className="py-6 text-center text-slate-400 dark:text-slate-500 font-medium">
              {translateText('No webhooks configured yet.')}
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
