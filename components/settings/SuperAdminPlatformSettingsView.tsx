/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Platform Settings to match unique.md
 *
 * Central Dynamic Governance & Configuration Cockpit.
 * Eliminates static code constants across NBC Currency/FX,
 * Cash Rounding Rules, Platform VAT, Maintenance Mode, SMTP, and Alerting.
 */

'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Settings,
  Loader2,
  RotateCcw,
  Power,
  ShieldCheck,
} from 'lucide-react';
import {
  PlatformSettings,
  getPlatformSettings,
  savePlatformSettings,
  resetPlatformSettings,
} from '@/lib/platformSettings';
import {
  getSuperAdminMaintenanceApi,
  updateSuperAdminMaintenanceApi,
} from '@/lib/api/maintenance';
import { PlatformSettingsSubSidebar, PlatformSettingsTab } from './PlatformSettingsSubSidebar';
import { GeneralMaintenanceSettingsTab } from './GeneralMaintenanceSettingsTab';
import { CurrencyTaxSettingsTab } from './CurrencyTaxSettingsTab';
import { IntegrationsSettingsTab } from './IntegrationsSettingsTab';
import { EmailSmtpSettingsTab } from './EmailSmtpSettingsTab';
import { SecuritySettingsTab } from './SecuritySettingsTab';
import { AlertsWebhooksSettingsTab } from './AlertsWebhooksSettingsTab';
import { DataRetentionSettingsTab } from './DataRetentionSettingsTab';
import { NotificationProvidersStudioTab } from './notifications';
import { useTranslation, useConfirm, useToast } from '@/components/common';

const VALID_TABS: PlatformSettingsTab[] = [
  'general',
  'currency-tax',
  'integrations',
  'email-smtp',
  'notification-providers',
  'policies',
  'alerts',
  'data-retention',
];

function SuperAdminPlatformSettingsContent() {
  const { translateText } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab') as PlatformSettingsTab | null;

  const [activeTab, setActiveTab] = useState<PlatformSettingsTab>(() => {
    if (tabParam && VALID_TABS.includes(tabParam)) return tabParam;
    return 'general';
  });

  const [settings, setSettings] = useState<PlatformSettings>(() => getPlatformSettings());
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (tabParam && VALID_TABS.includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  useEffect(() => {
    // Sync local settings + live backend maintenance configuration on mount
    setSettings(getPlatformSettings());

    let mounted = true;
    getSuperAdminMaintenanceApi()
      .then((res) => {
        if (!mounted || !res?.data) return;
        const cfg = res.data;
        const toInputDateTime = (iso: string | null) => {
          if (!iso) return '';
          const d = new Date(iso);
          if (Number.isNaN(d.getTime())) return '';
          const pad = (n: number) => String(n).padStart(2, '0');
          return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
        };
        setSettings((prev) => ({
          ...prev,
          isMaintenanceMode: Boolean(cfg.enabled),
          maintenanceMessage: cfg.message ?? prev.maintenanceMessage,
          maintenanceStartAt: toInputDateTime(cfg.starts_at),
          maintenanceEndAt: toInputDateTime(cfg.ends_at),
          blockMutations: Boolean(cfg.block_mutations),
        }));
      })
      .catch(() => {
        // Keep local settings if backend maintenance endpoint is unreachable
      });

    return () => {
      mounted = false;
    };
  }, []);

  const switchTab = (tab: PlatformSettingsTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.pushState({}, '', url.toString());
    }
  };

  const handleFieldChange = <K extends keyof PlatformSettings>(key: K, value: PlatformSettings[K]) => {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const updated = await savePlatformSettings(settings);
      setSettings(updated);

      const maintenanceRes = await updateSuperAdminMaintenanceApi({
        enabled: settings.isMaintenanceMode,
        message: settings.maintenanceMessage || null,
        starts_at: settings.maintenanceStartAt
          ? new Date(settings.maintenanceStartAt).toISOString()
          : null,
        ends_at: settings.maintenanceEndAt
          ? new Date(settings.maintenanceEndAt).toISOString()
          : null,
        block_mutations: Boolean(settings.blockMutations),
      });

      if (typeof window !== 'undefined' && maintenanceRes?.data) {
        window.dispatchEvent(
          new CustomEvent('cb_maintenance_updated', { detail: maintenanceRes.data })
        );
      }

      setSaved(true);
      toast.success(translateText('Platform settings saved & synchronized successfully!'));
      setTimeout(() => setSaved(false), 3000);
    } catch {
      toast.error(translateText('Error saving platform settings.'));
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    const confirmed = await confirm({
      title: translateText('Restore Factory Defaults'),
      description: translateText(
        'Are you sure you want to restore all platform settings to system factory defaults?'
      ),
      variant: 'warning',
      confirmText: translateText('Restore Defaults'),
      cancelText: translateText('Cancel'),
    });
    if (!confirmed) {
      return;
    }
    const defaults = resetPlatformSettings();
    setSettings(defaults);
    toast.success(translateText('Factory default settings restored.'));
  };

  return (
    <div className="flex flex-col gap-3 w-full font-sans md:h-[calc(100vh-5.5rem)] md:overflow-hidden pb-4 md:pb-0">
      {/* Compact Executive Header */}
      <header className="relative overflow-hidden shrink-0 bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-blue-500/[0.06] dark:bg-blue-500/[0.08] blur-2xl"
        />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-sm shadow-blue-600/25 flex items-center justify-center shrink-0">
              <Settings className="w-5 h-5" />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight leading-tight">
                  {translateText('Settings')}
                </h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 border ${
                    settings.isMaintenanceMode
                      ? 'bg-rose-500/10 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-200/80 dark:border-rose-500/30'
                      : 'bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-500/30'
                  }`}
                >
                  {settings.isMaintenanceMode ? (
                    <>
                      <Power className="w-3 h-3 animate-pulse" />
                      <span>{translateText('Maintenance Mode Active')}</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3 h-3" />
                      <span>{translateText('Operations Live')}</span>
                    </>
                  )}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 truncate">
                {translateText(
                  'Dynamic control over NBC currency pegs, cash rounding, master gateways, SMTP, and maintenance mode'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="self-start sm:self-center px-3.5 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span>{translateText('Restore Factory Defaults')}</span>
          </button>
        </div>
      </header>

      {/* Main 2-Column Pinned Layout: Fixed Sub-Sidebar + Independently Scrollable Tab Content */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row items-stretch gap-4">
        <PlatformSettingsSubSidebar activeTab={activeTab} onTabChange={switchTab} />

        <main className="flex-1 min-w-0 min-h-0 w-full md:overflow-y-auto custom-scrollbar md:pr-1 pb-4">
          {activeTab === 'general' && (
            <GeneralMaintenanceSettingsTab
              settings={settings}
              onChange={handleFieldChange}
              saving={saving}
              saved={saved}
              onSave={handleSave}
            />
          )}

          {activeTab === 'currency-tax' && (
            <CurrencyTaxSettingsTab
              settings={settings}
              onChange={handleFieldChange}
              saving={saving}
              saved={saved}
              onSave={handleSave}
            />
          )}

          {activeTab === 'integrations' && (
            <IntegrationsSettingsTab
              settings={settings}
              onChange={handleFieldChange}
              saving={saving}
              saved={saved}
              onSave={handleSave}
            />
          )}

          {activeTab === 'email-smtp' && (
            <EmailSmtpSettingsTab
              settings={settings}
              onChange={handleFieldChange}
              saving={saving}
              saved={saved}
              onSave={handleSave}
            />
          )}

          {activeTab === 'notification-providers' && (
            <NotificationProvidersStudioTab isSuperAdmin={true} />
          )}

          {activeTab === 'policies' && (
            <SecuritySettingsTab
              settings={settings}
              onChange={handleFieldChange}
              saving={saving}
              saved={saved}
              onSave={handleSave}
            />
          )}

          {activeTab === 'alerts' && (
            <AlertsWebhooksSettingsTab
              settings={settings}
              onChange={handleFieldChange}
              saving={saving}
              saved={saved}
              onSave={handleSave}
            />
          )}

          {activeTab === 'data-retention' && (
            <DataRetentionSettingsTab
              settings={settings}
              onChange={handleFieldChange}
              saving={saving}
              saved={saved}
              onSave={handleSave}
            />
          )}
        </main>
      </div>
    </div>
  );
}

function SettingsStudioFallback() {
  const { translateText } = useTranslation();
  return (
    <div className="min-h-[400px] flex items-center justify-center p-6">
      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 font-bold text-xs">
        <Loader2 className="w-5 h-5 animate-spin text-blue-600 dark:text-blue-400" />
        <span>{translateText('Loading Platform Settings Studio...')}</span>
      </div>
    </div>
  );
}

export function SuperAdminPlatformSettingsView() {
  return (
    <Suspense fallback={<SettingsStudioFallback />}>
      <SuperAdminPlatformSettingsContent />
    </Suspense>
  );
}
