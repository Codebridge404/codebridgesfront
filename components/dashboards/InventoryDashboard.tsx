/**
 * Author: Antigravity Team
 * Date: 2026-12-21
 * Task: QA-CONSOLIDATE-DUPLICATES - Dedicated InventoryDashboard replacing duplicated POSDashboard
 */

'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  Boxes,
  AlertTriangle,
  Truck,
  ClipboardList,
  CalendarX2,
  RefreshCw,
  ArrowRight,
  Package,
  Warehouse,
  TrendingDown,
  Activity,
  FileBarChart2,
  Users,
  CheckCircle2,
} from 'lucide-react';
import {
  getInventoryBalancesApi,
  getInventoryMovementsApi,
  getExpiredProductsApi,
  getPurchaseOrdersApi,
  getTransfersApi,
  getOutletsApi,
} from '@/lib/api';
import { useTranslation } from '@/components/common';

interface InventoryBalanceItem {
  id?: string | number;
  product_id?: string | number;
  product_name?: string;
  product?: { name?: string; sku?: string; reorder_level?: number };
  sku?: string;
  quantity?: number;
  available?: number;
  reserved?: number;
  reorder_level?: number;
  min_stock?: number;
  status?: string;
}

interface MovementItem {
  id?: string | number;
  type?: string;
  quantity?: number;
  delta?: number;
  reference?: string;
  notes?: string;
  product_name?: string;
  product?: { name?: string; sku?: string };
  created_at?: string;
}

function extractList(res: any): any[] {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.data?.data)) return res.data.data;
  if (Array.isArray(res.items)) return res.items;
  return [];
}

export function InventoryDashboard() {
  const { translateText } = useTranslation();

  const [outlets, setOutlets] = useState<any[]>([]);
  const [selectedOutletId, setSelectedOutletId] = useState<string>('');
  const [balances, setBalances] = useState<InventoryBalanceItem[]>([]);
  const [movements, setMovements] = useState<MovementItem[]>([]);
  const [expiredItems, setExpiredItems] = useState<any[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
  const [transfers, setTransfers] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadOutlets = useCallback(async () => {
    try {
      const res = await getOutletsApi();
      const list = extractList(res);
      setOutlets(list);
      if (list.length > 0 && !selectedOutletId) {
        setSelectedOutletId(String(list[0].id ?? list[0].uuid ?? '1'));
      }
    } catch {
      setOutlets([]);
    }
  }, [selectedOutletId]);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const outletParam = selectedOutletId || 1;

    try {
      const [balRes, movRes, expRes, poRes, trRes] = await Promise.allSettled([
        getInventoryBalancesApi(outletParam),
        getInventoryMovementsApi(outletParam),
        getExpiredProductsApi(outletParam),
        getPurchaseOrdersApi(),
        getTransfersApi(),
      ]);

      let failedCount = 0;

      if (balRes.status === 'fulfilled') setBalances(extractList(balRes.value));
      else {
        setBalances([]);
        failedCount++;
      }

      if (movRes.status === 'fulfilled') setMovements(extractList(movRes.value));
      else {
        setMovements([]);
        failedCount++;
      }

      if (expRes.status === 'fulfilled') setExpiredItems(extractList(expRes.value));
      else {
        setExpiredItems([]);
        failedCount++;
      }

      if (poRes.status === 'fulfilled') setPurchaseOrders(extractList(poRes.value));
      else {
        setPurchaseOrders([]);
        failedCount++;
      }

      if (trRes.status === 'fulfilled') setTransfers(extractList(trRes.value));
      else {
        setTransfers([]);
        failedCount++;
      }

      if (failedCount === 5) {
        setErrorMsg('Unable to reach Inventory & Operations endpoints. Please check service connectivity.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to load inventory telemetry.');
    } finally {
      setLoading(false);
    }
  }, [selectedOutletId]);

  useEffect(() => {
    loadOutlets();
  }, [loadOutlets]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const metrics = useMemo(() => {
    const totalSkus = balances.length;
    const totalUnits = balances.reduce((sum, item) => {
      const qty = Number(item.available ?? item.quantity ?? 0);
      return sum + (Number.isFinite(qty) ? qty : 0);
    }, 0);

    const lowStockItems = balances.filter((item) => {
      const qty = Number(item.available ?? item.quantity ?? 0);
      const threshold = Number(item.reorder_level ?? item.min_stock ?? item.product?.reorder_level ?? 5);
      return qty <= threshold || item.status === 'low_stock' || item.status === 'out_of_stock';
    });

    const outOfStockCount = balances.filter((item) => Number(item.available ?? item.quantity ?? 0) <= 0).length;

    const openPos = purchaseOrders.filter((po) => {
      const st = String(po.status || '').toLowerCase();
      return !['received', 'completed', 'cancelled', 'closed'].includes(st);
    });

    const activeTransfers = transfers.filter((tr) => {
      const st = String(tr.status || '').toLowerCase();
      return !['received', 'completed', 'cancelled'].includes(st);
    });

    return {
      totalSkus,
      totalUnits,
      lowStockItems,
      outOfStockCount,
      openPosCount: openPos.length,
      activeTransfersCount: activeTransfers.length,
      expiredCount: expiredItems.length,
    };
  }, [balances, purchaseOrders, transfers, expiredItems]);

  const quickLinks = [
    { label: 'Products & SKUs', href: '/inventory/products', icon: Package },
    { label: 'Stock & Warehouses', href: '/inventory/stock-warehouses', icon: Warehouse },
    { label: 'Purchase Orders', href: '/inventory/purchase-orders', icon: ClipboardList },
    { label: 'Stock Transfers', href: '/inventory/transfers', icon: Truck },
    { label: 'Expiring Stock', href: '/inventory/expired', icon: CalendarX2 },
    { label: 'Suppliers', href: '/inventory/suppliers', icon: Users },
    { label: 'Inventory Reports', href: '/inventory/reports', icon: FileBarChart2 },
  ];

  return (
    <div className="space-y-6 w-full font-sans pb-10">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-white border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-black uppercase tracking-wider text-emerald-700">
            <Boxes className="w-3 h-3" />
            <span>{translateText('Inventory & Supply Chain')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {translateText('Inventory Command Dashboard')}
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            {translateText('Live warehouse stock balances, reorder alerts, incoming purchase orders, and inter-branch transfers.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {outlets.length > 0 && (
            <select
              value={selectedOutletId}
              onChange={(e) => setSelectedOutletId(e.target.value)}
              aria-label="Select Outlet"
              className="px-3 py-2 rounded-2xl border border-slate-300/80 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand/20"
            >
              {outlets.map((o) => (
                <option key={String(o.id ?? o.uuid)} value={String(o.id ?? o.uuid)}>
                  {o.name || o.code || `Outlet #${o.id}`}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={loadDashboardData}
            disabled={loading}
            className="p-2.5 rounded-2xl border border-slate-300/80 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
            title={translateText('Refresh Inventory Data')}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-brand' : ''}`} />
          </button>

          <Link
            href="/inventory/purchase-orders"
            className="px-4 py-2.5 rounded-2xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold transition-colors inline-flex items-center gap-1.5"
          >
            <ClipboardList className="w-4 h-4" />
            <span>{translateText('Purchase Orders')}</span>
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              {translateText('Tracked SKUs & Units')}
            </span>
            {loading ? (
              <div className="h-7 w-24 rounded-lg bg-slate-100 animate-pulse" />
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">{metrics.totalSkus.toLocaleString()}</span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  {metrics.totalUnits.toLocaleString()} units
                </span>
              </div>
            )}
            <p className="text-[11px] text-slate-400 font-medium">{translateText('Active balances in selected branch')}</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
            <Boxes className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              {translateText('Low / Out of Stock')}
            </span>
            {loading ? (
              <div className="h-7 w-24 rounded-lg bg-slate-100 animate-pulse" />
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">{metrics.lowStockItems.length}</span>
                <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  {metrics.outOfStockCount} empty
                </span>
              </div>
            )}
            <p className="text-[11px] text-slate-400 font-medium">{translateText('Below safety reorder threshold')}</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
            <TrendingDown className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              {translateText('Inbound POs & Transfers')}
            </span>
            {loading ? (
              <div className="h-7 w-24 rounded-lg bg-slate-100 animate-pulse" />
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">{metrics.openPosCount}</span>
                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                  {metrics.activeTransfersCount} transfers
                </span>
              </div>
            )}
            <p className="text-[11px] text-slate-400 font-medium">{translateText('Pending replenishment & dispatch')}</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center shrink-0">
            <Truck className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              {translateText('Expiry Watchlist')}
            </span>
            {loading ? (
              <div className="h-7 w-24 rounded-lg bg-slate-100 animate-pulse" />
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">{metrics.expiredCount}</span>
                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                  FEFO
                </span>
              </div>
            )}
            <p className="text-[11px] text-slate-400 font-medium">{translateText('Expired or soon-to-expire lots')}</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center shrink-0">
            <CalendarX2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low-Stock Watchlist */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <h2 className="text-sm font-black text-slate-900">{translateText('Low-Stock & Reorder Watchlist')}</h2>
            </div>
            <Link
              href="/inventory/stock-warehouses"
              className="text-xs font-bold text-brand hover:underline inline-flex items-center gap-1"
            >
              <span>{translateText('View All')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-11 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : metrics.lowStockItems.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="text-xs font-bold text-slate-700">{translateText('All stock levels are healthy')}</p>
              <p className="text-[11px] text-slate-400">{translateText('No SKUs are currently below their reorder threshold.')}</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {metrics.lowStockItems.slice(0, 6).map((item, idx) => {
                const name = item.product_name || item.product?.name || `SKU #${item.product_id ?? idx + 1}`;
                const sku = item.sku || item.product?.sku || '—';
                const qty = Number(item.available ?? item.quantity ?? 0);
                return (
                  <div key={String(item.id ?? item.product_id ?? idx)} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">{name}</p>
                      <p className="text-[11px] text-slate-400 font-mono truncate">{sku}</p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-black shrink-0 ${
                        qty <= 0
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {qty} left
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Stock Movements */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-black text-slate-900">{translateText('Recent Stock Movements')}</h2>
            </div>
            <Link
              href="/inventory/reports"
              className="text-xs font-bold text-brand hover:underline inline-flex items-center gap-1"
            >
              <span>{translateText('Audit Ledger')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-11 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : movements.length === 0 ? (
            <div className="py-10 text-center space-y-1">
              <p className="text-xs font-bold text-slate-700">{translateText('No recent stock movements')}</p>
              <p className="text-[11px] text-slate-400">{translateText('Receipts, adjustments, and transfers will appear here.')}</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {movements.slice(0, 6).map((m, idx) => {
                const name = m.product_name || m.product?.name || m.reference || 'Stock Movement';
                const qty = Number(m.delta ?? m.quantity ?? 0);
                const isPositive = qty >= 0;
                return (
                  <div key={String(m.id ?? idx)} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">{name}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {(m.type || 'adjustment').toUpperCase()} {m.reference ? `• ${m.reference}` : ''}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-black shrink-0 ${
                        isPositive
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {isPositive ? `+${qty}` : qty}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quick Module Shortcuts */}
      <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
        <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3">
          {translateText('Inventory Operations Shortcuts')}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
          {quickLinks.map((ql) => {
            const Icon = ql.icon;
            return (
              <Link
                key={ql.href}
                href={ql.href}
                className="p-3 rounded-2xl border border-slate-200/80 hover:border-brand/40 hover:bg-brand-subtle/30 transition-all flex flex-col items-center justify-center text-center gap-2 group"
              >
                <Icon className="w-4 h-4 text-slate-500 group-hover:text-brand transition-colors" />
                <span className="text-[11px] font-bold text-slate-700 group-hover:text-slate-900">
                  {translateText(ql.label)}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
