/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState } from 'react';
import { Settings, Save, CheckCircle2 } from 'lucide-react';
import { useTranslation, useToast } from '@/components/common';

export function InventorySettingsCard() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [invSettings, setInvSettings] = useState({
    valuationMethod: 'FIFO',
    autoReorderThreshold: '15',
    lowStockAlertEmail: 'inventory-alerts@codebridges.io',
    requireApprovalAbove: '2500',
    cycleCountFrequency: 'weekly',
  });

  const handleSave = () => {
    setSettingsSaved(true);
    toast.success(translateText('Inventory settings saved.'));
    setTimeout(() => setSettingsSaved(false), 2500);
  };

  return (
    <div className="relative overflow-hidden bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-blue-500/10 dark:bg-blue-500/5 blur-3xl"
      />
      <div className="relative flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Settings className="w-4 h-4 text-brand" />
            <span>{translateText('Setting')}</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText('Configure replenishment triggers, valuation models, and automated reorder alerts')}
          </p>
        </div>
        {settingsSaved && (
          <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 font-bold text-xs flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{translateText('Saved!')}</span>
          </span>
        )}
      </div>

      <div className="relative grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            {translateText('Inventory Valuation Model')}
          </label>
          <select
            value={invSettings.valuationMethod}
            onChange={(e) => setInvSettings({ ...invSettings, valuationMethod: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand bg-slate-50 dark:bg-slate-800"
          >
            <option value="FIFO">{translateText('First-In First-Out (FIFO) - Recommended')}</option>
            <option value="AVCO">{translateText('Weighted Average Cost (AVCO)')}</option>
            <option value="LIFO">{translateText('Last-In First-Out (LIFO)')}</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            {translateText('Auto-Reorder Buffer (%)')}
          </label>
          <input
            type="number"
            value={invSettings.autoReorderThreshold}
            onChange={(e) => setInvSettings({ ...invSettings, autoReorderThreshold: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand bg-slate-50 dark:bg-slate-800"
          />
        </div>
      </div>

      <div className="relative pt-2 flex justify-end">
        <button
          type="button"
          onClick={handleSave}
          className="px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-black text-xs shadow-md shadow-brand/20 transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{translateText('Save Settings')}</span>
        </button>
      </div>
    </div>
  );
}
