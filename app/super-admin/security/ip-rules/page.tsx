/**
 * Author: Antigravity Team
 * Date: 2026-12-05
 * Task: Super Admin Platform IP Allowlist / Blocklist & WAF Rules UI
 */

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Plus, Trash2, RefreshCw, ShieldAlert, CheckCircle2 } from 'lucide-react';
import {
  PlatformIpRuleItem,
  createIpRuleApi,
  deleteIpRuleApi,
  getIpRulesApi,
} from '@/lib/api/securityEvents';
import { ConfirmDialog, useToast, useTranslation } from '@/components/common';

export default function SuperAdminIpRulesPage() {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [rules, setRules] = useState<PlatformIpRuleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'all' | 'allow' | 'block'>('all');
  const [ipOrCidr, setIpOrCidr] = useState('');
  const [ruleType, setRuleType] = useState<'allow' | 'block'>('block');
  const [reason, setReason] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PlatformIpRuleItem | null>(null);

  const loadRules = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getIpRulesApi(filterType === 'all' ? undefined : filterType);
      setRules(Array.isArray(res?.data) ? res.data : []);
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to load IP rules.'));
    } finally {
      setLoading(false);
    }
  }, [filterType, toast, translateText]);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ipOrCidr.trim()) return;
    try {
      setSaving(true);
      await createIpRuleApi({
        ip_or_cidr: ipOrCidr.trim(),
        rule_type: ruleType,
        reason: reason.trim() || undefined,
        is_active: true,
        expires_at: expiresAt || undefined,
      });
      toast.success(translateText('Platform IP rule saved successfully.'));
      setIpOrCidr('');
      setReason('');
      setExpiresAt('');
      await loadRules();
    } catch (err: any) {
      toast.error(err?.message || translateText('Operation failed.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteIpRuleApi(deleteTarget.id);
      toast.success(translateText('Platform IP rule deleted successfully.'));
      setDeleteTarget(null);
      await loadRules();
    } catch (err: any) {
      toast.error(err?.message || translateText('Operation failed.'));
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-5 max-w-6xl mx-auto font-sans pb-12">
      <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-brand-subtle border border-brand/20 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-brand" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900">{translateText('IP Rules & WAF Access Control')}</h1>
            <p className="text-xs text-slate-500 font-medium">
              {translateText('Manage platform-wide IPv4, IPv6, and CIDR allowlist and blocklist rules.')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadRules}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{translateText('Refresh')}</span>
        </button>
      </div>

      {/* Add Rule Form */}
      <form
        onSubmit={handleCreate}
        className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs grid grid-cols-1 md:grid-cols-5 gap-3 items-end text-xs"
      >
        <div>
          <label className="block font-bold text-slate-700 mb-1">{translateText('IP or CIDR *')}</label>
          <input
            type="text"
            required
            value={ipOrCidr}
            onChange={(e) => setIpOrCidr(e.target.value)}
            placeholder="e.g. 203.0.113.10 or 10.0.0.0/24"
            className="w-full px-3 py-2 rounded-xl border border-slate-200"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 mb-1">{translateText('Rule Type')}</label>
          <select
            value={ruleType}
            onChange={(e) => setRuleType(e.target.value as 'allow' | 'block')}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
          >
            <option value="block">{translateText('Blocklist')}</option>
            <option value="allow">{translateText('Allowlist')}</option>
          </select>
        </div>
        <div>
          <label className="block font-bold text-slate-700 mb-1">{translateText('Reason')}</label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={translateText('Office VPN / Brute-force block')}
            className="w-full px-3 py-2 rounded-xl border border-slate-200"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 mb-1">{translateText('Expires At (Optional)')}</label>
          <input
            type="datetime-local"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>{saving ? translateText('Saving...') : translateText('Add IP Rule')}</span>
        </button>
      </form>

      {/* Filter Tabs */}
      <div className="inline-flex bg-white p-1 rounded-2xl border border-slate-200 text-xs font-extrabold">
        {(['all', 'block', 'allow'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilterType(t)}
            className={`px-4 py-2 rounded-xl cursor-pointer transition-all capitalize ${
              filterType === t ? 'bg-brand text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t === 'all' ? translateText('All Rules') : t === 'block' ? translateText('Blocklist') : translateText('Allowlist')}
          </button>
        ))}
      </div>

      {/* Rules Table */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs font-bold text-slate-400">
            {translateText('Loading IP rules...')}
          </div>
        ) : rules.length === 0 ? (
          <div className="py-16 text-center text-xs font-bold text-slate-400">
            {translateText('No IP rules configured yet.')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-[10px] uppercase font-black text-slate-500">
                  <th className="px-4 py-3">{translateText('IP / CIDR')}</th>
                  <th className="px-4 py-3">{translateText('Rule Type')}</th>
                  <th className="px-4 py-3">{translateText('Reason')}</th>
                  <th className="px-4 py-3">{translateText('Expires At')}</th>
                  <th className="px-4 py-3">{translateText('Status')}</th>
                  <th className="px-4 py-3 text-right">{translateText('Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rules.map((rule) => (
                  <tr key={rule.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">{rule.ip_or_cidr}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                          rule.rule_type === 'allow'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {rule.rule_type === 'allow' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <ShieldAlert className="w-3 h-3" />
                        )}
                        {rule.rule_type === 'allow' ? translateText('Allowlist') : translateText('Blocklist')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 font-medium">{rule.reason || '—'}</td>
                    <td className="px-4 py-3 text-slate-500">
                      {rule.expires_at ? new Date(rule.expires_at).toLocaleString() : translateText('Never')}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                          rule.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {rule.is_active ? translateText('Active') : translateText('Inactive')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(rule)}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title={translateText('Delete')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        variant="danger"
        title={translateText('Delete IP Rule')}
        description={deleteTarget ? `Remove rule for "${deleteTarget.ip_or_cidr}"?` : ''}
        confirmText={translateText('Delete')}
      />
    </div>
  );
}
