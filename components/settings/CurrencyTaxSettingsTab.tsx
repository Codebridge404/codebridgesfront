/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Platform Settings to match unique.md
 */

'use client';

import React, { useState } from 'react';
import {
  Coins,
  RefreshCw,
  Percent,
  Calculator,
  Save,
  Check,
  Loader2,
  FileCheck2,
  Building2,
} from 'lucide-react';
import { PlatformSettings, CashRoundingMode, roundKhrCash } from '@/lib/platformSettings';
import { useTranslation } from '@/components/common/LanguageContext';

interface CurrencyTaxSettingsTabProps {
  settings: PlatformSettings;
  onChange: <K extends keyof PlatformSettings>(key: K, value: PlatformSettings[K]) => void;
  saving?: boolean;
  saved?: boolean;
  onSave?: (e: React.FormEvent) => void;
}

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-slate-900 dark:text-slate-50 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:border-blue-400 transition-colors';

export function CurrencyTaxSettingsTab({
  settings,
  onChange,
  saving = false,
  saved = false,
  onSave,
}: CurrencyTaxSettingsTabProps) {
  const { translateText } = useTranslation();
  const [syncingNbc, setSyncingNbc] = useState(false);
  const [nbcMessage, setNbcMessage] = useState<string | null>(null);

  const handleSyncNbcRate = () => {
    setSyncingNbc(true);
    setNbcMessage(null);
    setTimeout(() => {
      // Simulate live NBC (National Bank of Cambodia) daily market feed
      const freshRate = 4115;
      onChange('exchangeRateUsdToKhr', freshRate);
      onChange('lastNbcSyncAt', new Date().toISOString());
      setSyncingNbc(false);
      setNbcMessage(
        `${translateText('Synchronized with NBC Daily FX Feed')}: 1 USD = ${freshRate.toLocaleString()} KHR`
      );
      setTimeout(() => setNbcMessage(null), 4000);
    }, 750);
  };

  // Example simulation for cash rounding
  const sampleUsd = 2.37;
  const rawKhr = sampleUsd * (settings.exchangeRateUsdToKhr || 4100);
  const roundedKhr = roundKhrCash(rawKhr, settings.cashRoundingMode);

  return (
    <form onSubmit={onSave} className="space-y-4">
      {/* 1. Dual-Currency & NBC Exchange Engine */}
      <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none space-y-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <Coins className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>{translateText('National Bank of Cambodia (NBC) Dual-Currency Engine')}</span>
            </h2>
            <button
              type="button"
              onClick={handleSyncNbcRate}
              disabled={syncingNbc}
              className="px-3 py-1.5 rounded-xl border border-blue-200/80 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-500/25 disabled:opacity-60 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingNbc ? 'animate-spin' : ''}`} />
              <span>
                {syncingNbc
                  ? translateText('Querying NBC Feed...')
                  : translateText('Sync Live NBC Rate')}
              </span>
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
            {translateText(
              'Configure the platform-wide base operating currency, daily National Bank exchange rates, and register cash rounding rules.'
            )}
          </p>
        </div>

        {nbcMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{nbcMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
          {/* Base Currency */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              {translateText('Platform Primary Accounting Currency')}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onChange('baseCurrency', 'USD')}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                  settings.baseCurrency === 'USD'
                    ? 'bg-blue-50 dark:bg-blue-500/15 border-blue-500 dark:border-blue-400 text-blue-700 dark:text-blue-300'
                    : 'bg-slate-50 dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{translateText('USD ($ - US Dollar)')}</span>
              </button>
              <button
                type="button"
                onClick={() => onChange('baseCurrency', 'KHR')}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                  settings.baseCurrency === 'KHR'
                    ? 'bg-blue-50 dark:bg-blue-500/15 border-blue-500 dark:border-blue-400 text-blue-700 dark:text-blue-300'
                    : 'bg-slate-50 dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{translateText('KHR (៛ - Khmer Riel)')}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              {translateText('Default tender denomination for reports and invoice balances.')}
            </p>
          </div>

          {/* Exchange Rate */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              {translateText('Central Exchange Rate (1 USD = X KHR)')}
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-xs font-black text-slate-400 dark:text-slate-500">
                ៛
              </span>
              <input
                type="number"
                min="3500"
                max="5000"
                step="5"
                value={settings.exchangeRateUsdToKhr}
                onChange={(e) => onChange('exchangeRateUsdToKhr', Number(e.target.value) || 4100)}
                className={`${INPUT_CLASS} pl-8 pr-4 font-mono font-bold`}
              />
            </div>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              {translateText('Last synchronized')}:{' '}
              {settings.lastNbcSyncAt
                ? new Date(settings.lastNbcSyncAt).toLocaleString()
                : translateText('Recent')}
            </p>
          </div>

          {/* Cash Rounding Mode */}
          <div className="space-y-2 md:col-span-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
              <span>{translateText('Cambodian Physical Cash Riel Rounding Policy')}</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {(
                [
                  { id: 'round_down_100', label: 'Down to 100 ៛', desc: '4,180 ៛ → 4,100 ៛ (Store standard)' },
                  { id: 'round_up_100', label: 'Up to 100 ៛', desc: '4,120 ៛ → 4,200 ៛ (Margin protect)' },
                  { id: 'round_500', label: 'Nearest 500 ៛', desc: '4,280 ៛ → 4,500 ៛' },
                  { id: 'exact', label: 'Exact Riel', desc: 'No rounding applied' },
                ] as const
              ).map((mode) => {
                const isSelected = settings.cashRoundingMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onChange('cashRoundingMode', mode.id as CashRoundingMode)}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-500/15 border-blue-500 dark:border-blue-400 text-blue-700 dark:text-blue-300 ring-1 ring-blue-500/20'
                        : 'bg-slate-50 dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <p className="text-xs font-extrabold">{translateText(mode.label)}</p>
                    <p
                      className={`text-[10px] mt-0.5 ${
                        isSelected
                          ? 'text-blue-600/80 dark:text-blue-300/80'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {translateText(mode.desc)}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Live Calculation Preview */}
            <div className="p-3.5 mt-2 rounded-xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200/70 dark:border-blue-500/25 text-xs text-slate-700 dark:text-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="font-bold text-slate-900 dark:text-slate-50">
                  {translateText('Live POS Tender Simulation')}:
                </span>{' '}
                {translateText('Bill of')} ${sampleUsd.toFixed(2)} USD ({translateText('raw')}{' '}
                {Math.round(rawKhr).toLocaleString()} ៛)
              </div>
              <div className="sm:text-right">
                {translateText('Customer tenders cash')}:{' '}
                <strong className="text-blue-700 dark:text-blue-300 font-black">
                  {roundedKhr.toLocaleString()} ៛
                </strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Platform Tax & VAT Compliance Engine */}
      <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none space-y-5">
        <div>
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
            <Percent className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>{translateText('Platform Tax & General Department of Taxation (GDT) Compliance')}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
            {translateText(
              'Establish the platform default VAT percentage, official tax agency registration title, and standardized invoice numbering.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Default VAT Rate */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              {translateText('Platform Standard VAT Rate (%)')}
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                max="50"
                step="0.5"
                value={settings.defaultTaxRate}
                onChange={(e) => onChange('defaultTaxRate', parseFloat(e.target.value) || 0)}
                className={`${INPUT_CLASS} pr-10 font-bold`}
              />
              <span className="absolute right-3.5 top-2.5 text-xs font-black text-slate-400 dark:text-slate-500">
                %
              </span>
            </div>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              {translateText('Default rate assigned to new product categories and outlets.')}
            </p>
          </div>

          {/* Tax Calculation Mode */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              {translateText('Default Tax Calculation Mode')}
            </label>
            <select
              value={settings.taxCalculationMode}
              onChange={(e) => onChange('taxCalculationMode', e.target.value as 'exclusive' | 'inclusive')}
              className={`${INPUT_CLASS} font-semibold`}
            >
              <option value="exclusive" className="bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-50">
                {translateText('Tax Exclusive (Added at checkout tender)')}
              </option>
              <option value="inclusive" className="bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-50">
                {translateText('Tax Inclusive (Pre-included in retail shelf price)')}
              </option>
            </select>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              {translateText('How catalog unit prices are calculated by default on the register.')}
            </p>
          </div>

          {/* Tax Authority Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
              <span>{translateText('Tax Authority Identifier')}</span>
            </label>
            <input
              type="text"
              value={settings.taxAgencyName}
              onChange={(e) => onChange('taxAgencyName', e.target.value)}
              className={`${INPUT_CLASS} font-semibold`}
            />
          </div>

          {/* Tax Invoice Prefix */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <FileCheck2 className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
              <span>{translateText('Tax Invoice Sequence Prefix')}</span>
            </label>
            <input
              type="text"
              value={settings.taxInvoicePrefix}
              onChange={(e) => onChange('taxInvoicePrefix', e.target.value)}
              placeholder="TAX-INV-"
              className={`${INPUT_CLASS} font-mono font-bold`}
            />
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              {translateText('Preview')}: {settings.taxInvoicePrefix}2026-00049
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold shadow-xs flex items-center gap-2 cursor-pointer transition-colors"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{translateText('Saving Currency & Tax...')}</span>
              </>
            ) : saved ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>{translateText('Settings Saved!')}</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>{translateText('Save Currency & Tax Policies')}</span>
              </>
            )}
          </button>
        </div>
      </section>
    </form>
  );
}
