/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Organization-11 - Custom Domain & White-Label Portal Mapping Panel
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Globe, Plus, CheckCircle2, Trash2, Loader2 } from 'lucide-react';
import { useConfirm, useTranslation } from '@/components/common';
import { getTenantDomainsApi, createTenantDomainApi, verifyTenantDomainApi, deleteTenantDomainApi } from '@/lib/api/organizationSuite';

export function OrgCustomDomainsPanel() {
  const confirm = useConfirm();
  const { translateText } = useTranslation();
  const [domains, setDomains] = useState<Array<{ id: number; domain: string; cname_target: string; is_verified: boolean; ssl_status: string }>>([]);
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
      setNotice(translateText('Domain added. Point your CNAME record to cname.codebridges.cloud and click Verify.'));
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to add domain.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
      <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2"><Globe className="w-4 h-4 text-brand" />{translateText('Custom Domains & Branded Portal')}</h3>
      {error && <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}
      {notice && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">{notice}</div>}
      <form onSubmit={handleAdd} className="flex gap-2">
        <input required placeholder="pos.yourcompany.com" value={domainInput} onChange={(e) => setDomainInput(e.target.value)} className="flex-1 px-3 py-1.5 text-xs border rounded-xl font-mono" />
        <button type="submit" disabled={submitting} className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-brand text-white flex items-center gap-1 disabled:opacity-50"><Plus className="w-3.5 h-3.5" />{translateText('Add Domain')}</button>
      </form>
      {loading ? <div className="py-4 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" /></div> : (
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b"><tr><th className="px-3 py-2 text-left">{translateText('Domain')}</th><th className="px-3 py-2 text-left">{translateText('CNAME')}</th><th className="px-3 py-2 text-left">{translateText('SSL')}</th><th className="px-3 py-2 text-right">{translateText('Actions')}</th></tr></thead>
          <tbody className="divide-y">
            {domains.length === 0 ? <tr><td colSpan={4} className="py-6 text-center text-slate-400">{translateText('No custom domains mapped yet.')}</td></tr> : domains.map((d) => (
              <tr key={d.id}>
                <td className="px-3 py-2 font-mono font-bold">{d.domain}</td>
                <td className="px-3 py-2 font-mono text-slate-500">{d.cname_target}</td>
                <td className="px-3 py-2"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${d.is_verified ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{translateText(d.ssl_status)}</span></td>
                <td className="px-3 py-2 text-right space-x-1">
                  {!d.is_verified && <button type="button" disabled={busyId === d.id} onClick={async () => { if (busyId === d.id) return; setBusyId(d.id); setError(null); try { const r = await verifyTenantDomainApi(d.id); setNotice(r?.message || translateText('Verification checked.')); await load(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Verification failed.')); } finally { setBusyId(null); } }} className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold inline-flex items-center gap-1 disabled:opacity-50"><CheckCircle2 className="w-3 h-3" />{translateText('Verify DNS')}</button>}
                  <button type="button" aria-label={translateText('Delete domain')} disabled={busyId === d.id} onClick={async () => { if (busyId === d.id) return; const ok = await confirm({ title: translateText('Delete Custom Domain'), description: `${translateText('Are you sure you want to remove')} "${d.domain}"?`, variant: 'danger', confirmText: translateText('Delete'), cancelText: translateText('Cancel') }); if (!ok) return; setBusyId(d.id); setError(null); try { await deleteTenantDomainApi(d.id); await load(); } catch (err: unknown) { setError(err instanceof Error ? err.message : translateText('Failed to delete domain.')); } finally { setBusyId(null); } }} className="text-rose-500 p-1 disabled:opacity-50"><Trash2 className="w-3.5 h-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
