/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Settings, Loader2, Building2 } from 'lucide-react';
import {
  getAuthUser,
  getTenantProfileApi,
  updateTenantProfileApi,
} from '@/lib/api';
import { useTranslation } from '@/components/common';
import {
  SettingsSubSidebar,
  GlobalSettingsTab,
  ProfileSettingsTab,
  RegionalSettingsTab,
  PaymentsSettingsTab,
  SmsSettingsTab,
  NotificationProvidersStudioTab,
  WorkspaceBillingTab,
  WorkspaceAuditTrailTab,
} from '@/components/settings';
import { WorkspaceBillingInvoicesPanel } from '@/components/organization/suite/WorkspaceBillingInvoicesPanel';
import { WorkspaceDeveloperApiTab } from '@/components/organization/suite/WorkspaceDeveloperApiTab';
import { WorkspaceDataExportTab } from '@/components/organization/suite/WorkspaceDataExportTab';

const VALID_GLOBAL_TABS: GlobalSettingsTab[] = [
  'profile',
  'regional',
  'payments',
  'sms',
  'notifications',
  'billing',
  'developers',
  'exports',
  'audit',
];

function GlobalOrganizationSettingsContent() {
  const searchParams = useSearchParams();
  const { translateText } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const tabParam = searchParams.get('tab') as GlobalSettingsTab | null;
  const [activeTab, setActiveTab] = useState<GlobalSettingsTab>(() => {
    if (tabParam && VALID_GLOBAL_TABS.includes(tabParam)) {
      return tabParam;
    }
    return 'profile';
  });

  useEffect(() => {
    const currentTab = searchParams.get('tab') as GlobalSettingsTab | null;
    if (currentTab && VALID_GLOBAL_TABS.includes(currentTab)) {
      setActiveTab(currentTab);
    }
  }, [searchParams]);

  const switchTab = (tab: GlobalSettingsTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.pushState({}, '', url.toString());
    }
  };

  // Profile Form Data
  const [formData, setFormData] = useState({
    name: '',
    legal_name: '',
    tax_id: '',
    currency: 'USD',
    timezone: 'Asia/Phnom_Penh',
    phone: '',
    email: '',
    address: '',
    country: 'KH',
    logo_url: '',
    tax_enabled: false,
    tax_rate: 10,
    tax_calculation_mode: 'exclusive' as 'exclusive' | 'inclusive',
    tax_label: 'VAT',
  });

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [useUrlInput, setUseUrlInput] = useState(false);

  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadDynamicSettings() {
      try {
        const authUser = getAuthUser();
        const fallbackOrgName =
          (typeof window !== 'undefined'
            ? localStorage.getItem('active_org') || localStorage.getItem('cb_active_org_name')
            : '') ||
          authUser?.tenant_name ||
          authUser?.company_name ||
          '';

        const storedLogo =
          (typeof window !== 'undefined' ? localStorage.getItem('cb_active_org_logo') : null) ||
          authUser?.tenant_logo_url ||
          authUser?.logo_url ||
          null;

        setFormData((prev) => ({
          ...prev,
          name: fallbackOrgName,
          legal_name: fallbackOrgName,
          email: authUser?.email || '',
          logo_url: storedLogo || '',
        }));

        if (storedLogo) {
          setLogoPreview(storedLogo);
        }

        // Check local storage for initial tax and timezone
        if (typeof window !== 'undefined') {
          const localTax = localStorage.getItem('cb_org_tax_id') || '';
          const localTz = localStorage.getItem('cb_org_timezone') || '';
          if (localTax) setFormData((prev) => ({ ...prev, tax_id: localTax }));
          if (localTz) setFormData((prev) => ({ ...prev, timezone: localTz }));
          const localTaxSettings = localStorage.getItem('cb_tenant_tax_settings');
          if (localTaxSettings) {
            try {
              const parsedTax = JSON.parse(localTaxSettings);
              setFormData((prev) => ({
                ...prev,
                tax_enabled: parsedTax.taxEnabled !== undefined ? Boolean(parsedTax.taxEnabled) : prev.tax_enabled,
                tax_rate: parsedTax.taxRate !== undefined ? Number(parsedTax.taxRate) : prev.tax_rate,
                tax_calculation_mode: parsedTax.taxCalculationMode || prev.tax_calculation_mode,
                tax_label: parsedTax.taxLabel || prev.tax_label,
              }));
            } catch {}
          }
        }

        // Fetch live workspace details from backend
        try {
          const profileRes = await getTenantProfileApi();
          if (profileRes?.success && profileRes.data) {
            const data = profileRes.data;
            setFormData((prev) => ({
              ...prev,
              name: data.name || prev.name,
              legal_name: data.legal_name || prev.legal_name || data.name || '',
              logo_url: data.logo_url || prev.logo_url || '',
              email: data.email || prev.email,
              phone: data.phone || prev.phone,
              address: data.address || prev.address,
              country: data.country || prev.country,
              currency: data.currency || prev.currency,
            }));

            if (data.logo_url) {
              setLogoPreview(data.logo_url);
              if (typeof window !== 'undefined') {
                localStorage.setItem('cb_active_org_logo', data.logo_url);
              }
            }
            if (data.name && typeof window !== 'undefined') {
              localStorage.setItem('active_org', data.name);
            }

            if (data.payment_settings) {
              const pay =
                typeof data.payment_settings === 'string'
                  ? JSON.parse(data.payment_settings)
                  : data.payment_settings;

              if (pay.tax_id) {
                setFormData((prev) => ({ ...prev, tax_id: pay.tax_id }));
                if (typeof window !== 'undefined') localStorage.setItem('cb_org_tax_id', pay.tax_id);
              }
              if (pay.tax_enabled !== undefined) {
                setFormData((prev) => ({
                  ...prev,
                  tax_enabled: Boolean(pay.tax_enabled),
                  tax_rate: pay.tax_rate !== undefined ? Number(pay.tax_rate) : prev.tax_rate,
                  tax_calculation_mode: pay.tax_calculation_mode || prev.tax_calculation_mode,
                  tax_label: pay.tax_label || prev.tax_label,
                }));
              }
              if (pay.timezone) {
                setFormData((prev) => ({ ...prev, timezone: pay.timezone }));
                if (typeof window !== 'undefined') localStorage.setItem('cb_org_timezone', pay.timezone);
              }
            }
          }
        } catch (profileErr) {
          console.warn('[Settings] Failed to fetch tenant cloud profile:', profileErr);
        }
      } catch (err) {
        console.warn('[Settings] Load dynamic settings error:', err);
      }
    }

    loadDynamicSettings();
  }, []);

  const handleSubmitProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMessage(null);

    try {
      let updatedLogoUrl = formData.logo_url;
      const currentUser = getAuthUser();
      const activeTenantId =
        currentUser?.tenant_id ||
        (typeof window !== 'undefined' ? localStorage.getItem('active_tenant_id') : null);
      const activeOrgName =
        (typeof window !== 'undefined' ? localStorage.getItem('active_org') : null) || formData.name;

      if (logoFile) {
        const payloadData = new FormData();
        payloadData.append('name', formData.name);
        if (formData.legal_name) payloadData.append('legal_name', formData.legal_name);
        if (formData.phone) payloadData.append('phone', formData.phone);
        if (formData.email) payloadData.append('email', formData.email);
        if (formData.address) payloadData.append('address', formData.address);
        if (formData.country) payloadData.append('country', formData.country);
        if (formData.currency) payloadData.append('currency', formData.currency);
        if (activeTenantId) payloadData.append('tenant_id', String(activeTenantId));
        if (activeOrgName) payloadData.append('org_name', activeOrgName);
        payloadData.append('logo', logoFile);

        const res = await updateTenantProfileApi(payloadData);
        if (res?.data?.logo_url) {
          updatedLogoUrl = res.data.logo_url;
          setLogoPreview(updatedLogoUrl);
          setFormData((prev) => ({ ...prev, logo_url: updatedLogoUrl }));
          setLogoFile(null);
        }
      } else {
        const payloadData: Record<string, unknown> = {
          name: formData.name,
          legal_name: formData.legal_name,
          logo_url: formData.logo_url,
          phone: formData.phone,
          email: formData.email,
          address: formData.address,
          country: formData.country,
          currency: formData.currency,
          ...(activeTenantId ? { tenant_id: activeTenantId } : {}),
          ...(activeOrgName ? { org_name: activeOrgName } : {}),
        };

        const res = await updateTenantProfileApi(payloadData);
        if (res?.data?.logo_url !== undefined) {
          updatedLogoUrl = res.data.logo_url || '';
          setLogoPreview(updatedLogoUrl || null);
          setFormData((prev) => ({ ...prev, logo_url: updatedLogoUrl }));
        }
      }

      if (typeof window !== 'undefined' && formData.name) {
        localStorage.setItem('active_org', formData.name);
        if (updatedLogoUrl) {
          localStorage.setItem('cb_active_org_logo', updatedLogoUrl);
        } else {
          localStorage.removeItem('cb_active_org_logo');
        }

        window.dispatchEvent(
          new CustomEvent('cb_org_changed', {
            detail: { orgName: formData.name, logoUrl: updatedLogoUrl },
          })
        );
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 4000);
    } catch (err: unknown) {
      console.error('[Settings] Error saving dynamic parameters:', err);
      setErrorMessage(
        err instanceof Error
          ? err.message
          : translateText('Failed to save organization profile. Please try again.')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRegional = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMessage(null);

    try {
      const paymentPayload = {
        tax_id: formData.tax_id,
        timezone: formData.timezone,
        tax_enabled: formData.tax_enabled,
        tax_rate: formData.tax_rate,
        tax_calculation_mode: formData.tax_calculation_mode,
        tax_label: formData.tax_label,
      };

      await updateTenantProfileApi({
        currency: formData.currency,
        country: formData.country,
        payment_settings: paymentPayload,
      });

      if (typeof window !== 'undefined') {
        localStorage.setItem('cb_org_tax_id', formData.tax_id);
        localStorage.setItem('cb_org_timezone', formData.timezone);

        const taxSettingsObj = {
          taxEnabled: formData.tax_enabled,
          taxRate: formData.tax_rate,
          taxCalculationMode: formData.tax_calculation_mode,
          taxLabel: formData.tax_label,
        };
        localStorage.setItem('cb_tenant_tax_settings', JSON.stringify(taxSettingsObj));

        const currentTermRaw = localStorage.getItem('cb_pos_terminal_settings');
        const termObj = currentTermRaw ? JSON.parse(currentTermRaw) : {};
        const updatedTermObj = { ...termObj, ...taxSettingsObj };
        localStorage.setItem('cb_pos_terminal_settings', JSON.stringify(updatedTermObj));
        window.dispatchEvent(
          new CustomEvent('cb_terminal_settings_updated', { detail: updatedTermObj })
        );
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : translateText('Failed to update regional configuration')
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full font-sans pb-16 space-y-6">
      {/* Compact Executive Header */}
      <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-brand/10 dark:bg-brand/15 blur-3xl"
        />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand to-blue-700 text-white shadow-sm shadow-brand/20 flex items-center justify-center shrink-0">
              <Settings className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-brand dark:text-blue-400">
                {translateText('Organization Workspace')}
              </p>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                {translateText('Organization Settings')}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                {translateText(
                  'Company-wide brand identity, regional currency, centralized NBC Bakong KHQR, and SMS alerts'
                )}
              </p>
            </div>
          </div>

          {formData.name && (
            <div className="inline-flex items-center gap-2 self-start sm:self-center px-3 py-1.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 shrink-0">
              <Building2 className="w-3.5 h-3.5 text-brand dark:text-blue-400 shrink-0" />
              <span className="max-w-[200px] truncate">{formData.name}</span>
            </div>
          )}
        </div>
      </div>

      {/* Main 2-Column Layout: Sub-Sidebar + Active Global Tab Content */}
      <div className="flex flex-col md:flex-row items-start gap-6 lg:gap-8">
        <SettingsSubSidebar activeTab={activeTab} onTabChange={switchTab} />

        <main className="flex-1 w-full min-w-0">
          {activeTab === 'profile' && (
            <ProfileSettingsTab
              formData={formData}
              setFormData={setFormData}
              logoPreview={logoPreview}
              setLogoPreview={setLogoPreview}
              setLogoFile={setLogoFile}
              useUrlInput={useUrlInput}
              setUseUrlInput={setUseUrlInput}
              fileInputRef={fileInputRef}
              saving={saving}
              saved={saved}
              errorMessage={errorMessage}
              onSave={handleSubmitProfile}
            />
          )}

          {activeTab === 'regional' && (
            <RegionalSettingsTab
              formData={formData}
              setFormData={setFormData}
              saving={saving}
              saved={saved}
              onSave={handleSaveRegional}
            />
          )}

          {activeTab === 'payments' && <PaymentsSettingsTab />}

          {activeTab === 'sms' && <SmsSettingsTab />}

          {activeTab === 'notifications' && <NotificationProvidersStudioTab isSuperAdmin={false} />}

          {activeTab === 'billing' && (
            <div className="space-y-6">
              <WorkspaceBillingTab />
              <WorkspaceBillingInvoicesPanel />
            </div>
          )}

          {activeTab === 'developers' && <WorkspaceDeveloperApiTab />}

          {activeTab === 'exports' && <WorkspaceDataExportTab />}

          {activeTab === 'audit' && <WorkspaceAuditTrailTab />}
        </main>
      </div>
    </div>
  );
}

function SettingsLoadingFallback() {
  const { translateText } = useTranslation();
  return (
    <div className="min-h-[400px] flex items-center justify-center p-6">
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold text-xs shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none">
        <Loader2 className="w-4 h-4 animate-spin text-brand" />
        <span>{translateText('Loading Organization Settings...')}</span>
      </div>
    </div>
  );
}

export default function OrganizationSettingsPage() {
  return (
    <Suspense fallback={<SettingsLoadingFallback />}>
      <GlobalOrganizationSettingsContent />
    </Suspense>
  );
}
