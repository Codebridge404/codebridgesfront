/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Platform Settings to match unique.md
 */

'use client';

import React, { useState } from 'react';
import { Smartphone, Eye, EyeOff, Save, Check, Loader2, QrCode } from 'lucide-react';
import { PlatformSettings } from '@/lib/platformSettings';
import { useTranslation } from '@/components/common';

interface IntegrationsSettingsTabProps {
  settings?: PlatformSettings;
  onChange?: <K extends keyof PlatformSettings>(key: K, value: PlatformSettings[K]) => void;
  // Legacy prop support
  bakongMerchantId?: string;
  setBakongMerchantId?: (val: string) => void;
  bakongBankName?: string;
  setBakongBankName?: (val: string) => void;
  bakongSecret?: string;
  setBakongSecret?: (val: string) => void;
  title?: string;
  description?: string;
  merchantIdLabel?: string;
  merchantIdPlaceholder?: string;
  secretKeyLabel?: string;
  secretKeyPlaceholder?: string;
  showSmsGateway?: boolean;
  smsGatewayProvider?: string;
  setSmsGatewayProvider?: (val: string) => void;
  smsApiKey?: string;
  setSmsApiKey?: (val: string) => void;
  saving?: boolean;
  saved?: boolean;
  onSave?: (e: React.FormEvent) => void;
}

export function IntegrationsSettingsTab({
  settings,
  onChange,
  bakongMerchantId,
  setBakongMerchantId,
  bakongBankName,
  setBakongBankName,
  bakongSecret,
  setBakongSecret,
  title = 'NBC Bakong KHQR Gateway',
  description = 'Configure master acquiring credentials for central platform transactions and invoice settlements.',
  merchantIdLabel = 'Bakong Account ID / Merchant ID',
  merchantIdPlaceholder = '',
  secretKeyLabel = 'Bakong Secret Key / API Token',
  secretKeyPlaceholder = '',
  showSmsGateway = true,
  smsGatewayProvider = 'plasgate',
  setSmsGatewayProvider,
  smsApiKey = '',
  setSmsApiKey,
  saving = false,
  saved = false,
  onSave,
}: IntegrationsSettingsTabProps) {
  const { translateText } = useTranslation();
  const [showSecret, setShowSecret] = useState(false);
  const [showSmsKey, setShowSmsKey] = useState(false);

  // Unified getters
  const currentMerchantId = settings ? settings.bakongMerchantId : (bakongMerchantId ?? '');
  const currentBankName = settings ? settings.bakongBankName : (bakongBankName ?? '');
  const currentSecret = settings ? settings.bakongSecret : (bakongSecret ?? '');
  const currentSmsProvider = settings ? settings.smsGatewayProvider : (smsGatewayProvider ?? 'plasgate');
  const currentSmsApiKey = settings ? settings.smsApiKey : (smsApiKey ?? '');

  const handleMerchantIdChange = (val: string) => {
    if (onChange) onChange('bakongMerchantId', val);
    if (setBakongMerchantId) setBakongMerchantId(val);
  };

  const handleBankNameChange = (val: string) => {
    if (onChange) onChange('bakongBankName', val);
    if (setBakongBankName) setBakongBankName(val);
  };

  const handleSecretChange = (val: string) => {
    if (onChange) onChange('bakongSecret', val);
    if (setBakongSecret) setBakongSecret(val);
  };

  const handleSmsProviderChange = (val: string) => {
    if (onChange) onChange('smsGatewayProvider', val);
    if (setSmsGatewayProvider) setSmsGatewayProvider(val);
  };

  const handleSmsApiKeyChange = (val: string) => {
    if (onChange) onChange('smsApiKey', val);
    if (setSmsApiKey) setSmsApiKey(val);
  };

  const content = (
    <>
      {/* Bakong KHQR Container */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-5">
        <div className="space-y-1">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <QrCode className="w-4 h-4" />
            </span>
            <span>{translateText('National Bank of Cambodia (NBC) Bakong KHQR')}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText(description)}
          </p>
        </div>

        {/* Bakong Banner */}
        <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/60 flex items-start gap-3">
          { }
          <img
            src="/BakongKHQR/Bakong.png"
            alt={translateText('Bakong KHQR')}
            className="w-6 h-6 rounded-lg object-contain shrink-0 mt-0.5 bg-white p-0.5 shadow-2xs"
          />
          <div>
            <p className="text-xs font-extrabold text-blue-700 dark:text-blue-300">
              {translateText(title)}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
              {translateText('Direct settlement connection with NBC Bakong network for zero-fee interbank transactions in USD and KHR.')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              {translateText(merchantIdLabel)}
            </label>
            <input
              type="text"
              value={currentMerchantId}
              onChange={(e) => handleMerchantIdChange(e.target.value)}
              placeholder={merchantIdPlaceholder ? translateText(merchantIdPlaceholder) : ''}
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-slate-900 dark:text-slate-50 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 dark:focus:border-blue-500 transition-all"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {translateText('Master merchant identifier registered with the National Bank.')}
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              {translateText('Acquiring Settlement Bank')}
            </label>
            <input
              type="text"
              value={currentBankName}
              onChange={(e) => handleBankNameChange(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-slate-900 dark:text-slate-50 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 dark:focus:border-blue-500 transition-all"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {translateText('Primary banking partner (e.g. ABA Bank, Acleda, Wing).')}
            </p>
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              {translateText(secretKeyLabel)}
            </label>
            <div className="relative">
              <input
                type={showSecret ? 'text' : 'password'}
                value={currentSecret}
                onChange={(e) => handleSecretChange(e.target.value)}
                placeholder={secretKeyPlaceholder ? translateText(secretKeyPlaceholder) : ''}
                className="w-full pl-4 pr-10 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-slate-900 dark:text-slate-50 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 dark:focus:border-blue-500 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowSecret(!showSecret)}
                aria-label={showSecret ? translateText('Hide secret key') : translateText('Show secret key')}
                className="absolute right-3.5 top-2.5 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors cursor-pointer"
              >
                {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {translateText('Cryptographic token for signing dynamic merchant payment requests.')}
            </p>
          </div>
        </div>

        {/* SMS Provider */}
        {showSmsGateway && (
          <div className="space-y-4 pt-5 border-t border-slate-200/80 dark:border-slate-800">
            <div className="space-y-1">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-50 flex items-center gap-2">
                <span className="w-7 h-7 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Smartphone className="w-3.5 h-3.5" />
                </span>
                <span>{translateText('SMS Notification Provider')}</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {translateText('Automated SMS gateway used for platform OTPs, staff invites, and billing receipts.')}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {translateText('Telecom Provider')}
                </label>
                <select
                  value={currentSmsProvider}
                  onChange={(e) => handleSmsProviderChange(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-slate-900 dark:text-slate-50 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 dark:focus:border-blue-500 transition-all cursor-pointer"
                >
                  <option value="plasgate" className="text-slate-900 bg-white dark:text-slate-50 dark:bg-slate-900">
                    {translateText('Plasgate Telecom Gateway (Cambodia)')}
                  </option>
                  <option value="twilio" className="text-slate-900 bg-white dark:text-slate-50 dark:bg-slate-900">
                    {translateText('Twilio Global SMS Gateway')}
                  </option>
                  <option value="aws_sns" className="text-slate-900 bg-white dark:text-slate-50 dark:bg-slate-900">
                    {translateText('AWS Simple Notification Service (SNS)')}
                  </option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {translateText('SMS API Token / Secret')}
                </label>
                <div className="relative">
                  <input
                    type={showSmsKey ? 'text' : 'password'}
                    value={currentSmsApiKey}
                    onChange={(e) => handleSmsApiKeyChange(e.target.value)}
                    className="w-full pl-4 pr-10 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-slate-900 dark:text-slate-50 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 dark:focus:border-blue-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSmsKey(!showSmsKey)}
                    aria-label={showSmsKey ? translateText('Hide SMS API token') : translateText('Show SMS API token')}
                    className="absolute right-3.5 top-2.5 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors cursor-pointer"
                  >
                    {showSmsKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-3 border-t border-slate-200/80 dark:border-slate-800">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{translateText('Saving Integrations...')}</span>
              </>
            ) : saved ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>{translateText('Changes Saved!')}</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>{translateText('Save Master Integrations')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </>
  );

  if (onSave) {
    return (
      <form onSubmit={onSave} className="space-y-6">
        {content}
      </form>
    );
  }

  return <div className="space-y-6">{content}</div>;
}
