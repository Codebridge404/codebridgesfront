/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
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
        setErrorMsg(
          translateText(
            'Unable to reach Inventory & Operations endpoints. Please check service connectivity.'
          )
        );
      }
    } catch (err: any) {
      setErrorMsg(err?.message || translateText('Failed to load inventory telemetry.'));
    } finally {
      setLoading(false);
    }
  }, [selectedOutletId, translateText]);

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
    <div className="space-y-5 w-full font-sans pb-10">
      {/* Executive Header Banner */}
      <div className="relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 w-64 h-64 rounded-full bg-amber-500/10 dark:bg-amber-500/5 blur-3xl"
        />
        <div className="relative space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/60 text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
            <Boxes className="w-3 h-3" />
            <span>{translateText('Inventory & Supply Chain')}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
            {translateText('Inventory Command Dashboard')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText(
              'Live warehouse stock balances, reorder alerts, incoming purchase orders, and inter-branch transfers.'
            )}
          </p>
        </div>

        <div className="relative flex flex-wrap items-center gap-2.5 shrink-0">
          {outlets.length > 0 && (
            <select
              value={selectedOutletId}
              onChange={(e) => setSelectedOutletId(e.target.value)}
              aria-label={translateText('Select Outlet')}
              className="px-3 py-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand/20"
            >
              {outlets.map((o) => (
                <option key={String(o.id ?? o.uuid)} value={String(o.id ?? o.uuid)}>
                  {o.name || o.code || `${translateText('Outlet')} #${o.id}`}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={loadDashboardData}
            disabled={loading}
            className="p-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            title={translateText('Refresh Inventory Data')}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-brand' : ''}`} />
          </button>

          <Link
            href="/inventory/purchase-orders"
            className="px-4 py-2.5 rounded-2xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold transition-colors inline-flex items-center gap-1.5 shadow-sm shadow-brand/20"
          >
            <ClipboardList className="w-4 h-4" />
            <span>{translateText('Purchase Orders')}</span>
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Standard Dashboard KPI Cards (docs/unique.md §5) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between gap-2.5"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full bg-emerald-500/15 blur-xl"
          />
          <div className="relative min-w-0 space-y-0.5">
            <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
              {translateText('Tracked SKUs & Units')}
            </span>
            {loading ? (
              <div className="h-6 w-20 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ) : (
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-black tabular-nums text-slate-900 dark:text-slate-100">
                  {metrics.totalSkus.toLocaleString()}
                </span>
                <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                  {metrics.totalUnits.toLocaleString()} {translateText('units')}
                </span>
              </div>
            )}
            <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 truncate">
              {translateText('Active balances in selected branch')}
            </p>
          </div>
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Boxes className="w-4 h-4" />
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -3 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between gap-2.5"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full bg-amber-500/15 blur-xl"
          />
          <div className="relative min-w-0 space-y-0.5">
            <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
              {translateText('Low / Out of Stock')}
            </span>
            {loading ? (
              <div className="h-6 w-20 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ) : (
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-black tabular-nums text-slate-900 dark:text-slate-100">
                  {metrics.lowStockItems.length}
                </span>
                <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                  {metrics.outOfStockCount} {translateText('empty')}
                </span>
              </div>
            )}
            <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 truncate">
              {translateText('Below safety reorder threshold')}
            </p>
          </div>
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <TrendingDown className="w-4 h-4" />
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -3 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between gap-2.5"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full bg-blue-500/15 blur-xl"
          />
          <div className="relative min-w-0 space-y-0.5">
            <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
              {translateText('Inbound POs & Transfers')}
            </span>
            {loading ? (
              <div className="h-6 w-20 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ) : (
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-black tabular-nums text-slate-900 dark:text-slate-100">
                  {metrics.openPosCount}
                </span>
                <span className="text-[10px] font-semibold text-blue-700 dark:text-blue-300">
                  {metrics.activeTransfersCount} {translateText('transfers')}
                </span>
              </div>
            )}
            <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 truncate">
              {translateText('Pending replenishment & dispatch')}
            </p>
          </div>
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Truck className="w-4 h-4" />
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -3 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between gap-2.5"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full bg-rose-500/15 blur-xl"
          />
          <div className="relative min-w-0 space-y-0.5">
            <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
              {translateText('Expiry Watchlist')}
            </span>
            {loading ? (
              <div className="h-6 w-20 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ) : (
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-black tabular-nums text-slate-900 dark:text-slate-100">
                  {metrics.expiredCount}
                </span>
                <span className="text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                  {translateText('FEFO')}
                </span>
              </div>
            )}
            <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 truncate">
              {translateText('Expired or soon-to-expire lots')}
            </p>
          </div>
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <CalendarX2 className="w-4 h-4" />
          </div>
        </motion.div>
      </div>

      {/* Main Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Low-Stock Watchlist */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h2 className="text-sm font-black text-slate-900 dark:text-slate-100">
                {translateText('Low-Stock & Reorder Watchlist')}
              </h2>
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
                <div key={n} className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : metrics.lowStockItems.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {translateText('All stock levels are healthy')}
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                {translateText('No SKUs are currently below their reorder threshold.')}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {metrics.lowStockItems.slice(0, 6).map((item, idx) => {
                const name = item.product_name || item.product?.name || `SKU #${item.product_id ?? idx + 1}`;
                const sku = item.sku || item.product?.sku || '—';
                const qty = Number(item.available ?? item.quantity ?? 0);
                return (
                  <div
                    key={String(item.id ?? item.product_id ?? idx)}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{name}</p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono truncate">{sku}</p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-black shrink-0 ${
                        qty <= 0
                          ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60'
                          : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60'
                      }`}
                    >
                      {qty} {translateText('left')}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Stock Movements */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-sm font-black text-slate-900 dark:text-slate-100">
                {translateText('Recent Stock Movements')}
              </h2>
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
                <div key={n} className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : movements.length === 0 ? (
            <div className="py-10 text-center space-y-1">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {translateText('No recent stock movements')}
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                {translateText('Receipts, adjustments, and transfers will appear here.')}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {movements.slice(0, 6).map((m, idx) => {
                const name = m.product_name || m.product?.name || m.reference || translateText('Stock Movement');
                const qty = Number(m.delta ?? m.quantity ?? 0);
                const isPositive = qty >= 0;
                return (
                  <div key={String(m.id ?? idx)} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{name}</p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                        {(m.type || 'adjustment').toUpperCase()} {m.reference ? `• ${m.reference}` : ''}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-black shrink-0 ${
                        isPositive
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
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
      <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none">
        <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3">
          {translateText('Inventory Operations Shortcuts')}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
          {quickLinks.map((ql) => {
            const Icon = ql.icon;
            return (
              <Link
                key={ql.href}
                href={ql.href}
                className="p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-blue-50/60 dark:hover:bg-slate-800 transition-all flex flex-col items-center justify-center text-center gap-2 group"
              >
                <Icon className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-brand transition-colors" />
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-slate-100">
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
