/**
 * Author: Antigravity Team
 * Date: 2026-11-04
 * Task: NBC Currency Sync & Cash Variance Alerts (BD-0133)
 */
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { DollarSign, Building2, ShieldCheck, ArrowRight, Percent, Receipt, RefreshCw, Loader2, ShieldAlert, Send, CheckCircle2 } from 'lucide-react';
import { syncNbcExchangeRateApi } from '@/lib/api/payments';
import { testVarianceAlertApi } from '@/lib/api/shifts';
import { OfflineSyncConflictModal } from '../offline/OfflineSyncConflictModal';
import { WifiOff, AlertTriangle } from 'lucide-react';
import { getPlatformSettings } from '@/lib/platformSettings';
import { useTranslation } from '@/components/common';

interface PosPolicySettingsTabProps {
  settings: any;
  outlets: any[];
  onChange: (key: string, value: any) => void;
}

export function PosPolicySettingsTab({
  settings,
  outlets,
  onChange,
}: PosPolicySettingsTabProps) {
  const { translateText } = useTranslation();
  return (
    <div className="space-y-6 font-sans">
      {/* Terminal Identity & Outlet */}
      <div className="p-6 rounded-3xl bg-transparent border border-slate-300/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-200/60">
          <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">{translateText('Terminal Identity & Physical Location')}</h3>
            <p className="text-xs text-slate-500 font-medium">{translateText('Bind this browser/terminal instance to an active store outlet')}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{translateText('Terminal Display Name')}</label>
            <input
              type="text"
              value={settings.terminalName}
              onChange={(e) => onChange('terminalName', e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-300/80 bg-transparent text-slate-900 text-xs font-semibold focus:ring-2 focus:ring-brand/20 focus:border-brand transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{translateText('Terminal Hardware ID')}</label>
            <input
              type="text"
              value={settings.terminalId}
              disabled
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-100/60 text-slate-500 text-xs font-mono font-bold cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{translateText('Assigned Store Outlet')}</label>
            <select
              value={settings.outletId}
              onChange={(e) => {
                const sel = outlets.find((o) => String(o.id) === e.target.value);
                onChange('outletId', e.target.value);
                if (sel) onChange('outletName', sel.name);
              }}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-transparent border border-slate-300/80 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand cursor-pointer"
            >
              {outlets.length === 0 ? (
                <option value="" className="bg-white text-slate-900">{translateText('Default Branch')}</option>
              ) : (
                outlets.map((o) => (
                  <option key={o.id} value={o.id} className="bg-white text-slate-900">
                    {o.name} ({o.code || 'MAIN'})
                  </option>
                ))
              )}
            </select>
          </div>
        </div>
      </div>

      {/* Dual Currency & FX Engine */}
      <div className="p-6 rounded-3xl bg-transparent border border-slate-300/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-200/60">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">{translateText('Dual Currency & FX Exchange Rate Engine')}</h3>
            <p className="text-xs text-slate-500 font-medium">{translateText('Seamless USD / KHR dual cash calculation & change rounding')}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{translateText('Base Currency')}</label>
            <select
              value={settings.baseCurrency}
              onChange={(e) => onChange('baseCurrency', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-transparent border border-slate-300/80 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand cursor-pointer"
            >
              <option value="USD" className="bg-white text-slate-900">{translateText('USD ($ - US Dollar)')}</option>
              <option value="KHR" className="bg-white text-slate-900">{translateText('KHR (៛ - Khmer Riel)')}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{translateText('Exchange Rate (1 USD = X KHR)')}</label>
            <input
              type="number"
              step="10"
              value={settings.exchangeRate}
              onChange={(e) => onChange('exchangeRate', Number(e.target.value))}
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-300/80 bg-transparent text-slate-900 text-xs font-mono font-semibold focus:ring-2 focus:ring-brand/20 focus:border-brand transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{translateText('KHR Cash Change Rounding')}</label>
            <select
              value={settings.khrRounding}
              onChange={(e) => onChange('khrRounding', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-transparent border border-slate-300/80 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand cursor-pointer"
            >
              <option value="100" className="bg-white text-slate-900">{translateText('Round to 100 Riels (Common)')}</option>
              <option value="500" className="bg-white text-slate-900">{translateText('Round to 500 Riels')}</option>
              <option value="exact" className="bg-white text-slate-900">{translateText('Exact (No Rounding)')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Value-Added Tax (VAT) & Sales Tax Engine */}
      <div className="p-6 rounded-3xl bg-transparent border border-slate-300/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Percent className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">{translateText('Value-Added Tax (VAT) & Sales Tax Policy')}</h3>
              <p className="text-xs text-slate-500 font-medium">{translateText('Control automatic VAT calculation, tax rates, and inclusive vs exclusive pricing')}</p>
            </div>
          </div>
          {/* Main Toggle Switch */}
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(settings.taxEnabled)}
              onChange={(e) => onChange('taxEnabled', e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand"></div>
            <span className="ml-2.5 text-xs font-bold text-slate-800">
              {translateText(settings.taxEnabled ? 'VAT Active' : 'VAT Disabled (Exempt)')}
            </span>
          </label>
        </div>

        {settings.taxEnabled ? (
          <div className="space-y-4 pt-1">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Calculation Mode */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{translateText('Tax Calculation Mode')}</label>
                <select
                  value={settings.taxCalculationMode || 'exclusive'}
                  onChange={(e) => onChange('taxCalculationMode', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-transparent border border-slate-300/80 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand cursor-pointer"
                >
                  <option value="exclusive" className="bg-white text-slate-900">
                    {translateText('Tax Exclusive (Added at checkout)')}
                  </option>
                  <option value="inclusive" className="bg-white text-slate-900">
                    {translateText('Tax Inclusive (Included in product price)')}
                  </option>
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  {settings.taxCalculationMode === 'inclusive'
                    ? translateText('Shelf price already includes VAT; net base and tax are broken down on receipt.')
                    : translateText('Subtotal is charged net; VAT percentage is added on top of the customer bill.')}
                </p>
              </div>

              {/* Tax Rate % */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{translateText('Standard VAT Rate (%)')}</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={settings.taxRate ?? (getPlatformSettings().defaultTaxRate || 10)}
                    onChange={(e) => onChange('taxRate', parseFloat(e.target.value) || 0)}
                    className="w-full pl-4 pr-9 py-2.5 rounded-2xl border border-slate-300/80 bg-transparent text-slate-900 text-xs font-mono font-semibold focus:ring-2 focus:ring-brand/20 focus:border-brand transition-all"
                  />
                  <span className="absolute right-3.5 top-2.5 text-xs font-bold text-slate-400 pointer-events-none">%</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{translateText('Default Cambodia GDT VAT is 10%. Solopreneurs may set 0% or custom.')}</p>
              </div>

              {/* Tax Label */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{translateText('Tax Display Label')}</label>
                <input
                  type="text"
                  placeholder={translateText('e.g. VAT, Sales Tax, GST')}
                  value={settings.taxLabel || 'VAT'}
                  onChange={(e) => onChange('taxLabel', e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-300/80 bg-transparent text-slate-900 text-xs font-semibold focus:ring-2 focus:ring-brand/20 focus:border-brand transition-all"
                />
                <p className="text-[11px] text-slate-400 mt-1">{translateText('Label rendered on customer display, cart drawer, and paper receipt.')}</p>
              </div>
            </div>

            {/* Live Calculation Preview Banner */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-brand shrink-0" />
                <span>
                  <strong>{translateText('Live Pricing Simulation')}:</strong> {translateText('For a')} <strong>$10.00</strong> {translateText('subtotal with')} {settings.taxRate ?? 10}% {settings.taxLabel || 'VAT'}:
                </span>
              </div>
              <div className="font-mono text-xs font-bold text-slate-900 bg-white px-3 py-1 rounded-xl border border-slate-200">
                {settings.taxCalculationMode === 'inclusive' ? (
                  <span>{`${translateText('Customer pays')} $10.00 (${(10 - 10 / (1 + (settings.taxRate ?? 10) / 100)).toFixed(2)} ${settings.taxLabel || 'VAT'} ${translateText('inc.')})`}</span>
                ) : (
                  <span>{`${translateText('Customer pays')} ${(10 + 10 * ((settings.taxRate ?? 10) / 100)).toFixed(2)} ($10.00 + ${(10 * ((settings.taxRate ?? 10) / 100)).toFixed(2)} ${settings.taxLabel || 'VAT'})`}</span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-800 flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>{translateText('Tax Exempt / No VAT Mode Active')}:</strong> {translateText('Products will be billed strictly at face value with')} <strong>$0.00</strong> {translateText('added tax. No VAT line will appear on the cart, customer screen, or printed receipts.')}
            </span>
          </div>
        )}
      </div>

      {/* Security & Policies */}
      <div className="p-6 rounded-3xl bg-transparent border border-slate-300/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-200/60">
          <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">{translateText('Security & Supervisor Authorization')}</h3>
            <p className="text-xs text-slate-500 font-medium">{translateText('Frontline safeguards and cashier limits')}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="flex items-center gap-2.5 p-3 rounded-2xl border border-slate-300/80 bg-transparent cursor-pointer">
            <input
              type="checkbox"
              checked={settings.requirePinForVoid}
              onChange={(e) => onChange('requirePinForVoid', e.target.checked)}
              className="w-4 h-4 text-rose-600 rounded focus:ring-rose-500"
            />
            <span className="text-xs font-bold text-slate-800">{translateText('Require Supervisor PIN to Void')}</span>
          </label>

          <label className="flex items-center gap-2.5 p-3 rounded-2xl border border-slate-300/80 bg-transparent cursor-pointer">
            <input
              type="checkbox"
              checked={settings.requirePinForRefund}
              onChange={(e) => onChange('requirePinForRefund', e.target.checked)}
              className="w-4 h-4 text-rose-600 rounded focus:ring-rose-500"
            />
            <span className="text-xs font-bold text-slate-800">{translateText('Require Supervisor PIN for Returns')}</span>
          </label>

          <label className="flex items-center gap-2.5 p-3 rounded-2xl border border-slate-300/80 bg-transparent cursor-pointer">
            <input
              type="checkbox"
              checked={settings.requirePinForDiscount}
              onChange={(e) => onChange('requirePinForDiscount', e.target.checked)}
              className="w-4 h-4 text-rose-600 rounded focus:ring-rose-500"
            />
            <span className="text-xs font-bold text-slate-800">{translateText('Require PIN for Custom Discounts')}</span>
          </label>
        </div>

        <div className="pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs text-slate-500">
          <span>{translateText('Need to assign or configure employee 4-digit PINs?')}</span>
          <Link
            href="/pos/settings?tab=security"
            className="font-bold text-brand hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>{translateText('Manage Staff PINs')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
