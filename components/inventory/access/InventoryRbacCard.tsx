/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { getUsersApi } from '@/lib/api';
import { useTranslation } from '@/components/common';

export function InventoryRbacCard() {
  const { translateText } = useTranslation();
  const [staffCounts, setStaffCounts] = useState({
    admin: 0,
    warehouse: 0,
    receiving: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStaff() {
      try {
        setLoading(true);
        const res = await getUsersApi();
        const users = Array.isArray(res) ? res : res?.data || [];
        let admins = 0;
        let warehouse = 0;
        let receiving = 0;

        users.forEach((u: any) => {
          const role = (u.role || '').toLowerCase();
          if (['admin', 'super_admin', 'owner', 'outlet_manager'].includes(role)) {
            admins++;
          } else if (['inventory_clerk', 'supervisor', 'manager'].includes(role)) {
            warehouse++;
          } else if (['cashier', 'staff'].includes(role)) {
            receiving++;
          }
        });

        setStaffCounts({
          admin: Math.max(admins, 1),
          warehouse: warehouse,
          receiving: receiving,
        });
      } catch (err) {
        console.error('Failed to load inventory RBAC users:', err);
      } finally {
        setLoading(false);
      }
    }
    loadStaff();
  }, []);

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-4">
      <div className="pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100">
            {translateText('Inventory Access & RBAC')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText("Domain-scoped RBAC permissions (module_name = 'inventory')")}
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-blue-50 dark:bg-blue-950/50 text-brand dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60">
          {translateText('Module Scoped')}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
          <h4 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
            {translateText('Inventory Director / Admin')}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {translateText('Approve POs, adjust FIFO valuation rules, and configure safety buffers.')}
          </p>
          <span className="inline-block px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 text-brand dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60 text-[10px] font-bold">
            {loading ? '...' : `${staffCounts.admin} ${translateText('Assigned')}`}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
          <h4 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
            {translateText('Warehouse Keeper')}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {translateText('Create stock transfers, manage storage bin locations, and perform cycle counts.')}
          </p>
          <span className="inline-block px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold">
            {loading ? '...' : `${staffCounts.warehouse} ${translateText('Assigned')}`}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
          <h4 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
            {translateText('Receiving Clerk')}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {translateText('Verify 3-way matching goods delivery notes and flag damaged item variances.')}
          </p>
          <span className="inline-block px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 text-[10px] font-bold">
            {loading ? '...' : `${staffCounts.receiving} ${translateText('Assigned')}`}
          </span>
        </div>
      </div>
    </div>
  );
}
