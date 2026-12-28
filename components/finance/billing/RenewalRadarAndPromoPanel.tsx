/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Platform Operator Control Plane & Internal Staff RBAC — Step-Up Reauth Wiring
 */

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { StepUpReauthModal } from '@/components/security/StepUpReauthModal';
import {
  Clock,
  Tag,
  ShieldCheck,
  RefreshCw,
  Plus,
  Edit3,
  Trash2,
  Power,
  AlertTriangle,
  X,
  CheckCircle2,
  KeyRound,
} from 'lucide-react';
import {
  ExpiringSubscriptionItem,
  PlatformPaymentProvider,
  PlatformPromoCodeItem,
  createPlatformPaymentProviderApi,
  createPlatformPromoCodeApi,
  deletePlatformPromoCodeApi,
  extendSubscriptionGracePeriodApi,
  getExpiringSubscriptionsApi,
  getPlatformPaymentProvidersApi,
  getPlatformPromoCodesApi,
  overridePlatformPaymentApi,
  updatePlatformPaymentProviderApi,
  updatePlatformPromoCodeApi,
} from '@/lib/api/billing';

interface RenewalRadarAndPromoPanelProps {
  mode: 'radar' | 'promos' | 'providers';
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export function RenewalRadarAndPromoPanel({ mode, onNotify }: RenewalRadarAndPromoPanelProps) {
  // Radar state
  const [withinDays, setWithinDays] = useState<7 | 14 | 30>(30);
  const [expiring, setExpiring] = useState<ExpiringSubscriptionItem[]>([]);
  const [overdue, setOverdue] = useState<ExpiringSubscriptionItem[]>([]);
  const [radarLoading, setRadarLoading] = useState(false);
  const [graceTarget, setGraceTarget] = useState<ExpiringSubscriptionItem | null>(null);
  const [graceDays, setGraceDays] = useState(7);
  const [graceReason, setGraceReason] = useState('');
  const [pendingStepUpAction, setPendingStepUpAction] = useState<
    | null
    | { type: 'create_provider' }
    | { type: 'toggle_provider'; prov: PlatformPaymentProvider }
    | { type: 'override_payment' }
  >(null);

  // Promo state
  const [promos, setPromos] = useState<PlatformPromoCodeItem[]>([]);
  const [promosLoading, setPromosLoading] = useState(false);
  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<PlatformPromoCodeItem | null>(null);
  const [promoForm, setPromoForm] = useState({
    code: '',
    name: '',
    description: '',
    discount_type: 'percentage' as 'percentage' | 'fixed',
    discount_value: 10,
    currency: 'USD',
    max_total_uses: '' as string | number,
    max_uses_per_tenant: 1,
    expires_at: '',
    applies_to_renewals: false,
    is_active: true,
  });

  // Providers & override state
  const [providers, setProviders] = useState<PlatformPaymentProvider[]>([]);
  const [providersLoading, setProvidersLoading] = useState(false);
  const [providerModalOpen, setProviderModalOpen] = useState(false);
  const [providerForm, setProviderForm] = useState({
    name: '',
    provider: 'bakong',
    merchant_id: '',
    environment: 'sandbox' as 'sandbox' | 'production',
    api_base_url: '',
    api_key: '',
    grant_token: '',
  });
  const [overrideModalOpen, setOverrideModalOpen] = useState(false);
  const [overrideForm, setOverrideForm] = useState({
    payment_uuid: '',
    status: 'paid' as 'paid' | 'failed' | 'expired' | 'refunded' | 'reversed',
    reason: '',
    grant_token: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadRadar = useCallback(async () => {
    setRadarLoading(true);
    try {
      const res = await getExpiringSubscriptionsApi(withinDays, true);
      setExpiring(Array.isArray(res?.data) ? res.data : []);
      setOverdue(Array.isArray(res?.overdue) ? res.overdue : []);
    } catch (err: any) {
      onNotify(err?.message || 'Failed to load renewal radar.', 'error');
    } finally {
      setRadarLoading(false);
    }
  }, [withinDays, onNotify]);

  const loadPromos = useCallback(async () => {
    setPromosLoading(true);
    try {
      const res = await getPlatformPromoCodesApi({ per_page: 50 });
      setPromos(Array.isArray(res?.data) ? res.data : []);
    } catch (err: any) {
      onNotify(err?.message || 'Failed to load promo codes.', 'error');
    } finally {
      setPromosLoading(false);
    }
  }, [onNotify]);

  const loadProviders = useCallback(async () => {
    setProvidersLoading(true);
    try {
      const res = await getPlatformPaymentProvidersApi();
      setProviders(Array.isArray(res?.data) ? res.data : []);
    } catch (err: any) {
      onNotify(err?.message || 'Failed to load payment providers.', 'error');
    } finally {
      setProvidersLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    if (mode === 'radar') loadRadar();
    else if (mode === 'promos') loadPromos();
    else if (mode === 'providers') loadProviders();
  }, [mode, loadRadar, loadPromos, loadProviders]);

  const handleExtendGrace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!graceTarget || !graceReason.trim()) return;
    setSubmitting(true);
    try {
      await extendSubscriptionGracePeriodApi(graceTarget.subscription_id || graceTarget.numeric_subscription_id, {
        days: Number(graceDays) || 7,
        reason: graceReason.trim(),
      });
      onNotify(`Extended grace period for ${graceTarget.tenant_name} by ${graceDays} day(s).`);
      setGraceTarget(null);
      setGraceReason('');
      loadRadar();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to extend grace period.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openCreatePromo = () => {
    setEditingPromo(null);
    setPromoForm({
      code: '',
      name: '',
      description: '',
      discount_type: 'percentage',
      discount_value: 10,
      currency: 'USD',
      max_total_uses: '',
      max_uses_per_tenant: 1,
      expires_at: '',
      applies_to_renewals: false,
      is_active: true,
    });
    setPromoModalOpen(true);
  };

  const openEditPromo = (p: PlatformPromoCodeItem) => {
    setEditingPromo(p);
    setPromoForm({
      code: p.code,
      name: p.name,
      description: p.description || '',
      discount_type: p.discount_type,
      discount_value: Number(p.discount_value),
      currency: p.currency || 'USD',
      max_total_uses: p.max_total_uses ?? '',
      max_uses_per_tenant: p.max_uses_per_tenant ?? 1,
      expires_at: p.expires_at ? p.expires_at.slice(0, 10) : '',
      applies_to_renewals: Boolean(p.applies_to_renewals),
      is_active: Boolean(p.is_active),
    });
    setPromoModalOpen(true);
  };

  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: any = {
        code: promoForm.code.trim().toUpperCase(),
        name: promoForm.name.trim(),
        description: promoForm.description.trim() || undefined,
        discount_type: promoForm.discount_type,
        discount_value: Number(promoForm.discount_value),
        currency: promoForm.currency,
        max_total_uses: promoForm.max_total_uses !== '' ? Number(promoForm.max_total_uses) : undefined,
        max_uses_per_tenant: Number(promoForm.max_uses_per_tenant) || 1,
        expires_at: promoForm.expires_at || undefined,
        applies_to_renewals: promoForm.applies_to_renewals,
        is_active: promoForm.is_active,
      };
      if (editingPromo) {
        await updatePlatformPromoCodeApi(editingPromo.uuid || editingPromo.id, payload);
        onNotify(`Promo code ${payload.code} updated.`);
      } else {
        await createPlatformPromoCodeApi(payload);
        onNotify(`Promo code ${payload.code} created.`);
      }
      setPromoModalOpen(false);
      loadPromos();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to save promo code.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePromo = async (p: PlatformPromoCodeItem) => {
    try {
      await updatePlatformPromoCodeApi(p.uuid || p.id, { is_active: !p.is_active });
      onNotify(`Promo ${p.code} ${p.is_active ? 'disabled' : 'enabled'}.`);
      loadPromos();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to toggle promo code.', 'error');
    }
  };

  const handleDeletePromo = async (p: PlatformPromoCodeItem) => {
    try {
      await deletePlatformPromoCodeApi(p.uuid || p.id);
      onNotify(`Promo ${p.code} deleted.`);
      loadPromos();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to delete promo code.', 'error');
    }
  };

  const executeStepUpAction = async (
    action:
      | { type: 'create_provider' }
      | { type: 'toggle_provider'; prov: PlatformPaymentProvider }
      | { type: 'override_payment' },
    grantToken: string
  ) => {
    setSubmitting(true);
    try {
      if (action.type === 'create_provider') {
        await createPlatformPaymentProviderApi({
          name: providerForm.name.trim(),
          provider: providerForm.provider,
          merchant_id: providerForm.merchant_id.trim(),
          environment: providerForm.environment,
          api_base_url: providerForm.api_base_url.trim(),
          api_key: providerForm.api_key.trim(),
          grant_token: grantToken,
        });
        onNotify(`Provider "${providerForm.name}" created.`);
        setProviderModalOpen(false);
        loadProviders();
      } else if (action.type === 'toggle_provider') {
        await updatePlatformPaymentProviderApi(action.prov.uuid, {
          is_active: !action.prov.is_active,
          grant_token: grantToken,
        });
        onNotify(`Provider "${action.prov.name}" ${action.prov.is_active ? 'disabled' : 'activated'}.`);
        loadProviders();
      } else if (action.type === 'override_payment') {
        await overridePlatformPaymentApi(overrideForm.payment_uuid.trim(), {
          status: overrideForm.status,
          reason: overrideForm.reason.trim(),
          grant_token: grantToken,
        });
        onNotify(`Payment ${overrideForm.payment_uuid} overridden to ${overrideForm.status}.`);
        setOverrideModalOpen(false);
        setOverrideForm({ payment_uuid: '', status: 'paid', reason: '', grant_token: '' });
      }
    } catch (err: any) {
      onNotify(err?.message || 'Privileged billing operation failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (providerForm.grant_token.trim()) {
      await executeStepUpAction({ type: 'create_provider' }, providerForm.grant_token.trim());
      return;
    }
    setPendingStepUpAction({ type: 'create_provider' });
  };

  const handleToggleProvider = async (prov: PlatformPaymentProvider) => {
    setPendingStepUpAction({ type: 'toggle_provider', prov });
  };

  const handleOverridePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideForm.payment_uuid.trim() || !overrideForm.reason.trim()) return;
    if (overrideForm.grant_token.trim()) {
      await executeStepUpAction({ type: 'override_payment' }, overrideForm.grant_token.trim());
      return;
    }
    setPendingStepUpAction({ type: 'override_payment' });
  };

  if (mode === 'radar') {
    const combined = [...overdue, ...expiring];
    return (
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-black text-slate-900">Renewal Radar &amp; Grace Periods</h2>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200/80">
              {overdue.length} Overdue
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/80">
              {expiring.length} Expiring
            </span>
          </div>
          <div className="flex items-center gap-2">
            {([7, 14, 30] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setWithinDays(d)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                  withinDays === d
                    ? 'bg-brand text-white border-brand'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {d}d
              </button>
            ))}
            <button
              type="button"
              onClick={loadRadar}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 cursor-pointer"
              title="Refresh Radar"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${radarLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <th className="px-4 py-2.5">Organization</th>
                <th className="px-4 py-2.5">Plan</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Expires At</th>
                <th className="px-4 py-2.5">Grace Until</th>
                <th className="px-4 py-2.5">Days Left</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {radarLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400 font-semibold">
                    Loading renewal radar...
                  </td>
                </tr>
              ) : combined.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400 font-semibold">
                    No expiring or overdue subscriptions within {withinDays} days.
                  </td>
                </tr>
              ) : (
                combined.map((item) => (
                  <tr key={`${item.subscription_id}-${item.tenant_id}`} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-bold text-slate-900">{item.tenant_name}</td>
                    <td className="px-4 py-2.5 text-slate-700 font-medium">{item.plan || '—'}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          item.status === 'past_due' || item.status === 'suspended'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">
                      {item.expires_at ? new Date(item.expires_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">
                      {item.grace_period_ends_at ? new Date(item.grace_period_ends_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-slate-800">{item.days_remaining}d</td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setGraceTarget(item);
                          setGraceDays(7);
                          setGraceReason('');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-brand-subtle hover:bg-brand text-brand hover:text-white text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        Extend Grace
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {graceTarget && (
          <div className="fixed inset-0 z-[80] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleExtendGrace}
              className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900">Extend Grace Period</h3>
                <button type="button" onClick={() => setGraceTarget(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Organization: <strong className="text-slate-800">{graceTarget.tenant_name}</strong>
              </p>
              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-slate-600 uppercase">Additional Grace Days</label>
                <input
                  type="number"
                  min={1}
                  max={90}
                  required
                  value={graceDays}
                  onChange={(e) => setGraceDays(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-slate-600 uppercase">Audit Reason *</label>
                <textarea
                  required
                  rows={2}
                  value={graceReason}
                  onChange={(e) => setGraceReason(e.target.value)}
                  placeholder="e.g., Confirmed bank wire transfer pending clearance"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setGraceTarget(null)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : 'Extend Grace'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (mode === 'promos') {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-brand" />
            <h2 className="text-sm font-black text-slate-900">SaaS Promo Codes Studio</h2>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
              {promos.length} Codes
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadPromos}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${promosLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={openCreatePromo}
              className="px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Promo Code
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <th className="px-4 py-2.5">Code</th>
                <th className="px-4 py-2.5">Campaign Name</th>
                <th className="px-4 py-2.5">Discount</th>
                <th className="px-4 py-2.5">Usage</th>
                <th className="px-4 py-2.5">Expires</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {promosLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400 font-semibold">
                    Loading promo codes...
                  </td>
                </tr>
              ) : promos.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400 font-semibold">
                    No promo codes configured yet.
                  </td>
                </tr>
              ) : (
                promos.map((p) => (
                  <tr key={p.uuid || p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono font-extrabold text-brand">{p.code}</td>
                    <td className="px-4 py-2.5 font-bold text-slate-800">{p.name}</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">
                      {p.discount_type === 'percentage' ? `${p.discount_value}%` : `${p.currency} ${p.discount_value}`}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">
                      {p.times_used} / {p.max_total_uses ?? '∞'}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">
                      {p.expires_at ? new Date(p.expires_at).toLocaleDateString() : 'Never'}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          p.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {p.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditPromo(p)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-brand cursor-pointer"
                          title="Edit Promo"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTogglePromo(p)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-amber-600 cursor-pointer"
                          title="Toggle Active"
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePromo(p)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-500 hover:text-rose-600 cursor-pointer"
                          title="Delete Promo"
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

        {promoModalOpen && (
          <div className="fixed inset-0 z-[80] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleSavePromo}
              className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900">
                  {editingPromo ? `Edit Promo ${editingPromo.code}` : 'Create Promo Code'}
                </h3>
                <button type="button" onClick={() => setPromoModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Code *</label>
                  <input
                    required
                    value={promoForm.code}
                    onChange={(e) => setPromoForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                    placeholder="LAUNCH25"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Campaign Name *</label>
                  <input
                    required
                    value={promoForm.name}
                    onChange={(e) => setPromoForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Q4 Launch Promo"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Discount Type</label>
                  <select
                    value={promoForm.discount_type}
                    onChange={(e) => setPromoForm((f) => ({ ...f, discount_type: e.target.value as 'percentage' | 'fixed' }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Value *</label>
                  <input
                    type="number"
                    min={0.01}
                    step="0.01"
                    required
                    value={promoForm.discount_value}
                    onChange={(e) => setPromoForm((f) => ({ ...f, discount_value: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Max Total Uses</label>
                  <input
                    type="number"
                    min={1}
                    value={promoForm.max_total_uses}
                    onChange={(e) => setPromoForm((f) => ({ ...f, max_total_uses: e.target.value }))}
                    placeholder="Unlimited"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Expires At</label>
                  <input
                    type="date"
                    value={promoForm.expires_at}
                    onChange={(e) => setPromoForm((f) => ({ ...f, expires_at: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  />
                </div>
              </div>
              <div className="flex items-center gap-4 pt-1 text-xs font-semibold text-slate-700">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={promoForm.applies_to_renewals}
                    onChange={(e) => setPromoForm((f) => ({ ...f, applies_to_renewals: e.target.checked }))}
                  />
                  Applies to renewals
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={promoForm.is_active}
                    onChange={(e) => setPromoForm((f) => ({ ...f, is_active: e.target.checked }))}
                  />
                  Active
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPromoModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : editingPromo ? 'Save Changes' : 'Create Promo'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // mode === 'providers'
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <h2 className="text-sm font-black text-slate-900">Platform Payment Providers &amp; Manual Overrides</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOverrideModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Manual Payment Override
          </button>
          <button
            type="button"
            onClick={() => setProviderModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Provider
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[10px] font-black uppercase tracking-wider text-slate-500">
              <th className="px-4 py-2.5">Account Name</th>
              <th className="px-4 py-2.5">Provider</th>
              <th className="px-4 py-2.5">Merchant ID</th>
              <th className="px-4 py-2.5">Environment</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {providersLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-400 font-semibold">
                  Loading payment provider accounts...
                </td>
              </tr>
            ) : providers.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-400 font-semibold">
                  No payment providers configured yet.
                </td>
              </tr>
            ) : (
              providers.map((prov) => (
                <tr key={prov.uuid || prov.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 font-bold text-slate-900">{prov.name}</td>
                  <td className="px-4 py-2.5 uppercase font-mono text-slate-700">{prov.provider}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-600">{prov.merchant_id}</td>
                  <td className="px-4 py-2.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-600">
                      {prov.environment}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        prov.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {prov.is_active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleProvider(prov)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer"
                    >
                      {prov.is_active ? 'Disable' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {providerModalOpen && (
        <div className="fixed inset-0 z-[80] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateProvider}
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 inline-flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-brand" />
                Register Payment Provider Account
              </h3>
              <button type="button" onClick={() => setProviderModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Display Name *</label>
                <input
                  required
                  value={providerForm.name}
                  onChange={(e) => setProviderForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="ABA PayWay Prod"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Provider *</label>
                <select
                  value={providerForm.provider}
                  onChange={(e) => setProviderForm((f) => ({ ...f, provider: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                >
                  <option value="bakong">Bakong KHQR</option>
                  <option value="aba">ABA PayWay</option>
                  <option value="stripe">Stripe</option>
                  <option value="simulated">Simulated (Sandbox)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Merchant ID *</label>
                <input
                  required
                  value={providerForm.merchant_id}
                  onChange={(e) => setProviderForm((f) => ({ ...f, merchant_id: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Environment</label>
                <select
                  value={providerForm.environment}
                  onChange={(e) => setProviderForm((f) => ({ ...f, environment: e.target.value as 'sandbox' | 'production' }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                >
                  <option value="sandbox">Sandbox</option>
                  <option value="production">Production</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">API Base URL *</label>
                <input
                  required
                  type="url"
                  value={providerForm.api_base_url}
                  onChange={(e) => setProviderForm((f) => ({ ...f, api_base_url: e.target.value }))}
                  placeholder="https://checkout-sandbox.payway.com.kh"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">API Secret / Webhook Key *</label>
                <input
                  required
                  type="password"
                  value={providerForm.api_key}
                  onChange={(e) => setProviderForm((f) => ({ ...f, api_key: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProviderModalOpen(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Saving...' : 'Save Provider'}
              </button>
            </div>
          </form>
        </div>
      )}

      {overrideModalOpen && (
        <div className="fixed inset-0 z-[80] bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleOverridePayment}
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Audited Manual Payment Override</h3>
              <button type="button" onClick={() => setOverrideModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Payment UUID *</label>
              <input
                required
                value={overrideForm.payment_uuid}
                onChange={(e) => setOverrideForm((f) => ({ ...f, payment_uuid: e.target.value }))}
                placeholder="e.g., 9c2b..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Target Status</label>
              <select
                value={overrideForm.status}
                onChange={(e) => setOverrideForm((f) => ({ ...f, status: e.target.value as any }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
              >
                <option value="paid">Paid (Offline Bank Transfer Verified)</option>
                <option value="refunded">Refunded (Revoke Entitlements)</option>
                <option value="reversed">Reversed (Chargeback / Revoke)</option>
                <option value="failed">Failed</option>
                <option value="expired">Expired</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Audit Reason *</label>
              <textarea
                required
                rows={2}
                value={overrideForm.reason}
                onChange={(e) => setOverrideForm((f) => ({ ...f, reason: e.target.value }))}
                placeholder="Bank slip #12345 verified by finance team"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setOverrideModalOpen(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Applying...' : 'Apply Override'}
              </button>
            </div>
          </form>
        </div>
      )}
      <StepUpReauthModal
        open={Boolean(pendingStepUpAction)}
        purpose="billing_admin"
        onClose={() => setPendingStepUpAction(null)}
        onVerified={(grantToken) => {
          const action = pendingStepUpAction;
          setPendingStepUpAction(null);
          if (action) {
            void executeStepUpAction(action, grantToken);
          }
        }}
      />
    </div>
  );
}
