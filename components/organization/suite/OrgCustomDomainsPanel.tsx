/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Globe, Plus, CheckCircle2, Trash2, Loader2 } from 'lucide-react';
import { useConfirm, useToast, useTranslation } from '@/components/common';
import {
  getTenantDomainsApi,
  createTenantDomainApi,
  verifyTenantDomainApi,
  deleteTenantDomainApi,
} from '@/lib/api/organizationSuite';

export function OrgCustomDomainsPanel() {
  const confirm = useConfirm();
  const toast = useToast();
  const { translateText } = useTranslation();
  const [domains, setDomains] = useState<
    Array<{ id: number; domain: string; cname_target: string; is_verified: boolean; ssl_status: string }>
  >([]);
  const [domainInput, setDomainInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getTenantDomainsApi();
      setDomains(Array.isArray(res?.data) ? res.data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load custom domains.'));
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      await createTenantDomainApi(domainInput.trim());
      setDomainInput('');
      const msg = translateText(
        'Domain added. Point your CNAME record to cname.codebridges.cloud and click Verify.'
      );
      setNotice(msg);
      toast.success(msg);
      await load();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to add domain.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (id: number) => {
    if (busyId === id) return;
    setBusyId(id);
    setError(null);
    try {
      const r = await verifyTenantDomainApi(id);
      const msg = r?.message || translateText('Verification checked.');
      setNotice(msg);
      toast.success(msg);
      await load();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Verification failed.');
      setError(msg);
      toast.error(msg);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (d: { id: number; domain: string }) => {
    if (busyId === d.id) return;
    const ok = await confirm({
      title: translateText('Delete Custom Domain'),
      description: `${translateText('Are you sure you want to remove')} "${d.domain}"?`,
      variant: 'danger',
      confirmText: translateText('Delete'),
      cancelText: translateText('Cancel'),
    });
    if (!ok) return;
    setBusyId(d.id);
    setError(null);
    try {
      await deleteTenantDomainApi(d.id);
      toast.success(translateText('Custom domain removed.'));
      await load();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to delete domain.');
      setError(msg);
      toast.error(msg);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bg-white dark:bg-[#111827] p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-brand dark:text-blue-400 flex items-center justify-center shrink-0">
          <Globe className="w-4 h-4" />
        </div>
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
          {translateText('Custom Domains & Branded Portal')}
        </h3>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
          {notice}
        </div>
      )}

      <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-2">
        <input
          required
          placeholder="pos.yourcompany.com"
          value={domainInput}
          onChange={(e) => setDomainInput(e.target.value)}
          className="flex-1 px-3 py-2 text-xs font-mono rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand/20 dark:focus:ring-brand/30 focus:border-brand transition-colors"
        />
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white active:scale-[0.98] transition-all inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0"
        >
          {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
          {translateText('Add Domain')}
        </button>
      </form>

      {loading ? (
        <div className="py-6 text-center">
          <Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400 dark:text-slate-500" />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full text-xs">
            <thead className="bg-slate-50/70 dark:bg-slate-900/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-3.5 py-2.5 text-left">{translateText('Domain')}</th>
                <th className="px-3.5 py-2.5 text-left">{translateText('CNAME')}</th>
                <th className="px-3.5 py-2.5 text-left">{translateText('SSL')}</th>
                <th className="px-3.5 py-2.5 text-right">{translateText('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-200">
              {domains.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400 dark:text-slate-500 font-medium">
                    {translateText('No custom domains mapped yet.')}
                  </td>
                </tr>
              ) : (
                domains.map((d) => (
                  <tr
                    key={d.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-3.5 py-2.5 font-mono font-bold text-slate-900 dark:text-slate-100">
                      {d.domain}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-slate-500 dark:text-slate-400">
                      {d.cname_target}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          d.is_verified
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60'
                            : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60'
                        }`}
                      >
                        {translateText(d.ssl_status)}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {!d.is_verified && (
                          <button
                            type="button"
                            disabled={busyId === d.id}
                            onClick={() => void handleVerify(d.id)}
                            className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-bold inline-flex items-center gap-1 transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {translateText('Verify DNS')}
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={translateText('Delete domain')}
                          disabled={busyId === d.id}
                          onClick={() => void handleDelete(d)}
                          className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
