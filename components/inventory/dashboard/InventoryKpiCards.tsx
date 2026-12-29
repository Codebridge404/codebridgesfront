/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Boxes, AlertTriangle, Truck, ShoppingCart } from 'lucide-react';
import { getProductsApi, getTransfersApi, getPurchaseOrdersApi } from '@/lib/api';
import { useTranslation } from '@/components/common';

export function InventoryKpiCards() {
  const { translateText } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [kpiData, setKpiData] = useState({
    stockValuation: 0,
    lowStockCount: 0,
    inTransitCount: 0,
    openPoAmount: 0,
    openPoCount: 0,
  });

  useEffect(() => {
    async function loadKpiMetrics() {
      try {
        setLoading(true);

        // 1. Fetch live products & inventory balances
        let valuation = 0;
        let lowStock = 0;
        try {
          const prodRes = await getProductsApi();
          const prodList = Array.isArray(prodRes) ? prodRes : prodRes?.data || [];
          prodList.forEach((p: any) => {
            const stock = parseFloat(p.stock_on_hand || '0');
            const cost = parseFloat(p.cost_price || '0');
            const minBuffer = Number(p.min_reorder_point ?? 0);
            valuation += stock * cost;
            if (minBuffer > 0 && stock <= minBuffer) {
              lowStock += 1;
            }
          });
        } catch {}

        // 2. Fetch live transfers
        let inTransit = 0;
        try {
          const transRes = await getTransfersApi();
          const transList = Array.isArray(transRes) ? transRes : transRes?.data || [];
          inTransit = transList.filter((t: any) => t.status === 'in_transit' || t.status === 'pending').length;
        } catch {}

        // 3. Fetch live purchase orders
        let poAmount = 0;
        let poCount = 0;
        try {
          const poRes = await getPurchaseOrdersApi();
          const poList = Array.isArray(poRes) ? poRes : poRes?.data || [];
          const openPOs = poList.filter((po: any) => po.status === 'pending' || po.status === 'ordered');
          poCount = openPOs.length;
          poAmount = openPOs.reduce((acc: number, po: any) => acc + parseFloat(po.grand_total || po.total_amount || '0'), 0);
        } catch {}

        setKpiData({
          stockValuation: valuation,
          lowStockCount: lowStock,
          inTransitCount: inTransit,
          openPoAmount: poAmount,
          openPoCount: poCount,
        });
      } catch (err) {
        console.error('Failed to load inventory KPI cards:', err);
      } finally {
        setLoading(false);
      }
    }

    loadKpiMetrics();
  }, []);

  const cards = [
    {
      title: translateText('Total Stock Valuation'),
      value: `$${kpiData.stockValuation.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtitle: translateText('Live FIFO Cost Basis'),
      isPositive: true,
      icon: Boxes,
      gradient: 'from-amber-500 to-orange-600',
      glow: 'bg-amber-500/15',
    },
    {
      title: translateText('Low Stock SKU Alerts'),
      value: `${kpiData.lowStockCount} ${translateText('Items')}`,
      subtitle:
        kpiData.lowStockCount > 0 ? translateText('Requires replenishment') : translateText('All stocks healthy'),
      isPositive: kpiData.lowStockCount === 0,
      icon: AlertTriangle,
      gradient: 'from-rose-500 to-pink-600',
      glow: 'bg-rose-500/15',
    },
    {
      title: translateText('In-Transit Transfers'),
      value: `${kpiData.inTransitCount} ${translateText('Shipments')}`,
      subtitle:
        kpiData.inTransitCount > 0 ? translateText('Active in transit') : translateText('No pending transfers'),
      isPositive: true,
      icon: Truck,
      gradient: 'from-blue-500 to-indigo-600',
      glow: 'bg-blue-500/15',
    },
    {
      title: translateText('Open Purchase Orders'),
      value: `$${kpiData.openPoAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtitle: `${kpiData.openPoCount} ${translateText('Pending POs')}`,
      isPositive: true,
      icon: ShoppingCart,
      gradient: 'from-purple-500 to-violet-600',
      glow: 'bg-purple-500/15',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
      {cards.map((c, idx) => {
        const IconComp = c.icon;
        return (
          <motion.div
            key={idx}
            whileHover={{ y: -3 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex items-center justify-between gap-2.5"
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full ${c.glow} blur-xl`}
            />
            <div className="relative min-w-0 space-y-0.5">
              <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                {c.title}
              </span>
              {loading ? (
                <div className="h-6 w-20 bg-slate-100 dark:bg-slate-800 rounded-lg animate-pulse" />
              ) : (
                <p className="text-lg font-black tabular-nums text-slate-900 dark:text-slate-100 truncate">
                  {c.value}
                </p>
              )}
              <p
                className={`text-[10px] font-semibold truncate ${
                  c.isPositive
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {c.subtitle}
              </p>
            </div>
            <div
              className={`relative w-8 h-8 rounded-xl bg-gradient-to-br ${c.gradient} text-white flex items-center justify-center shrink-0 shadow-sm`}
            >
              <IconComp className="w-4 h-4" />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
