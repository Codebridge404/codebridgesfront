/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Revenue Reports page to match unique.md with Dark Mode & EN/KM
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  TrendingUp,
  Download,
  RefreshCw,
  Receipt,
  Clock,
} from 'lucide-react';
import { getSalesReportApi, getShiftReportApi, getTaxReportApi, getApiUrl } from '@/lib/api';
import { useTranslation } from '@/components/common';
import { SalesReportTab } from './SalesReportTab';
import { ShiftReportTab } from './ShiftReportTab';
import { TaxReportTab } from './TaxReportTab';

export function SuperAdminReportsView() {
  const { translateText } = useTranslation();
  const [activeTab, setActiveTab] = useState<'sales' | 'shifts' | 'tax'>('sales');
  const [loading, setLoading] = useState(true);

  const [salesData, setSalesData] = useState<any>(null);
  const [shiftData, setShiftData] = useState<any>(null);
  const [taxData, setTaxData] = useState<any>(null);

  const loadActiveReport = useCallback(async () => {
    try {
      setLoading(true);
      if (activeTab === 'sales') {
        const res = await getSalesReportApi();
        setSalesData(res.data);
      } else if (activeTab === 'shifts') {
        const res = await getShiftReportApi();
        setShiftData(res.data);
      } else if (activeTab === 'tax') {
        const res = await getTaxReportApi();
        setTaxData(res.data);
      }
    } catch (err) {
      console.error('Failed to load report:', err);
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    loadActiveReport();
  }, [loadActiveReport]);

  const handleExportCsv = () => {
    const baseUrl = getApiUrl().replace(/\/+$/, '');
    const exportUrl = `${baseUrl}/reports/export?type=${activeTab}`;

    const a = document.createElement('a');
    a.href = exportUrl;
    a.download = `report_${activeTab}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const tabs = [
    { key: 'sales' as const, label: translateText('Sales & Profit Margin'), icon: TrendingUp },
    { key: 'shifts' as const, label: translateText('Cashier Shift Summaries'), icon: Clock },
    { key: 'tax' as const, label: translateText('Tax & VAT Settlement'), icon: Receipt },
  ];

  return (
    <div className="space-y-3 w-full font-sans pb-8">
      {/* Compact Executive Header (no colored top strip) */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative overflow-hidden bg-white dark:bg-[#111827] px-5 py-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.07),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_60%)]" />
        <div className="relative flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/25">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
              {translateText('Revenue Reports')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-relaxed">
              {translateText(
                'Enterprise revenue analysis, profit margins, cashier shift balances & tax settlement reports'
              )}
            </p>
          </div>
        </div>

        <div className="relative flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={loadActiveReport}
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
            onClick={handleExportCsv}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-blue-600/25 transition-all flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>
              {translateText('Export')} {activeTab.toUpperCase()} {translateText('Report (CSV)')}
            </span>
          </button>
        </div>
      </motion.div>

      {/* Report Type Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-white dark:bg-[#111827] p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveTab(item.key)}
              className={`flex-1 min-w-[180px] py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                active
                  ? 'bg-blue-600 text-white shadow-xs shadow-blue-600/25'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Tab Content */}
      {loading ? (
        <div className="py-20 text-center text-slate-500 dark:text-slate-400 space-y-2.5 bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <div className="w-5 h-5 border-2 border-blue-600 dark:border-blue-400 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold">
            {translateText('Generating analytics & financial metrics...')}
          </p>
        </div>
      ) : (
        <>
          {activeTab === 'sales' && <SalesReportTab salesData={salesData} />}
          {activeTab === 'shifts' && <ShiftReportTab shiftData={shiftData} />}
          {activeTab === 'tax' && <TaxReportTab taxData={taxData} />}
        </>
      )}
    </div>
  );
}
