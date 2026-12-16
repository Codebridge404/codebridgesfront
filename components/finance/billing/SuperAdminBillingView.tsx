/**
 * Author: Antigravity Team
 * Date: 2026-12-02
 * Task: Dynamic Client Tiers, Currencies & Bilingual Subscription Management Control Center
 */

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  CreditCard,
  CheckCircle2,
  RefreshCw,
  Plus,
  Users,
  DollarSign,
  TrendingUp,
  Layers,
  Search,
  SlidersHorizontal,
  Edit3,
  Trash2,
  Power,
} from 'lucide-react';
import {
  assignTenantSubscriptionApi,
  createClientTierApi,
  createSubscriptionPlanApi,
  deleteClientTierApi,
  deleteSubscriptionPlanApi,
  getClientTiersApi,
  getSubscriptionPlansApi,
  getSuperAdminTenantsApi,
  updateClientTierApi,
  updateSubscriptionPlanApi,
} from '@/lib/api';
import { ConfirmDialog, useTranslation } from '@/components/common';
import { AvailableModuleItem, ClientTierItem, SubscriptionPlan, SubscriptionPlansSummary } from './types';
import { SubscriptionPlanCard } from './SubscriptionPlanCard';
import { PlanEditorModal } from './PlanEditorModal';
import { TierEditorModal } from './TierEditorModal';
import { AssignTenantPlanModal } from './AssignTenantPlanModal';
import { RenewalRadarAndPromoPanel } from './RenewalRadarAndPromoPanel';

export function SuperAdminBillingView() {
  const { translateText } = useTranslation();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [tiers, setTiers] = useState<ClientTierItem[]>([]);
  const [currencies, setCurrencies] = useState<string[]>(['USD', 'KHR', 'EUR', 'SGD']);
  const [availableModules, setAvailableModules] = useState<AvailableModuleItem[]>([]);
  const [summary, setSummary] = useState<SubscriptionPlansSummary | null>(null);
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'plans' | 'subscribers' | 'tiers' | 'radar' | 'promos' | 'providers'>('plans');
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'annual'>('monthly');
  const [tenantSearch, setTenantSearch] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SubscriptionPlan | null>(null);

  const [tierEditorOpen, setTierEditorOpen] = useState(false);
  const [editingTier, setEditingTier] = useState<ClientTierItem | null>(null);
  const [deleteTierTarget, setDeleteTierTarget] = useState<ClientTierItem | null>(null);

  const [assignTarget, setAssignTarget] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [plansRes, tenantsRes, tiersRes] = await Promise.all([
        getSubscriptionPlansApi(),
        getSuperAdminTenantsApi(),
        getClientTiersApi(),
      ]);
      if (plansRes?.data) {
        setPlans(plansRes.data);
        setSummary(plansRes.summary ?? null);
      }
      if (Array.isArray(plansRes?.currencies) && plansRes.currencies.length > 0) {
        setCurrencies(plansRes.currencies);
      }
      if (Array.isArray(plansRes?.available_modules)) {
        setAvailableModules(plansRes.available_modules);
      }
      if (tiersRes?.success && Array.isArray(tiersRes.data)) {
        setTiers(tiersRes.data);
      } else if (Array.isArray(tiersRes)) {
        setTiers(tiersRes);
      }
      if (tenantsRes?.success && Array.isArray(tenantsRes.data)) {
        setTenants(tenantsRes.data);
      } else if (Array.isArray(tenantsRes)) {
        setTenants(tenantsRes);
      }
    } catch (err: any) {
      showToast(err?.message || translateText('Operation failed.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSavePlan = async (payload: Record<string, any>, editing: SubscriptionPlan | null) => {
    try {
      setSaving(true);
      if (editing) {
        await updateSubscriptionPlanApi(editing.id, payload);
        showToast(translateText('Plan updated successfully.'));
      } else {
        await createSubscriptionPlanApi(payload);
        showToast(translateText('Plan created successfully.'));
      }
      setEditorOpen(false);
      setEditingPlan(null);
      await loadAll();
    } catch (err: any) {
      showToast(err?.message || translateText('Operation failed.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (plan: SubscriptionPlan) => {
    try {
      const nextActive = plan.is_active === false;
      await updateSubscriptionPlanApi(plan.id, { is_active: nextActive });
      showToast(nextActive ? translateText('Plan activated.') : translateText('Plan archived.'));
      await loadAll();
    } catch (err: any) {
      showToast(err?.message || translateText('Operation failed.'), 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteSubscriptionPlanApi(deleteTarget.id);
      showToast(translateText('Plan deleted successfully.'));
      setDeleteTarget(null);
      await loadAll();
    } catch (err: any) {
      showToast(err?.message || translateText('Operation failed.'), 'error');
      setDeleteTarget(null);
    }
  };

  const handleSaveTier = async (payload: Record<string, any>, editing: ClientTierItem | null) => {
    try {
      setSaving(true);
      if (editing) {
        await updateClientTierApi(editing.id, payload);
        showToast(translateText('Client tier updated successfully.'));
      } else {
        await createClientTierApi(payload);
        showToast(translateText('Client tier created successfully.'));
      }
      setTierEditorOpen(false);
      setEditingTier(null);
      await loadAll();
    } catch (err: any) {
      showToast(err?.message || translateText('Operation failed.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleTierActive = async (tier: ClientTierItem) => {
    try {
      const nextActive = tier.is_active === false;
      await updateClientTierApi(tier.id, { is_active: nextActive });
      showToast(nextActive ? translateText('Tier activated.') : translateText('Tier archived.'));
      await loadAll();
    } catch (err: any) {
      showToast(err?.message || translateText('Operation failed.'), 'error');
    }
  };

  const handleConfirmDeleteTier = async () => {
    if (!deleteTierTarget) return;
    try {
      await deleteClientTierApi(deleteTierTarget.id);
      showToast(translateText('Client tier deleted successfully.'));
      setDeleteTierTarget(null);
      await loadAll();
    } catch (err: any) {
      showToast(err?.message || translateText('Operation failed.'), 'error');
      setDeleteTierTarget(null);
    }
  };

  const handleAssignTenantPlan = async (
    tenantId: string | number,
    payload: {
      plan_name: string;
      billing_cycle: 'monthly' | 'quarterly' | 'annual';
      price: number;
      currency?: string;
      client_tier: string;
      max_outlets: number;
      max_registers: number;
      max_users: number;
      expires_at: string;
      module_keys?: string[];
      sync_modules?: boolean;
      notes?: string;
    }
  ) => {
    try {
      setSaving(true);
      await assignTenantSubscriptionApi(tenantId, payload);
      showToast(translateText('Subscription plan assigned successfully.'));
      setAssignTarget(null);
      await loadAll();
    } catch (err: any) {
      showToast(err?.message || translateText('Operation failed.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const filteredTenants = tenants.filter((t) => {
    if (!tenantSearch.trim()) return true;
    const q = tenantSearch.toLowerCase();
    return (
      String(t.name || '').toLowerCase().includes(q) ||
      String(t.client_tier || '').toLowerCase().includes(q) ||
      String(t.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5 max-w-7xl mx-auto font-sans pb-12">
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-2xl text-white text-xs font-bold shadow-2xl flex items-center gap-2 border ${
              toast.type === 'error'
                ? 'bg-rose-600 border-rose-500'
                : 'bg-slate-900 border-slate-800'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-white" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Command Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-brand-subtle border border-brand/20 flex items-center justify-center">
            <CreditCard className="w-6 h-6 text-brand" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                {translateText('Subscription Management')}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-brand-subtle text-brand text-[10px] font-extrabold border border-brand/20 uppercase">
                {translateText('Main Controller')}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              {translateText('Configure platform pricing tiers, resource quotas, and manage client organization subscriptions.')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadAll}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{translateText('Refresh')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (tab === 'tiers') {
                setEditingTier(null);
                setTierEditorOpen(true);
              } else {
                setEditingPlan(null);
                setEditorOpen(true);
              }
            }}
            className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold shadow-md shadow-brand/25 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{tab === 'tiers' ? translateText('Create Tier') : translateText('Create Plan')}</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{translateText('Active Plans')}</span>
            <Layers className="w-4 h-4 text-brand" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1.5">
            {summary?.active_plans ?? plans.filter((p) => p.is_active !== false).length}{' '}
            <span className="text-xs font-bold text-slate-400">/ {summary?.total_plans ?? plans.length}</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{translateText('Subscribed Organizations')}</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1.5">
            {summary?.total_subscribers ?? tenants.length}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{translateText('Estimated MRR')}</span>
            <DollarSign className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1.5">
            ${(summary?.estimated_mrr ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{translateText('Estimated ARR')}</span>
            <TrendingUp className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1.5">
            ${(summary?.estimated_arr ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Tabs + Billing Cycle Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-white p-1 rounded-2xl border border-slate-200 text-xs font-extrabold">
          <button
            type="button"
            onClick={() => setTab('plans')}
            className={`px-4 py-2 rounded-xl cursor-pointer transition-all ${tab === 'plans' ? 'bg-brand text-white shadow-sm shadow-brand/25' : 'text-slate-600 hover:text-slate-900'}`}
          >
            {translateText('Plans & Tiers Catalog')}
          </button>
          <button
            type="button"
            onClick={() => setTab('subscribers')}
            className={`px-4 py-2 rounded-xl cursor-pointer transition-all ${tab === 'subscribers' ? 'bg-brand text-white shadow-sm shadow-brand/25' : 'text-slate-600 hover:text-slate-900'}`}
          >
            {translateText('Tenant Subscribers')} ({tenants.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('tiers')}
            className={`px-4 py-2 rounded-xl cursor-pointer transition-all ${tab === 'tiers' ? 'bg-brand text-white shadow-sm shadow-brand/25' : 'text-slate-600 hover:text-slate-900'}`}
          >
            {translateText('Client Tiers')} ({tiers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('radar')}
            className={`px-4 py-2 rounded-xl cursor-pointer transition-all ${tab === 'radar' ? 'bg-brand text-white shadow-sm shadow-brand/25' : 'text-slate-600 hover:text-slate-900'}`}
          >
            {translateText('Renewal Radar')}
          </button>
          <button
            type="button"
            onClick={() => setTab('promos')}
            className={`px-4 py-2 rounded-xl cursor-pointer transition-all ${tab === 'promos' ? 'bg-brand text-white shadow-sm shadow-brand/25' : 'text-slate-600 hover:text-slate-900'}`}
          >
            {translateText('Promo Codes')}
          </button>
          <button
            type="button"
            onClick={() => setTab('providers')}
            className={`px-4 py-2 rounded-xl cursor-pointer transition-all ${tab === 'providers' ? 'bg-brand text-white shadow-sm shadow-brand/25' : 'text-slate-600 hover:text-slate-900'}`}
          >
            {translateText('Providers & Overrides')}
          </button>
        </div>

        {tab === 'plans' && (
          <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200 text-xs font-black">
            <button
              type="button"
              onClick={() => setBillingPeriod('monthly')}
              className={`px-3.5 py-1.5 rounded-xl cursor-pointer ${billingPeriod === 'monthly' ? 'bg-white text-brand shadow-xs' : 'text-slate-500'}`}
            >
              {translateText('Monthly')}
            </button>
            <button
              type="button"
              onClick={() => setBillingPeriod('annual')}
              className={`px-3.5 py-1.5 rounded-xl cursor-pointer ${billingPeriod === 'annual' ? 'bg-white text-brand shadow-xs' : 'text-slate-500'}`}
            >
              {translateText('Annual')}
            </button>
          </div>
        )}
      </div>

      {tab === 'radar' || tab === 'promos' || tab === 'providers' ? (
        <RenewalRadarAndPromoPanel mode={tab} onNotify={showToast} />
      ) : tab === 'plans' ? (
        loading ? (
          <div className="py-20 text-center bg-white rounded-3xl border border-slate-200/90 text-xs font-bold text-slate-400">
            {translateText('Loading subscription plans...')}
          </div>
        ) : plans.length === 0 ? (
          <div className="py-20 text-center bg-white rounded-3xl border border-slate-200/90 text-xs font-bold text-slate-400">
            {translateText('No subscription plans yet. Click "Create Plan" to add one.')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {plans.map((plan) => (
              <SubscriptionPlanCard
                key={plan.id}
                plan={plan}
                billingPeriod={billingPeriod}
                onEdit={(p) => {
                  setEditingPlan(p);
                  setEditorOpen(true);
                }}
                onToggleActive={handleToggleActive}
                onDelete={(p) => setDeleteTarget(p)}
              />
            ))}
          </div>
        )
      ) : tab === 'subscribers' ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-extrabold text-slate-900">{translateText('Client Organization Subscriptions')}</h3>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={tenantSearch}
                onChange={(e) => setTenantSearch(e.target.value)}
                placeholder={translateText('Search organization or tier...')}
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-[10px] uppercase font-black text-slate-500">
                  <th className="px-4 py-3">{translateText('Organization')}</th>
                  <th className="px-4 py-3">{translateText('Tier')}</th>
                  <th className="px-4 py-3">{translateText('Active Plan')}</th>
                  <th className="px-4 py-3">{translateText('Quotas (Out/Reg/User)')}</th>
                  <th className="px-4 py-3">{translateText('Status')}</th>
                  <th className="px-4 py-3 text-right">{translateText('Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTenants.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-extrabold text-slate-900">{t.name}</td>
                    <td className="px-4 py-3">
                      <code className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">{t.client_tier}</code>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-700">
                      {t.subscription?.plan_name || translateText('Default Tier')}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-600">
                      {t.max_outlets} / {t.max_registers} / {t.max_users}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold capitalize">
                        {t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setAssignTarget(t)}
                        className="px-3 py-1.5 rounded-xl bg-brand text-white font-bold inline-flex items-center gap-1 hover:bg-brand-hover shadow-sm shadow-brand/20 cursor-pointer transition-all"
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        <span>{translateText('Assign / Renew')}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">{translateText('Client Tiers')}</h3>
              <p className="text-[11px] text-slate-500 font-medium">
                {translateText('Configure platform pricing tiers, resource quotas, and manage client organization subscriptions.')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingTier(null);
                setTierEditorOpen(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold shadow-sm shadow-brand/25 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{translateText('Create Tier')}</span>
            </button>
          </div>
          {tiers.length === 0 ? (
            <div className="py-16 text-center text-xs font-bold text-slate-400">
              {translateText('No client tiers yet. Click "Create Tier" to add one.')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-200 text-[10px] uppercase font-black text-slate-500">
                    <th className="px-4 py-3">{translateText('Tier Name *')}</th>
                    <th className="px-4 py-3">{translateText('Tier Code')}</th>
                    <th className="px-4 py-3">{translateText('Quotas (Out/Reg/User)')}</th>
                    <th className="px-4 py-3">{translateText('Sort Order')}</th>
                    <th className="px-4 py-3">{translateText('Status')}</th>
                    <th className="px-4 py-3 text-right">{translateText('Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tiers.map((tier) => (
                    <tr key={tier.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-extrabold text-slate-900">{translateText(tier.name)}</div>
                        {tier.description && (
                          <div className="text-[11px] text-slate-500 font-medium">{tier.description}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <code className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">{tier.code}</code>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-600">
                        {tier.default_max_outlets} / {tier.default_max_registers} / {tier.default_max_users}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-600">{tier.sort_order ?? 0}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                            tier.is_active !== false
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {tier.is_active !== false ? translateText('Active') : translateText('Archived')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTier(tier);
                              setTierEditorOpen(true);
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                            title={translateText('Edit')}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleTierActive(tier)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                            title={tier.is_active !== false ? translateText('Archive') : translateText('Activate')}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTierTarget(tier)}
                            className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title={translateText('Delete')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <PlanEditorModal
        isOpen={editorOpen}
        editingPlan={editingPlan}
        tiers={tiers}
        currencies={currencies}
        availableModules={availableModules}
        onClose={() => {
          setEditorOpen(false);
          setEditingPlan(null);
        }}
        onSave={handleSavePlan}
        saving={saving}
      />

      <TierEditorModal
        isOpen={tierEditorOpen}
        editingTier={editingTier}
        onClose={() => {
          setTierEditorOpen(false);
          setEditingTier(null);
        }}
        onSave={handleSaveTier}
        saving={saving}
      />

      <AssignTenantPlanModal
        tenant={assignTarget}
        plans={plans}
        availableModules={availableModules}
        onClose={() => setAssignTarget(null)}
        onAssign={handleAssignTenantPlan}
        saving={saving}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        variant="danger"
        title={translateText('Delete Subscription Plan')}
        description={deleteTarget ? `Delete "${deleteTarget.name}" from available platform tiers?` : ''}
        confirmText={translateText('Delete')}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTierTarget)}
        onClose={() => setDeleteTierTarget(null)}
        onConfirm={handleConfirmDeleteTier}
        variant="danger"
        title={translateText('Delete Client Tier')}
        description={deleteTierTarget ? `Delete "${deleteTierTarget.name}" (${deleteTierTarget.code})?` : ''}
        confirmText={translateText('Delete')}
      />
    </div>
  );
}
