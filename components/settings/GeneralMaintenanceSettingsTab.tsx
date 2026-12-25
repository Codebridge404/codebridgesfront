/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Platform Settings to match unique.md
 */

'use client';

import React from 'react';
import {
  Power,
  AlertTriangle,
  Clock,
  ShieldAlert,
  Globe,
  Mail,
  HelpCircle,
  FileText,
  Save,
  Check,
  Loader2,
} from 'lucide-react';
import { PlatformSettings } from '@/lib/platformSettings';
import { useTranslation } from '@/components/common';

interface GeneralMaintenanceSettingsTabProps {
  settings: PlatformSettings;
  onChange: <K extends keyof PlatformSettings>(key: K, value: PlatformSettings[K]) => void;
  saving?: boolean;
  saved?: boolean;
  onSave?: (e: React.FormEvent) => void;
}

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-slate-900 dark:text-slate-50 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:border-blue-400 transition-colors';

export function GeneralMaintenanceSettingsTab({
  settings,
  onChange,
  saving = false,
  saved = false,
  onSave,
}: GeneralMaintenanceSettingsTabProps) {
  const { translateText } = useTranslation();

  return (
    <form onSubmit={onSave} className="space-y-4">
      {/* 1. Maintenance Mode & Emergency Lock */}
      <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none space-y-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <Power
                className={`w-4 h-4 ${
                  settings.isMaintenanceMode
                    ? 'text-rose-500 animate-pulse'
                    : 'text-blue-600 dark:text-blue-400'
                }`}
              />
              <span>{translateText('Platform Maintenance Mode & Emergency Lock')}</span>
            </h2>
            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                settings.isMaintenanceMode
                  ? 'bg-rose-500/10 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-200/80 dark:border-rose-500/30'
                  : 'bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-500/30'
              }`}
            >
              {settings.isMaintenanceMode
                ? translateText('Maintenance Active')
                : translateText('Normal Operations')}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
            {translateText(
              'Immediately restrict public and tenant access during scheduled upgrades or emergency maintenance without restarting servers.'
            )}
          </p>
        </div>

        {/* Live Warning Banner if active */}
        {settings.isMaintenanceMode && (
          <div className="p-4 rounded-xl bg-rose-500/10 dark:bg-rose-500/15 border border-rose-200/80 dark:border-rose-500/30 text-rose-800 dark:text-rose-200 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-black">{translateText('Platform Lock Active')}</p>
              <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5">
                {translateText(
                  'All tenant webhooks, POS sync, and non-admin logins are gated. Tenants see the custom broadcast message below.'
                )}
              </p>
            </div>
          </div>
        )}

        <div className="space-y-3 pt-1">
          {/* Toggle Switch */}
          <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-colors">
            <div className="flex items-start gap-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border mt-0.5 ${
                  settings.isMaintenanceMode
                    ? 'bg-rose-500/10 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-200/80 dark:border-rose-500/30'
                    : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300/80 dark:border-slate-700'
                }`}
              >
                <Power className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-50">
                  {translateText('Enable Platform Maintenance Mode')}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                  {translateText('Gate all tenant sessions and show the broadcast maintenance screen.')}
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-4">
              <input
                type="checkbox"
                checked={settings.isMaintenanceMode}
                onChange={(e) => onChange('isMaintenanceMode', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 dark:after:border-slate-600 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-600" />
            </label>
          </div>

          {/* Super Admin Bypass */}
          <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-colors">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-200/80 dark:border-blue-500/30 mt-0.5">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-50">
                  {translateText('Allow Super Admin Cockpit Bypass')}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                  {translateText(
                    'Permit active Super Admins to access `/super-admin` console to test and monitor while maintenance is active.'
                  )}
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-4">
              <input
                type="checkbox"
                checked={settings.allowAdminBypass}
                onChange={(e) => onChange('allowAdminBypass', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 dark:after:border-slate-600 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#2563EB]" />
            </label>
          </div>

          {/* 503 Mutation Guard */}
          <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-colors">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-200/80 dark:border-amber-500/30 mt-0.5">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-50">
                  {translateText('Block Non-Admin Mutations (HTTP 503 Guard)')}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                  {translateText(
                    'Return HTTP 503 MAINTENANCE_MODE for all non-Super-Admin POST/PUT/PATCH/DELETE requests during the active window.'
                  )}
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-4">
              <input
                type="checkbox"
                checked={Boolean(settings.blockMutations)}
                onChange={(e) => onChange('blockMutations', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 dark:after:border-slate-600 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600" />
            </label>
          </div>

          {/* Custom Message */}
          <div className="space-y-1.5 pt-1">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              {translateText('User-Facing Maintenance Broadcast Message')}
            </label>
            <textarea
              rows={2}
              value={settings.maintenanceMessage}
              onChange={(e) => onChange('maintenanceMessage', e.target.value)}
              placeholder={translateText('System upgrade in progress. Platform services will resume shortly.')}
              className={`${INPUT_CLASS} resize-none`}
            />
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              {translateText(
                'This message is displayed prominently on all tenant login and POS screens when maintenance is enabled.'
              )}
            </p>
          </div>

          {/* Schedule Window */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                <span>{translateText('Scheduled Maintenance Start (Optional)')}</span>
              </label>
              <input
                type="datetime-local"
                value={settings.maintenanceStartAt}
                onChange={(e) => onChange('maintenanceStartAt', e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                <span>{translateText('Expected Completion (Optional)')}</span>
              </label>
              <input
                type="datetime-local"
                value={settings.maintenanceEndAt}
                onChange={(e) => onChange('maintenanceEndAt', e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Platform White-Label & Legal Compliance */}
      <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none space-y-5">
        <div>
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
            <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>{translateText('Platform Branding & Legal Metadata')}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
            {translateText(
              'Configure system identity, support contacts, and legal documentation links shown across portal footers.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              {translateText('Platform Brand Name')}
            </label>
            <input
              type="text"
              value={settings.platformName}
              onChange={(e) => onChange('platformName', e.target.value)}
              className={`${INPUT_CLASS} font-semibold`}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
              <span>{translateText('Platform Support Desk Email')}</span>
            </label>
            <input
              type="email"
              value={settings.supportEmail}
              onChange={(e) => onChange('supportEmail', e.target.value)}
              className={`${INPUT_CLASS} font-semibold`}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
              <span>{translateText('Documentation / Knowledge Base URL')}</span>
            </label>
            <input
              type="url"
              value={settings.helpDeskUrl}
              onChange={(e) => onChange('helpDeskUrl', e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
              <span>{translateText('Terms of Service URL')}</span>
            </label>
            <input
              type="url"
              value={settings.termsUrl}
              onChange={(e) => onChange('termsUrl', e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              {translateText('Portal Copyright Statement')}
            </label>
            <input
              type="text"
              value={settings.copyrightFooter}
              onChange={(e) => onChange('copyrightFooter', e.target.value)}
              className={INPUT_CLASS}
            />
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
                <span>{translateText('Saving General Settings...')}</span>
              </>
            ) : saved ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>{translateText('Settings Saved!')}</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>{translateText('Save General & Maintenance')}</span>
              </>
            )}
          </button>
        </div>
      </section>
    </form>
  );
}
