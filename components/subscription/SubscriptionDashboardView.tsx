/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 1 - Executive Spend Dashboard & Inventory View
 */

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CreditCard,
  DollarSign,
  Layers,
  Plus,
  Search,
  Users,
  Edit,
  Trash2,
  RefreshCw,
  Download,
  Calendar,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import {
  SaasSubscriptionItem,
  SubscriptionBudgetItem,
  SubscriptionDashboardSummary,
  SubscriptionInsightsData,
  createSubscriptionApi,
  deleteSubscriptionApi,
  getExchangeRatesApi,
  getSubscriptionBudgetsApi,
  getSubscriptionCsvExportUrl,
  getSubscriptionIcsFeedUrl,
  getSubscriptionInsightsApi,
  getSubscriptionsApi,
  updateSubscriptionApi,
} from '@/lib/api/subscriptions';
import { ConfirmDialog, useTranslation } from '@/components/common';
import { SubscriptionCharts } from './SubscriptionCharts';
import { SubscriptionModal } from './SubscriptionModal';
import { RenewalsCalendarView } from './RenewalsCalendarView';
import { OptimizationInsightsHub } from './OptimizationInsightsHub';
import { BudgetTrackerPanel } from './BudgetTrackerPanel';
import { SubscriptionGovernanceModal } from './SubscriptionGovernanceModal';
import { CsvImportAndSyncModal } from './CsvImportAndSyncModal';
import { WebhooksAndQuotaBanner } from './WebhooksAndQuotaBanner';

export function SubscriptionDashboardView() {
  const { translateText } = useTranslation();
  const [subscriptions, setSubscriptions] = useState<SaasSubscriptionItem[]>([]);
  const [summary, setSummary] = useState<SubscriptionDashboardSummary | null>(null);
  const [insights, setInsights] = useState<SubscriptionInsightsData | null>(null);
  const [budgets, setBudgets] = useState<SubscriptionBudgetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState('next_renewal_date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const [modalOpen, setModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [displayCurrency, setDisplayCurrency] = useState('USD');
  const [fxRates, setFxRates] = useState<Record<string, number>>({ USD: 1, KHR: 4100, EUR: 0.92, SGD: 1.34 });
  const [editingItem, setEditingItem] = useState<SaasSubscriptionItem | null>(null);
  const [governanceItem, setGovernanceItem] = useState<SaasSubscriptionItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SaasSubscriptionItem | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [res, insightsRes, budgetsRes, fxRes] = await Promise.all([
        getSubscriptionsApi({
          q: search,
          status: statusFilter,
          category: categoryFilter,
          sort_by: sortBy,
          sort_dir: sortDir,
        }),
        getSubscriptionInsightsApi().catch(() => null),
        getSubscriptionBudgetsApi().catch(() => null),
        getExchangeRatesApi().catch(() => null),
      ]);
      if (res?.success) {
        setSubscriptions(Array.isArray(res.data) ? res.data : []);
        setSummary(res.summary ?? null);
      } else {
        setError(res?.message || 'Unable to load subscriptions.');
      }
      if (insightsRes?.success && insightsRes.data) {
        setInsights(insightsRes.data);
      }
      if (budgetsRes?.success && Array.isArray(budgetsRes.data)) {
        setBudgets(budgetsRes.data);
      }
      if (fxRes?.success && Array.isArray(fxRes.data)) {
        const map: Record<string, number> = { USD: 1 };
        fxRes.data.forEach((r: any) => {
          map[r.target_currency] = Number(r.rate) || 1;
        });
        setFxRates(map);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to load subscriptions.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, categoryFilter, sortBy, sortDir]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleSave = async (payload: Record<string, any>, editing: SaasSubscriptionItem | null) => {
    try {
      setSaving(true);
      if (editing) {
        await updateSubscriptionApi(editing.uuid || editing.id, payload);
      } else {
        await createSubscriptionApi(payload);
      }
      setModalOpen(false);
      setEditingItem(null);
      await loadData();
    } catch (err: any) {
      setError(err?.message || 'Failed to save subscription.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteSubscriptionApi(deleteTarget.uuid || deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete subscription.');
    }
  };

  const kpis = summary?.kpis ?? {
    monthly_burn: 0,
    annualized_spend: 0,
    active_count: 0,
    trial_count: 0,
    total_seats_purchased: 0,
    total_seats_assigned: 0,
    average_seat_cost: 0,
  };

  const categories = Array.from(new Set(subscriptions.map((s) => s.category).filter(Boolean))).sort();

  return (
    <div className="space-y-5 font-sans pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {translateText('Subscription Spend & Renewals')}
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            {translateText('Monitor recurring SaaS tools, seat utilization, and upcoming renewal dates')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={displayCurrency}
            onChange={(e) => setDisplayCurrency(e.target.value)}
            className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold cursor-pointer"
          >
            {Object.keys(fxRates).map((cur) => (
              <option key={cur} value={cur}>{cur}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{translateText('Import / KHQR')}</span>
          </button>
          <a
            href={getSubscriptionCsvExportUrl()}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </a>
          <a
            href={getSubscriptionIcsFeedUrl()}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>.ICS</span>
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>{translateText('Print PDF')}</span>
          </button>
          <button
            type="button"
            onClick={loadData}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{translateText('Refresh')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setModalOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold shadow-md shadow-brand/25 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{translateText('Add Subscription')}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
          {error}
        </div>
      )}

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{translateText('Monthly Burn Rate')}</span>
            <DollarSign className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">
            ${kpis.monthly_burn.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">{translateText('Normalized monthly recurring')}</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{translateText('Annualized Spend')}</span>
            <CreditCard className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">
            ${kpis.annualized_spend.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">{translateText('Projected 12-month run rate')}</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{translateText('Active Tools')}</span>
            <Layers className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{kpis.active_count}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            {kpis.trial_count} {translateText('in trial')}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{translateText('Avg Seat Cost')}</span>
            <Users className="w-4 h-4 text-brand" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">${kpis.average_seat_cost.toFixed(2)}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            {kpis.total_seats_assigned} / {kpis.total_seats_purchased} {translateText('seats assigned')}
          </div>
        </div>
      </div>

      {/* Category Donut & 12-Month Trajectory */}
      <SubscriptionCharts summary={summary} loading={loading} />

      {/* Phase 2: Optimization Insights & Budget Ceiling Gauges */}
      <OptimizationInsightsHub
        insights={insights}
        loading={loading}
        onInspectSubscription={(uuid) => {
          const found = subscriptions.find((s) => s.uuid === uuid);
          if (found) setGovernanceItem(found);
        }}
      />

      <BudgetTrackerPanel budgets={budgets} onRefresh={loadData} />

      <WebhooksAndQuotaBanner />

      {/* Renewals Calendar & 30/60/90-Day Queue */}
      <RenewalsCalendarView
        subscriptions={subscriptions}
        onSelectSubscription={(sub) => {
          setEditingItem(sub);
          setModalOpen(true);
        }}
      />

      {/* Inventory Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-extrabold text-slate-900">{translateText('Subscription Inventory')}</h3>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={translateText('Search tools or domains...')}
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
            >
              <option value="">{translateText('All Statuses')}</option>
              <option value="active">{translateText('Active')}</option>
              <option value="trial">{translateText('Trial')}</option>
              <option value="paused">{translateText('Paused')}</option>
              <option value="cancelled">{translateText('Cancelled')}</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
            >
              <option value="">{translateText('All Categories')}</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={`${sortBy}:${sortDir}`}
              onChange={(e) => {
                const [col, dir] = e.target.value.split(':');
                setSortBy(col);
                setSortDir((dir as 'asc' | 'desc') || 'asc');
              }}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
            >
              <option value="next_renewal_date:asc">{translateText('Renewal Date (Soonest)')}</option>
              <option value="amount:desc">{translateText('Cost (High → Low)')}</option>
              <option value="amount:asc">{translateText('Cost (Low → High)')}</option>
              <option value="name:asc">{translateText('Name (A → Z)')}</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200/70 text-[10px] uppercase font-black text-slate-500">
                <th className="px-4 py-3">{translateText('Tool')}</th>
                <th className="px-4 py-3">{translateText('Category')}</th>
                <th className="px-4 py-3">{translateText('Cost / Interval')}</th>
                <th className="px-4 py-3">{translateText('Seats')}</th>
                <th className="px-4 py-3">{translateText('Next Renewal')}</th>
                <th className="px-4 py-3">{translateText('Status')}</th>
                <th className="px-4 py-3 text-right">{translateText('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400 font-bold">
                    {translateText('Loading subscriptions...')}
                  </td>
                </tr>
              ) : subscriptions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-400 font-semibold">
                    {translateText('No subscriptions tracked yet. Click "Add Subscription" to get started.')}
                  </td>
                </tr>
              ) : (
                subscriptions.map((sub) => (
                  <tr key={sub.uuid} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {sub.logo_url ? (
                          <img src={sub.logo_url} alt="" className="w-7 h-7 rounded-lg object-contain border border-slate-200 bg-white p-0.5" />
                        ) : (
                          <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 font-black flex items-center justify-center">
                            {sub.name.slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-slate-900">{sub.name}</div>
                          <div className="text-[11px] text-slate-400">{sub.vendor_domain || '-'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-700">{sub.category}</td>
                    <td className="px-4 py-3">
                      <div className="font-extrabold text-slate-900">
                        {sub.currency} {sub.amount.toFixed(2)}
                      </div>
                      <div className="text-[10px] text-slate-400 capitalize">{sub.billing_interval}</div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-700">
                      {sub.seats_assigned} / {sub.seats_purchased}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-800">{sub.next_renewal_date}</div>
                      {sub.days_until_renewal !== null && (
                        <div className="text-[10px] text-slate-400">
                          {sub.days_until_renewal >= 0 ? `in ${sub.days_until_renewal}d` : `${Math.abs(sub.days_until_renewal)}d ago`}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold capitalize bg-slate-100 text-slate-700">
                        {sub.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setGovernanceItem(sub)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                          title={translateText('Splits, Contracts & Price History')}
                        >
                          <SlidersHorizontal className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingItem(sub);
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-brand hover:bg-brand-subtle cursor-pointer"
                          title={translateText('Edit')}
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(sub)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title={translateText('Delete')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <SubscriptionModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSave}
        editingItem={editingItem}
        saving={saving}
      />

      <SubscriptionGovernanceModal
        subscription={governanceItem}
        onClose={() => setGovernanceItem(null)}
      />

      <CsvImportAndSyncModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        subscriptions={subscriptions}
        onSuccess={loadData}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        variant="danger"
        title={translateText('Delete Subscription')}
        description={
          deleteTarget
            ? `Remove "${deleteTarget.name}" from your subscription inventory?`
            : ''
        }
        confirmText={translateText('Delete')}
      />
    </div>
  );
}
