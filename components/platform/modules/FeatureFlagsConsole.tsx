/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: FE #28 - Feature Flags & Beta Canary Console
 */

'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Flag,
  Plus,
  Edit3,
  Trash2,
  RefreshCw,
  AlertCircle,
  Loader2,
  X,
  Sliders,
  Layers,
  Building2,
} from 'lucide-react';
import {
  PlatformFeatureFlag,
  getFeatureFlagsApi,
  createFeatureFlagApi,
  updateFeatureFlagApi,
  deleteFeatureFlagApi,
} from '@/lib/api/superAdminSuite';
import { useTranslation, useConfirm, useToast } from '@/components/common';

const TARGET_TIER_OPTIONS = ['starter', 'growth', 'enterprise', 'vip'] as const;

interface FlagFormState {
  key: string;
  name: string;
  description: string;
  is_enabled: boolean;
  rollout_pct: number;
  target_tiers: string[];
  target_tenant_ids_raw: string;
}

const EMPTY_FORM: FlagFormState = {
  key: '',
  name: '',
  description: '',
  is_enabled: false,
  rollout_pct: 0,
  target_tiers: [],
  target_tenant_ids_raw: '',
};

function parseTenantIds(raw: string): { ids: number[]; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) return { ids: [], error: null };
  const parts = trimmed.split(/[\s,;]+/).filter(Boolean);
  const seen = new Set<number>();
  for (const part of parts) {
    if (!/^\d+$/.test(part)) {
      return { ids: [], error: `Invalid tenant ID "${part}". Use comma-separated positive integers.` };
    }
    const n = Number(part);
    if (!Number.isSafeInteger(n) || n <= 0) {
      return { ids: [], error: `Invalid tenant ID "${part}". Must be a positive integer.` };
    }
    seen.add(n);
  }
  return { ids: Array.from(seen), error: null };
}

function getTierBadgeClasses(tier: string): string {
  switch (tier.toLowerCase()) {
    case 'vip':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'enterprise':
      return 'bg-brand-subtle text-brand border-brand-border/80';
    case 'growth':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'starter':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function FeatureFlagsConsole() {
  const { translateText } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();
  const mountedRef = useRef(true);

  const [flags, setFlags] = useState<PlatformFeatureFlag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyFlagId, setBusyFlagId] = useState<number | null>(null);

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFlag, setEditingFlag] = useState<PlatformFeatureFlag | null>(null);
  const [form, setForm] = useState<FlagFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadFlags = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getFeatureFlagsApi();
      if (!mountedRef.current) return;
      setFlags(Array.isArray(res?.data) ? res.data : []);
    } catch (err: any) {
      if (!mountedRef.current) return;
      setFlags([]);
      setError(err?.message || translateText('Failed to load feature flags.'));
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    loadFlags();
  }, [loadFlags]);

  const openCreateModal = () => {
    setEditingFlag(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (flag: PlatformFeatureFlag) => {
    setEditingFlag(flag);
    setForm({
      key: flag.key,
      name: flag.name,
      description: flag.description || '',
      is_enabled: Boolean(flag.is_enabled),
      rollout_pct: Math.max(0, Math.min(100, Number(flag.rollout_pct) || 0)),
      target_tiers: Array.isArray(flag.target_tiers) ? [...flag.target_tiers] : [],
      target_tenant_ids_raw: Array.isArray(flag.target_tenant_ids)
        ? flag.target_tenant_ids.join(', ')
        : '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingFlag(null);
    setFormError(null);
  };

  const toggleTierSelection = (tier: string) => {
    setForm((prev) => {
      const exists = prev.target_tiers.includes(tier);
      return {
        ...prev,
        target_tiers: exists
          ? prev.target_tiers.filter((t) => t !== tier)
          : [...prev.target_tiers, tier],
      };
    });
  };

  const handleToggleEnabled = async (flag: PlatformFeatureFlag) => {
    if (busyFlagId !== null) return;
    const nextEnabled = !flag.is_enabled;
    setBusyFlagId(flag.id);
    try {
      await updateFeatureFlagApi(flag.id, { is_enabled: nextEnabled });
      if (!mountedRef.current) return;
      setFlags((prev) =>
        prev.map((f) => (f.id === flag.id ? { ...f, is_enabled: nextEnabled } : f))
      );
      toast.success(
        nextEnabled
          ? `${translateText('Feature flag enabled')}: ${flag.key}`
          : `${translateText('Feature flag disabled')}: ${flag.key}`,
        translateText('Flag Updated')
      );
    } catch (err: any) {
      if (!mountedRef.current) return;
      toast.error(
        err?.message || translateText('Failed to update feature flag.'),
        translateText('Update Failed')
      );
    } finally {
      if (mountedRef.current) setBusyFlagId(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setFormError(null);

    const trimmedKey = form.key.trim().toLowerCase();
    const trimmedName = form.name.trim();
    if (!editingFlag && !/^[a-z][a-z0-9_.-]{1,63}$/.test(trimmedKey)) {
      setFormError(
        translateText('Key must start with a letter and use lowercase letters, numbers, "_", ".", or "-".')
      );
      return;
    }
    if (!trimmedName) {
      setFormError(translateText('Flag name is required.'));
      return;
    }

    const rolloutPct = Math.max(0, Math.min(100, Math.round(Number(form.rollout_pct) || 0)));
    const parsedTenants = parseTenantIds(form.target_tenant_ids_raw);
    if (parsedTenants.error) {
      setFormError(translateText(parsedTenants.error));
      return;
    }

    setSaving(true);
    try {
      if (editingFlag) {
        await updateFeatureFlagApi(editingFlag.id, {
          name: trimmedName,
          description: form.description.trim() || null,
          is_enabled: form.is_enabled,
          rollout_pct: rolloutPct,
          target_tiers: form.target_tiers,
          target_tenant_ids: parsedTenants.ids,
        });
        if (!mountedRef.current) return;
        toast.success(
          `${translateText('Updated feature flag')} "${trimmedName}".`,
          translateText('Flag Saved')
        );
      } else {
        await createFeatureFlagApi({
          key: trimmedKey,
          name: trimmedName,
          description: form.description.trim() || null,
          is_enabled: form.is_enabled,
          rollout_pct: rolloutPct,
          target_tiers: form.target_tiers,
          target_tenant_ids: parsedTenants.ids,
        });
        if (!mountedRef.current) return;
        toast.success(
          `${translateText('Created feature flag')} "${trimmedKey}".`,
          translateText('Flag Created')
        );
      }

      setModalOpen(false);
      setEditingFlag(null);
      await loadFlags();
    } catch (err: any) {
      if (!mountedRef.current) return;
      setFormError(err?.message || translateText('Failed to save feature flag.'));
    } finally {
      if (mountedRef.current) setSaving(false);
    }
  };

  const handleDelete = async (flag: PlatformFeatureFlag) => {
    if (busyFlagId !== null) return;
    const ok = await confirm({
      title: translateText('Delete Feature Flag'),
      description: `${translateText('Permanently delete feature flag')} "${flag.name}" (${flag.key})? ${translateText('Tenants evaluating this key will revert to default behavior.')}`,
      variant: 'danger',
      confirmText: translateText('Delete Flag'),
      cancelText: translateText('Cancel'),
      details: [
        { label: translateText('Key'), value: flag.key },
        { label: translateText('Rollout'), value: `${flag.rollout_pct}%` },
      ],
    });
    if (!ok) return;

    setBusyFlagId(flag.id);
    try {
      await deleteFeatureFlagApi(flag.id);
      if (!mountedRef.current) return;
      toast.success(
        `${translateText('Deleted feature flag')} "${flag.key}".`,
        translateText('Flag Deleted')
      );
      await loadFlags();
    } catch (err: any) {
      if (!mountedRef.current) return;
      toast.error(
        err?.message || translateText('Failed to delete feature flag.'),
        translateText('Delete Failed')
      );
    } finally {
      if (mountedRef.current) setBusyFlagId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-subtle text-brand border border-brand-border/60 flex items-center justify-center shrink-0">
            <Flag className="w-4.5 h-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-900 tracking-tight">
              {translateText('Feature Flags & Beta Canary Console')}
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              {translateText('Control progressive percentage rollouts, subscription tier targeting, and pilot tenant access.')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadFlags}
            disabled={loading}
            aria-label={translateText('Refresh feature flags')}
            className="p-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-600 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 text-brand ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-black shadow-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{translateText('Create Flag')}</span>
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadFlags}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 transition-colors cursor-pointer"
          >
            {translateText('Retry')}
          </button>
        </div>
      )}

      {/* List / Table */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={`flag-skel-${idx}`}
              className="h-14 rounded-xl bg-slate-50 border border-slate-100 animate-pulse"
            />
          ))}
        </div>
      ) : flags.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs py-16 text-center space-y-2">
          <Flag className="w-9 h-9 mx-auto text-slate-300" />
          <p className="text-sm font-black text-slate-700">
            {translateText('No feature flags configured')}
          </p>
          <p className="text-xs text-slate-400 font-medium">
            {translateText('Create a flag to roll out beta features safely across tiers or pilot tenants.')}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200/80 text-[10px] uppercase font-black text-slate-500">
                  <th className="px-4 py-3">{translateText('Flag')}</th>
                  <th className="px-4 py-3">{translateText('Status')}</th>
                  <th className="px-4 py-3">{translateText('Rollout')}</th>
                  <th className="px-4 py-3">{translateText('Target Tiers')}</th>
                  <th className="px-4 py-3">{translateText('Pilot Tenants')}</th>
                  <th className="px-4 py-3 text-right">{translateText('Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {flags.map((flag) => {
                  const pct = Math.max(0, Math.min(100, Number(flag.rollout_pct) || 0));
                  const isBusy = busyFlagId === flag.id;
                  const tiers = Array.isArray(flag.target_tiers) ? flag.target_tiers : [];
                  const tenantIds = Array.isArray(flag.target_tenant_ids)
                    ? flag.target_tenant_ids
                    : [];

                  return (
                    <tr key={flag.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3 align-top max-w-[260px]">
                        <div className="font-black text-slate-900">{flag.name}</div>
                        <code className="text-[11px] font-mono text-brand font-bold">{flag.key}</code>
                        {flag.description && (
                          <p className="text-[11px] text-slate-500 font-medium mt-0.5 line-clamp-2">
                            {flag.description}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={flag.is_enabled}
                          aria-label={`${translateText('Toggle')} ${flag.name}`}
                          disabled={isBusy}
                          onClick={() => handleToggleEnabled(flag)}
                          className="inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                        >
                          <span
                            className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border transition-colors ${
                              flag.is_enabled
                                ? 'bg-brand border-brand'
                                : 'bg-slate-200 border-slate-300'
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transform transition-transform mt-[1px] ${
                                flag.is_enabled ? 'translate-x-4' : 'translate-x-0.5'
                              }`}
                            />
                          </span>
                          <span
                            className={`text-[11px] font-extrabold ${
                              flag.is_enabled ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            {isBusy
                              ? translateText('Updating...')
                              : flag.is_enabled
                              ? translateText('Enabled')
                              : translateText('Disabled')}
                          </span>
                        </button>
                      </td>

                      <td className="px-4 py-3 align-top min-w-[150px]">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
                            <Sliders className="w-3 h-3" />
                            {translateText('Canary')}
                          </span>
                          <span className="font-mono font-black text-slate-900">{pct}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              flag.is_enabled ? 'bg-brand' : 'bg-slate-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>

                      <td className="px-4 py-3 align-top">
                        {tiers.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {tiers.map((tier) => (
                              <span
                                key={`${flag.id}-tier-${tier}`}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border capitalize ${getTierBadgeClasses(
                                  tier
                                )}`}
                              >
                                {translateText(tier)}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 font-medium">
                            <Layers className="w-3 h-3" />
                            {translateText('All Tiers')}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 align-top">
                        {tenantIds.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-[180px]">
                            {tenantIds.map((tid) => (
                              <span
                                key={`${flag.id}-tenant-${tid}`}
                                className="px-1.5 py-0.5 rounded-md bg-slate-100 border border-slate-200/80 text-[10px] font-mono font-bold text-slate-700"
                              >
                                #{tid}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 font-medium">
                            <Building2 className="w-3 h-3" />
                            {translateText('None')}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(flag)}
                            disabled={isBusy}
                            aria-label={`${translateText('Edit')} ${flag.name}`}
                            title={translateText('Edit Flag')}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-brand hover:bg-brand-subtle border border-transparent hover:border-brand-border/60 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(flag)}
                            disabled={isBusy}
                            aria-label={`${translateText('Delete')} ${flag.name}`}
                            title={translateText('Delete Flag')}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Flag Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <form
            onSubmit={handleSave}
            className="bg-white w-full max-w-lg rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand-subtle text-brand border border-brand-border/60 flex items-center justify-center shrink-0">
                  <Flag className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    {editingFlag
                      ? translateText('Edit Feature Flag')
                      : translateText('Create Feature Flag')}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {translateText('Configure rollout percentage and targeting rules.')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label={translateText('Close modal')}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="flag-key" className="block text-xs font-extrabold text-slate-700">
                  {translateText('Flag Key')} <span className="text-rose-600">*</span>
                </label>
                <input
                  id="flag-key"
                  type="text"
                  value={form.key}
                  disabled={Boolean(editingFlag) || saving}
                  onChange={(e) => setForm((prev) => ({ ...prev, key: e.target.value }))}
                  placeholder="pos_offline_v2"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-bold text-slate-900 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="flag-name" className="block text-xs font-extrabold text-slate-700">
                  {translateText('Display Name')} <span className="text-rose-600">*</span>
                </label>
                <input
                  id="flag-name"
                  type="text"
                  value={form.name}
                  disabled={saving}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder={translateText('Offline POS v2 Engine')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="flag-description"
                className="block text-xs font-extrabold text-slate-700"
              >
                {translateText('Description')}
              </label>
              <textarea
                id="flag-description"
                rows={2}
                value={form.description}
                disabled={saving}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder={translateText('Short summary of what this flag gates...')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand"
              />
            </div>

            {/* Enabled & Rollout */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-800">
                  {translateText('Flag Enabled')}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.is_enabled}
                  aria-label={translateText('Flag Enabled')}
                  disabled={saving}
                  onClick={() => setForm((prev) => ({ ...prev, is_enabled: !prev.is_enabled }))}
                  className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border transition-colors cursor-pointer ${
                    form.is_enabled ? 'bg-brand border-brand' : 'bg-slate-200 border-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transform transition-transform mt-[1px] ${
                      form.is_enabled ? 'translate-x-4' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="flag-rollout" className="font-extrabold text-slate-700">
                    {translateText('Rollout Percentage')}
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      id="flag-rollout-num"
                      type="number"
                      min={0}
                      max={100}
                      value={form.rollout_pct}
                      disabled={saving}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          rollout_pct: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                        }))
                      }
                      aria-label={translateText('Rollout percentage numeric input')}
                      className="w-16 px-2 py-1 rounded-lg border border-slate-200 bg-white text-right font-mono font-black text-xs text-slate-900"
                    />
                    <span className="font-mono font-black text-slate-500">%</span>
                  </div>
                </div>
                <input
                  id="flag-rollout"
                  type="range"
                  min={0}
                  max={100}
                  value={form.rollout_pct}
                  disabled={saving}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, rollout_pct: Number(e.target.value) }))
                  }
                  className="w-full accent-brand cursor-pointer"
                />
              </div>
            </div>

            {/* Target Tiers */}
            <div className="space-y-1.5">
              <span className="block text-xs font-extrabold text-slate-700">
                {translateText('Target Subscription Tiers')}
              </span>
              <div className="flex flex-wrap gap-2">
                {TARGET_TIER_OPTIONS.map((tier) => {
                  const selected = form.target_tiers.includes(tier);
                  return (
                    <button
                      key={tier}
                      type="button"
                      disabled={saving}
                      onClick={() => toggleTierSelection(tier)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border capitalize transition-all cursor-pointer ${
                        selected
                          ? 'bg-brand text-white border-brand shadow-2xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {translateText(tier)}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-400 font-medium">
                {translateText('Leave unselected to target all subscription tiers.')}
              </p>
            </div>

            {/* Pilot Tenant IDs */}
            <div className="space-y-1">
              <label htmlFor="flag-tenants" className="block text-xs font-extrabold text-slate-700">
                {translateText('Pilot Tenant IDs')}
              </label>
              <input
                id="flag-tenants"
                type="text"
                value={form.target_tenant_ids_raw}
                disabled={saving}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, target_tenant_ids_raw: e.target.value }))
                }
                placeholder="101, 204, 309"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand"
              />
              <p className="text-[11px] text-slate-400 font-medium">
                {translateText('Optional comma-separated tenant numeric IDs granted canary access.')}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {translateText('Cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {editingFlag ? translateText('Save Changes') : translateText('Create Flag')}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
