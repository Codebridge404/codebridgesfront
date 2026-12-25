/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Platform Settings to match unique.md
 */

'use client';

import React from 'react';
import {
  ShieldCheck,
  KeyRound,
  Clock,
  Lock,
  Save,
  Check,
  Loader2,
  ShieldAlert,
  Key,
} from 'lucide-react';
import { PlatformSettings } from '@/lib/platformSettings';
import { useTranslation } from '@/components/common';

interface SecuritySettingsTabProps {
  settings?: PlatformSettings;
  onChange?: <K extends keyof PlatformSettings>(key: K, value: PlatformSettings[K]) => void;
  // Legacy prop support
  enforce2FA?: boolean;
  setEnforce2FA?: (val: boolean) => void;
  allowCashierPinSwitch?: boolean;
  setAllowCashierPinSwitch?: (val: boolean) => void;
  sessionTimeout?: string;
  setSessionTimeout?: (val: string) => void;
  saving?: boolean;
  saved?: boolean;
  onSave?: (e: React.FormEvent) => void;
}

export function SecuritySettingsTab({
  settings,
  onChange,
  enforce2FA,
  setEnforce2FA,
  allowCashierPinSwitch,
  setAllowCashierPinSwitch,
  sessionTimeout,
  setSessionTimeout,
  saving = false,
  saved = false,
  onSave,
}: SecuritySettingsTabProps) {
  const { translateText } = useTranslation();
  // Resolve unified values
  const current2FA = settings ? settings.enforce2FA : (enforce2FA ?? true);
  const currentPinSwitch = settings ? settings.allowCashierPinSwitch : (allowCashierPinSwitch ?? true);
  const currentTimeout = settings ? String(settings.sessionTimeoutMinutes) : (sessionTimeout ?? '120');
  const currentLockoutAttempts = settings?.failedLoginLockoutAttempts ?? 5;
  const currentPasswordExpiry = settings?.passwordExpiryDays ?? 90;

  const handleToggle2FA = (val: boolean) => {
    if (onChange) onChange('enforce2FA', val);
    if (setEnforce2FA) setEnforce2FA(val);
  };

  const handleTogglePinSwitch = (val: boolean) => {
    if (onChange) onChange('allowCashierPinSwitch', val);
    if (setAllowCashierPinSwitch) setAllowCashierPinSwitch(val);
  };

  const handleTimeoutChange = (val: string) => {
    const num = parseInt(val) || 120;
    if (onChange) onChange('sessionTimeoutMinutes', num);
    if (setSessionTimeout) setSessionTimeout(val);
  };

  return (
    <form onSubmit={onSave} className="space-y-6">
      <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-5">
        <div className="space-y-1">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <span>{translateText('Platform Governance & Security Policies')}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText('Establish organization-wide 2FA requirements, register fast-switching rules, brute-force lockouts, and inactivity logout limits.')}
          </p>
        </div>

        <div className="space-y-4 pt-1">
          {/* Enforce 2FA */}
          <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 transition-colors">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-200/60 dark:border-blue-900/60 mt-0.5">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-50">
                  {translateText('Mandatory 2FA for Platform Admins')}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                  {translateText('Require authenticator app (TOTP) verification for all Super Admin Console access.')}
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-4">
              <input
                type="checkbox"
                checked={current2FA}
                onChange={(e) => handleToggle2FA(e.target.checked)}
                aria-label={translateText('Mandatory 2FA for Platform Admins')}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-600/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 dark:after:border-slate-600 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {/* PIN quick switch */}
          <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 transition-colors">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-200/60 dark:border-amber-900/60 mt-0.5">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-50">
                  {translateText('Fast Cashier 4-Digit PIN Quick-Switch')}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                  {translateText('Allow frontline cashiers to switch active accounts on the POS register using 4-digit PINs without full relogin.')}
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-4">
              <input
                type="checkbox"
                checked={currentPinSwitch}
                onChange={(e) => handleTogglePinSwitch(e.target.checked)}
                aria-label={translateText('Fast Cashier 4-Digit PIN Quick-Switch')}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-600/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 dark:after:border-slate-600 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {/* Idle Timeout & Brute-Force Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            <div className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 space-y-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {translateText('Idle Session Timeout (Min)')}
                </label>
              </div>
              <input
                type="number"
                min="5"
                max="1440"
                value={currentTimeout}
                onChange={(e) => handleTimeoutChange(e.target.value)}
                className="w-full px-4 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-50 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 dark:focus:border-blue-500 transition-all"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {translateText('Inactivity threshold before JWT token requires re-auth.')}
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 space-y-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-500 dark:text-rose-400" />
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {translateText('Failed Login Lock Threshold')}
                </label>
              </div>
              <input
                type="number"
                min="3"
                max="20"
                value={currentLockoutAttempts}
                onChange={(e) => onChange && onChange('failedLoginLockoutAttempts', parseInt(e.target.value) || 5)}
                className="w-full px-4 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-50 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 dark:focus:border-blue-500 transition-all"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {translateText('Lock account after X consecutive failed password attempts.')}
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 space-y-2">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {translateText('Password Expiry (Days)')}
                </label>
              </div>
              <input
                type="number"
                min="0"
                max="365"
                value={currentPasswordExpiry}
                onChange={(e) => onChange && onChange('passwordExpiryDays', parseInt(e.target.value) || 90)}
                className="w-full px-4 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-50 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 dark:focus:border-blue-500 transition-all"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {translateText('Force staff password renewal every X days (0 = disabled).')}
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-200/80 dark:border-slate-800">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{translateText('Saving Policies...')}</span>
              </>
            ) : saved ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>{translateText('Changes Saved!')}</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>{translateText('Save Security Policies')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
