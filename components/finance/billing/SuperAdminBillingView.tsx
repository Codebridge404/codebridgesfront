/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Billing & Subscriptions view to match unique.md with Dark Mode & EN/KM
 */

'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  X,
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
import { STATUS_CONFIG } from '@/components/tenant/types';
import {
  AvailableModuleItem,
  ClientTierItem,
  SubscriptionPlan,
  SubscriptionPlansSummary,
} from './types';
import { SubscriptionPlanCard } from './SubscriptionPlanCard';
import { PlanEditorModal } from './PlanEditorModal';
import { TierEditorModal } from './TierEditorModal';
import { AssignTenantPlanModal } from './AssignTenantPlanModal';
import { RenewalRadarAndPromoPanel } from './RenewalRadarAndPromoPanel';
import { RefundRequestsPanel } from './RefundRequestsPanel';
import { SuperAdminAddonsPanel } from './SuperAdminAddonsPanel';

function AnimatedNumber({
  value,
  prefix = '',
  decimals = 0,
}: {
  value: number;
  prefix?: string;
  decimals?: number;
}) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    if (start === end) return;
    const duration = 420;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(start + (end - start) * eased);
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        prevRef.current = end;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  return (
    <>
      {prefix}
      {display.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
    </>
  );
}

export function SuperAdminBillingView() {
  const { translateText } = useTranslation();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [tiers, setTiers] = useState<ClientTierItem[]>([]);
  const [currencies, setCurrencies] = useState<string[]>(['USD', 'KHR', 'EUR', 'SGD']);
  const [availableModules, setAvailableModules] = useState<AvailableModuleItem[]>([]);
  const [summary, setSummary] = useState<SubscriptionPlansSummary | null>(null);
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<
    'plans' | 'addons' | 'subscribers' | 'tiers' | 'radar' | 'promos' | 'providers' | 'refunds'
  >('plans');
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

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  }, []);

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
      String(t.email || '').toLowerCase().includes(q) ||
      String(t.subscription?.plan_name || '').toLowerCase().includes(q)
    );
  });

  const activePlansCount =
    summary?.active_plans ?? plans.filter((p) => p.is_active !== false).length;
  const totalPlansCount = summary?.total_plans ?? plans.length;
  const totalSubscribers = summary?.total_subscribers ?? tenants.length;
  const estimatedMrr = summary?.estimated_mrr ?? 0;
  const estimatedArr = summary?.estimated_arr ?? 0;

  const kpiCards = [
    {
      key: 'plans',
      label: translateText('Active Plans'),
      value: activePlansCount,
      suffix: `/${totalPlansCount}`,
      sub: `${tiers.length} ${translateText('Tiers')}`,
      icon: Layers,
      gradient: 'from-blue-600 to-indigo-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.22),transparent_65%)]',
      pill: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
      decimals: 0,
      prefix: '',
    },
    {
      key: 'subscribers',
      label: translateText('Subscribed Organizations'),
      value: totalSubscribers,
      sub: translateText('Active Workspaces'),
      icon: Users,
      gradient: 'from-violet-500 to-purple-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.22),transparent_65%)]',
      pill: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
      decimals: 0,
      prefix: '',
    },
    {
      key: 'mrr',
      label: translateText('Estimated MRR'),
      value: estimatedMrr,
      sub: translateText('Monthly'),
      icon: DollarSign,
      gradient: 'from-emerald-500 to-teal-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_65%)]',
      pill: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
      decimals: 2,
      prefix: '$',
    },
    {
      key: 'arr',
      label: translateText('Estimated ARR'),
      value: estimatedArr,
      sub: translateText('Annual'),
      icon: TrendingUp,
      gradient: 'from-amber-500 to-orange-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.22),transparent_65%)]',
      pill: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
      decimals: 2,
      prefix: '$',
    },
  ];

  const tabs: Array<{ key: typeof tab; label: string; count?: number }> = [
    { key: 'plans', label: translateText('Plans & Tiers Catalog') },
    { key: 'addons', label: translateText('Add-on Pricing') },
    { key: 'subscribers', label: translateText('Tenant Subscribers'), count: tenants.length },
    { key: 'tiers', label: translateText('Client Tiers'), count: tiers.length },
    { key: 'radar', label: translateText('Renewal Radar') },
    { key: 'promos', label: translateText('Promo Codes') },
    { key: 'providers', label: translateText('Providers & Overrides') },
    { key: 'refunds', label: translateText('Refund Requests') },
  ];

  return (
    <div className="space-y-3 w-full font-sans pb-10">
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-2xl text-white text-xs font-bold shadow-2xl flex items-center gap-2 border ${
              toast.type === 'error'
                ? 'bg-rose-600 border-rose-500'
                : 'bg-slate-900 dark:bg-slate-800 border-slate-800 dark:border-slate-700'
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

      {/* Executive Header (no colored top strip) */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative overflow-hidden bg-white dark:bg-[#111827] px-5 py-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.07),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_60%)]" />
        <div className="relative flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/25">
            <CreditCard className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
                {translateText('Subscriptions')}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-extrabold uppercase">
                {translateText('Main Controller')}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-relaxed">
              {translateText(
                'Configure platform pricing tiers, resource quotas, and manage client organization subscriptions.'
              )}
            </p>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
            title={translateText('Refresh')}
          >
            <RefreshCw
              className={`w-4 h-4 text-blue-600 dark:text-blue-400 ${
                loading ? 'animate-spin' : ''
              }`}
            />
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
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs font-bold shadow-sm shadow-blue-600/25 inline-flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>
              {tab === 'tiers' ? translateText('Create Tier') : translateText('Create Plan')}
            </span>
          </button>
        </div>
      </motion.div>

      {/* 4 Sleek Compact Animated KPI Cards (~76px tall) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.key}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: idx * 0.04 }}
              whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
              className="group relative overflow-hidden px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] transition-shadow select-none"
            >
              <div className={`pointer-events-none absolute inset-0 ${card.glow}`} />
              <div className="relative flex items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                    {card.label}
                  </span>
                  <div className="mt-0.5 flex items-baseline gap-2 flex-wrap">
                    <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 tabular-nums tracking-tight leading-none">
                      {loading && plans.length === 0 ? (
                        '—'
                      ) : (
                        <>
                          <AnimatedNumber
                            value={card.value}
                            prefix={card.prefix}
                            decimals={card.decimals}
                          />
                          {card.suffix && (
                            <span className="text-sm font-bold text-slate-400 dark:text-slate-500">
                              {card.suffix}
                            </span>
                          )}
                        </>
                      )}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold truncate ${card.pill}`}
                    >
                      {card.sub}
                    </span>
                  </div>
                </div>
                <div
                  className={`w-8 h-8 rounded-xl bg-gradient-to-br ${card.gradient} text-white flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Tabs + Billing Cycle Switch */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white dark:bg-[#111827] px-3 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center gap-1 text-xs font-bold">
          {tabs.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`px-3 py-1.5 rounded-xl cursor-pointer transition-all inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-blue-600 text-white shadow-xs shadow-blue-600/25'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{item.label}</span>
                {item.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.2 rounded-md text-[10px] font-extrabold tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {tab === 'plans' && (
          <div className="inline-flex bg-slate-100 dark:bg-slate-800/90 p-1 rounded-xl border border-slate-200/70 dark:border-slate-700/70 text-xs font-bold">
            <button
              type="button"
              onClick={() => setBillingPeriod('monthly')}
              className={`px-3 py-1 rounded-lg cursor-pointer transition-all ${
                billingPeriod === 'monthly'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {translateText('Monthly')}
            </button>
            <button
              type="button"
              onClick={() => setBillingPeriod('annual')}
              className={`px-3 py-1 rounded-lg cursor-pointer transition-all ${
                billingPeriod === 'annual'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {translateText('Annual')}
            </button>
          </div>
        )}
      </div>

      {/* Tab Content */}
      {tab === 'radar' || tab === 'promos' || tab === 'providers' ? (
        <RenewalRadarAndPromoPanel mode={tab} onNotify={showToast} />
      ) : tab === 'plans' ? (
        loading ? (
          <div className="py-16 text-center bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
            <div className="inline-flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-blue-600 dark:border-blue-400 border-t-transparent rounded-full animate-spin" />
              <span>{translateText('Loading subscription plans...')}</span>
            </div>
          </div>
        ) : plans.length === 0 ? (
          <div className="py-16 text-center bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400">
            {translateText('No subscription plans yet. Click "Create Plan" to add one.')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5 pt-1">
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
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
              {translateText('Client Organization Subscriptions')}
            </h3>
            <div className="relative min-w-[230px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={tenantSearch}
                onChange={(e) => setTenantSearch(e.target.value)}
                placeholder={translateText('Search organization or tier...')}
                className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              {tenantSearch && (
                <button
                  type="button"
                  onClick={() => setTenantSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/90 dark:bg-slate-900/80 border-b border-slate-200/80 dark:border-slate-800 text-[10px] uppercase font-extrabold text-slate-500 dark:text-slate-400 tracking-wider">
                  <th className="px-4 py-3">{translateText('Organization')}</th>
                  <th className="px-4 py-3">{translateText('Tier')}</th>
                  <th className="px-4 py-3">{translateText('Active Plan')}</th>
                  <th className="px-4 py-3">{translateText('Price')}</th>
                  <th className="px-4 py-3">{translateText('Expires')}</th>
                  <th className="px-4 py-3">{translateText('Quotas (Out/Reg/User)')}</th>
                  <th className="px-4 py-3">{translateText('Status')}</th>
                  <th className="px-4 py-3 text-right">{translateText('Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredTenants.map((t) => {
                  const statusKey = (t.status || 'active') as keyof typeof STATUS_CONFIG;
                  const statusConf = STATUS_CONFIG[statusKey] || STATUS_CONFIG.active;
                  return (
                    <tr
                      key={t.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/45 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="font-extrabold text-slate-900 dark:text-slate-50">
                          {t.name}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                          {t.company_code} · {t.email || t.slug}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <code className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-[11px]">
                          {t.client_tier}
                        </code>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                        {t.subscription?.plan_name || translateText('Default Tier')}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-700 dark:text-slate-300">
                        {t.subscription
                          ? `$${Number(t.subscription.price ?? 0).toLocaleString()}/${t.subscription.billing_cycle}`
                          : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {t.subscription?.expires_at
                          ? new Date(t.subscription.expires_at).toLocaleDateString()
                          : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-600 dark:text-slate-300">
                        {t.max_outlets} / {t.max_registers} / {t.max_users}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${statusConf.color}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusConf.dotColor}`} />
                          {translateText(statusConf.label)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setAssignTarget(t)}
                          className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold inline-flex items-center gap-1 shadow-xs shadow-blue-600/20 cursor-pointer transition-all"
                        >
                          <SlidersHorizontal className="w-3 h-3" />
                          <span>{translateText('Assign / Renew')}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'addons' ? (
        <SuperAdminAddonsPanel onToast={showToast} />
      ) : tab === 'refunds' ? (
        <RefundRequestsPanel onToast={showToast} />
      ) : (
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                {translateText('Client Tiers')}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {translateText(
                  'Configure platform pricing tiers, resource quotas, and manage client organization subscriptions.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingTier(null);
                setTierEditorOpen(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs shadow-blue-600/25 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{translateText('Create Tier')}</span>
            </button>
          </div>
          {tiers.length === 0 ? (
            <div className="py-16 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
              {translateText('No client tiers yet. Click "Create Tier" to add one.')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 dark:bg-slate-900/80 border-b border-slate-200/80 dark:border-slate-800 text-[10px] uppercase font-extrabold text-slate-500 dark:text-slate-400 tracking-wider">
                    <th className="px-4 py-3">{translateText('Tier Name *')}</th>
                    <th className="px-4 py-3">{translateText('Tier Code')}</th>
                    <th className="px-4 py-3">{translateText('Quotas (Out/Reg/User)')}</th>
                    <th className="px-4 py-3">{translateText('Sort Order')}</th>
                    <th className="px-4 py-3">{translateText('Status')}</th>
                    <th className="px-4 py-3 text-right">{translateText('Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {tiers.map((tier) => (
                    <tr
                      key={tier.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/45 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="font-extrabold text-slate-900 dark:text-slate-50">
                          {translateText(tier.name)}
                        </div>
                        {tier.description && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                            {tier.description}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <code className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-[11px]">
                          {tier.code}
                        </code>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-600 dark:text-slate-300">
                        {tier.default_max_outlets} / {tier.default_max_registers} /{' '}
                        {tier.default_max_users}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-600 dark:text-slate-300">
                        {tier.sort_order ?? 0}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                            tier.is_active !== false
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {tier.is_active !== false
                            ? translateText('Active')
                            : translateText('Archived')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTier(tier);
                              setTierEditorOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/15 transition-colors cursor-pointer"
                            title={translateText('Edit')}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleTierActive(tier)}
                            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            title={
                              tier.is_active !== false
                                ? translateText('Archive')
                                : translateText('Activate')
                            }
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTierTarget(tier)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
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
        description={
          deleteTarget ? `Delete "${deleteTarget.name}" from available platform tiers?` : ''
        }
        confirmText={translateText('Delete')}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTierTarget)}
        onClose={() => setDeleteTierTarget(null)}
        onConfirm={handleConfirmDeleteTier}
        variant="danger"
        title={translateText('Delete Client Tier')}
        description={
          deleteTierTarget ? `Delete "${deleteTierTarget.name}" (${deleteTierTarget.code})?` : ''
        }
        confirmText={translateText('Delete')}
      />
    </div>
  );
}
