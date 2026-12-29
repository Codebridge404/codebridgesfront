/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Launchpad UI Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Store, LayoutGrid, Building2 } from 'lucide-react';
import { AppHeader } from '@/components/header/AppHeader';
import { LaunchpadActiveModules } from './LaunchpadActiveModules';
import { LaunchpadCatalogGrid } from './LaunchpadCatalogGrid';
import { SubscriptionHubModal, CreateOrgCalloutBanner } from '@/components/ui';
import { CreateOrgModal } from '@/components/tenant/CreateOrgModal';
import { useConfirm, useToast, useTranslation } from '@/components/common';
import {
  getAuthToken,
  getAuthUser,
  clearAuthToken,
  logoutApi,
  getEnabledModulesForOrg,
  fetchAndSyncModulesForOrg,
  enableModuleForOrgAsync,
  disableModuleForOrgAsync,
  canonicalModuleId,
  getRoleDisplayName,
  getModuleDefaultLogo,
  getTenantProfileApi,
  getPlatformBillingSubscriptionApi,
  ModuleAccessItem,
} from '@/lib/api';
import { getPlatformModulesApi } from '@/lib/api/modules';
import { ICON_MAP } from '@/components/platform/modules/PlatformModuleModal';
import { PosBusinessProfileModal } from '@/components/pos/onboarding/PosBusinessProfileModal';
import {
  setPosBusinessType,
  getPosBusinessType,
  PosBusinessTypeId,
  POS_BUSINESS_PROFILES,
} from '@/lib/posBusinessProfiles';
import { isEmployee, canUserAccessModule } from '@/lib/rbac';
import { CatalogModule } from './types';

export function CodeBridgesOnboardingLaunchpad() {
  const confirm = useConfirm();
  const toast = useToast();
  const { language, translateText } = useTranslation();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<any | null>(null);
  const [activeOrg, setActiveOrg] = useState<string>('');
  const [enabledModules, setEnabledModules] = useState<string[]>([]);
  const [moduleAccess, setModuleAccess] = useState<ModuleAccessItem[]>([]);
  const [hasPendingPayment, setHasPendingPayment] = useState(false);
  const [selectedSubscribeModuleId, setSelectedSubscribeModuleId] = useState<string | null>(null);
  const [pendingSubscribeModuleId, setPendingSubscribeModuleId] = useState<string | null>(null);
  const [catalogModules, setCatalogModules] = useState<CatalogModule[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isTogglingModule, setIsTogglingModule] = useState<string | null>(null);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [showPosProfileModal, setShowPosProfileModal] = useState(false);
  const [pendingPosModuleId, setPendingPosModuleId] = useState<string | null>(null);
  const [showCreateOrgModal, setShowCreateOrgModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'my-apps' | 'manage'>('my-apps');

  const loadCatalog = useCallback(async () => {
    try {
      setLoadingCatalog(true);
      const records = await getPlatformModulesApi();
      const mapped: CatalogModule[] = records
        .filter((r) => r.is_active !== false && !['kds-kitchen', 'cfd-display', 'kds', 'cfd'].includes(r.id))
        .map((r) => ({
          id: r.id,
          name: r.name,
          monogram: r.monogram,
          category: r.category,
          description: r.description,
          bgPill: r.bg_pill || 'bg-brand-subtle text-brand',
          cardBg: r.card_bg || undefined,
          icon: ICON_MAP[r.icon] || Store,
          logoUrl: r.logo_url || undefined,
          href: r.href,
          isCore: Boolean(r.is_core),
        }));
      setCatalogModules(mapped);
    } catch {
      setCatalogModules([]);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const refreshEnabledModules = useCallback(async (org: string) => {
    if (!org || org === 'No Organization Yet! Please Create') {
      setEnabledModules([]);
      setModuleAccess([]);
      setHasPendingPayment(false);
      return;
    }
    const cached = getEnabledModulesForOrg(org);
    setEnabledModules(cached);
    try {
      const [cloud, subRes] = await Promise.allSettled([
        fetchAndSyncModulesForOrg(org),
        getPlatformBillingSubscriptionApi(),
      ]);
      if (cloud.status === 'fulfilled' && Array.isArray(cloud.value)) {
        setEnabledModules(cloud.value);
      }
      if (subRes.status === 'fulfilled' && subRes.value?.data) {
        const d = subRes.value.data;
        setModuleAccess(Array.isArray(d.module_access) ? d.module_access : []);
        const pendingPay = Array.isArray(d.payments) && d.payments.some((p) => p.status === 'pending');
        const pendingSub =
          Array.isArray(d.subscriptions) && d.subscriptions.some((s) => s.status === 'pending');
        setHasPendingPayment(pendingPay || pendingSub);
      }
    } catch {}
  }, []);

  const syncUserState = useCallback(() => {
    const token = getAuthToken();
    const currentUser = getAuthUser();
    setIsAuthenticated(!!token);
    setUser(currentUser);
    if (typeof window !== 'undefined') {
      if (
        currentUser &&
        (currentUser.tenant_id || currentUser.tenant_name || currentUser.company_name || currentUser.tenant?.name)
      ) {
        const stored =
          currentUser.tenant_name ||
          currentUser.company_name ||
          currentUser.tenant?.name ||
          localStorage.getItem('active_org') ||
          localStorage.getItem('cb_active_org_name') ||
          '';
        setActiveOrg(stored);
        if (stored && stored !== 'No Organization Yet! Please Create') {
          localStorage.setItem('active_org', stored);
          refreshEnabledModules(stored);
        } else {
          setEnabledModules([]);
          // If the user has a tenant_id but stored name is missing, dynamically resolve tenant profile
          if (currentUser.tenant_id && currentUser.tenant_id !== 1 && currentUser.tenant_id !== '1') {
            getTenantProfileApi()
              .then((res) => {
                if (res?.data?.name) {
                  setActiveOrg(res.data.name);
                  localStorage.setItem('active_org', res.data.name);
                  refreshEnabledModules(res.data.name);
                }
              })
              .catch(() => {});
          }
        }
      } else {
        setActiveOrg('');
        setEnabledModules([]);
        localStorage.removeItem('active_org');
      }
    }
  }, [refreshEnabledModules]);

  useEffect(() => {
    syncUserState();
    loadCatalog();

    const handleOrgChange = (e: any) => {
      const name = e.detail?.orgName || localStorage.getItem('active_org') || '';
      setActiveOrg(name);
      refreshEnabledModules(name);
    };

    const handleModulesChanged = (e: any) => {
      if (e.detail?.updated) setEnabledModules(e.detail.updated);
    };

    window.addEventListener('cb_org_changed', handleOrgChange);
    window.addEventListener('cb_user_updated', syncUserState);
    window.addEventListener('cb_modules_catalog_changed', loadCatalog);
    window.addEventListener('cb_modules_changed', handleModulesChanged);

    return () => {
      window.removeEventListener('cb_org_changed', handleOrgChange);
      window.removeEventListener('cb_user_updated', syncUserState);
      window.removeEventListener('cb_modules_catalog_changed', loadCatalog);
      window.removeEventListener('cb_modules_changed', handleModulesChanged);
    };
  }, [loadCatalog, refreshEnabledModules, syncUserState]);

  const handleOrgCreated = async (newOrg: { id: string | number; name: string; type: 'Personal' | 'Company' }) => {
    setShowCreateOrgModal(false);
    toast.success(
      language === 'km'
        ? `អង្គភាព "${newOrg.name}" ត្រូវបានចុះឈ្មោះដោយជោគជ័យ!`
        : `${translateText('Organization')} "${newOrg.name}" ${translateText('registered successfully!')}`
    );
    setActiveOrg(newOrg.name);
    refreshEnabledModules(newOrg.name);
    const currentUser = getAuthUser();
    if (currentUser) {
      const updatedUser = {
        ...currentUser,
        tenant_id: newOrg.id,
        tenant_name: newOrg.name,
        company_name: newOrg.name,
        role: 'organization',
      };
      setUser(updatedUser);
      localStorage.setItem('pos_user', JSON.stringify(updatedUser));
      localStorage.setItem('active_org', newOrg.name);
    }
    if (pendingSubscribeModuleId !== null) {
      setSelectedSubscribeModuleId(pendingSubscribeModuleId || null);
      setPendingSubscribeModuleId(null);
      setShowSubscriptionModal(true);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutApi();
    } catch {}
    clearAuthToken();
    setIsAuthenticated(false);
    setUser(null);
    setActiveOrg('');
    setEnabledModules([]);
  };

  const executeToggleModule = async (moduleId: string, enable: boolean, posProfile?: PosBusinessTypeId) => {
    const targetMod = catalogModules.find((m) => m.id === moduleId);
    if (Boolean(targetMod?.isCore)) {
      toast.info(
        language === 'km'
          ? `${targetMod?.name || 'ម៉ូឌុលនេះ'} គឺជាឧបករណ៍ស្នូលប្រព័ន្ធ និងមិនអាចបិទបានទេ។`
          : `${targetMod?.name || translateText('This module')} ${translateText('is a built-in Core Platform Utility and cannot be deactivated.')}`
      );
      return;
    }
    const modName = targetMod?.name || moduleId;
    const logoUrl = targetMod?.logoUrl || getModuleDefaultLogo(moduleId);
    const profile = posProfile ? POS_BUSINESS_PROFILES[posProfile] : null;

    const confirmed = await confirm.moduleToggle({
      moduleName: modName,
      enable,
      orgName: activeOrg,
      logoUrl,
      profileTitle: profile?.shortTitle,
    });
    if (!confirmed) return;

    setIsTogglingModule(moduleId);
    try {
      if (posProfile) {
        setPosBusinessType(posProfile, activeOrg);
      }
      let updated: string[];
      if (enable) {
        updated = await enableModuleForOrgAsync(activeOrg, moduleId);
        toast.success(
          profile
            ? language === 'km'
              ? `${modName} ត្រូវបានបើកដំណើរការជាមួយទម្រង់ ${profile.shortTitle} សម្រាប់ ${activeOrg}!`
              : `${modName} ${translateText('activated with')} ${profile.shortTitle} ${translateText('profile for')} ${activeOrg}!`
            : language === 'km'
            ? `${modName} ត្រូវបានបើកដំណើរការសម្រាប់ ${activeOrg}!`
            : `${modName} ${translateText('activated for')} ${activeOrg}!`
        );
      } else {
        updated = await disableModuleForOrgAsync(activeOrg, moduleId);
        toast.info(
          language === 'km'
            ? `${modName} ត្រូវបានបិទដំណើរការ។`
            : `${modName} ${translateText('deactivated.')}`
        );
      }
      setEnabledModules(updated);
    } catch (err: any) {
      if (err?.status === 403 || ['PAYMENT_REQUIRED', 'SUBSCRIPTION_EXPIRED', 'MODULE_NOT_SUBSCRIBED'].includes(err?.code)) {
        toast.warning(err?.message || translateText('Please complete payment to activate this module.'));
        setShowSubscriptionModal(true);
      } else {
        toast.error(err?.message || translateText('Failed to update module state in cloud database.'));
      }
    } finally {
      setIsTogglingModule(null);
    }
  };

  const handleConfirmPosProfile = (selectedType: PosBusinessTypeId) => {
    if (!pendingPosModuleId) return;
    const targetModuleId = pendingPosModuleId;
    setShowPosProfileModal(false);
    setPendingPosModuleId(null);
    executeToggleModule(targetModuleId, true, selectedType);
  };

  const handleToggleModule = async (moduleId: string, enable: boolean) => {
    if (!activeOrg || activeOrg === 'No Organization Yet! Please Create') {
      toast.warning(translateText('Please select or create an organization first.'));
      return;
    }

    // Intercept POS activation to choose operating profile first
    if (enable && (canonicalModuleId(moduleId) === 'pos' || moduleId.includes('pos'))) {
      setPendingPosModuleId(moduleId);
      setShowPosProfileModal(true);
      return;
    }

    await executeToggleModule(moduleId, enable);
  };

  const isSuperAdmin = user?.role === 'super_admin';
  const hasOrganization = Boolean(
    user?.tenant_id &&
      (!isSuperAdmin || (typeof window !== 'undefined' && localStorage.getItem('cb_impersonation'))) &&
      user?.tenant_id !== 1 &&
      user?.tenant_id !== '1'
  );
  const hasOrgOrSuperAdmin = Boolean(user && (user.tenant_id || user.role === 'super_admin'));

  const handleOpenSubscribeFlow = (moduleId?: string) => {
    if (!isAuthenticated) {
      toast.info(translateText('Please sign in to subscribe to a module or plan.'));
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
      return;
    }

    if (!hasOrganization && !isSuperAdmin) {
      setPendingSubscribeModuleId(moduleId ?? '');
      setShowCreateOrgModal(true);
      return;
    }

    setSelectedSubscribeModuleId(moduleId ?? null);
    setShowSubscriptionModal(true);
  };

  const isModuleEnabled = (modId: string) => {
    if (!isAuthenticated || !user) return false;
    // Platform Super Admin without an active organization context has global access
    if (user.role === 'super_admin' && !activeOrg) return true;
    const targetCanonical = canonicalModuleId(modId);
    if (!targetCanonical) return false;
    const canonicalEnabled = enabledModules.map(canonicalModuleId);
    return canonicalEnabled.includes(targetCanonical);
  };

  const displayOrgName = user
    ? user?.role === 'super_admin'
      ? 'CodeBridges Platform Core'
      : activeOrg && activeOrg !== 'No Organization Yet! Please Create'
      ? activeOrg
      : user?.tenant_name || (user?.name ? `${user.name}'s Workspace` : 'CodeBridges Workspace')
    : '';

  const userIsEmployee = isEmployee(user);

  const activeRunningModules =
    !isAuthenticated || !user || !hasOrgOrSuperAdmin
      ? []
      : catalogModules.filter((m) => {
          if (userIsEmployee) {
            // Employees cannot see bill-subscription
            if (m.id === 'bill-subscription') return false;
            // Must be assigned to staff AND enabled in organization
            return canUserAccessModule(user, m.id, enabledModules) && isModuleEnabled(m.id);
          }
          return Boolean(m.isCore) || isModuleEnabled(m.id);
        });

  const visibleCatalogModules =
    !isAuthenticated || !user || !hasOrgOrSuperAdmin
      ? catalogModules.filter((m) => m.id !== 'bill-subscription')
      : catalogModules;

  const firstName = user?.name ? String(user.name).split(' ')[0] : '';
  const roleLabel = user?.role ? getRoleDisplayName(user.role) : '';

  return (
    <div className="relative min-h-screen bg-transparent font-sans text-slate-900 dark:text-slate-100 selection:bg-brand selection:text-white pb-20">
      {/* Google One-Style Subscription & Quota Hub Modal (Organization Owners & Super Admin Only) */}
      {isAuthenticated && user && !userIsEmployee && hasOrgOrSuperAdmin && (
        <SubscriptionHubModal
          isOpen={showSubscriptionModal}
          onClose={() => {
            setShowSubscriptionModal(false);
            setSelectedSubscribeModuleId(null);
          }}
          user={user}
          activeOrgName={displayOrgName}
          initialModuleId={selectedSubscribeModuleId}
        />
      )}

      {/* Create Organization Modal */}
      {showCreateOrgModal && (
        <CreateOrgModal
          isOpen={showCreateOrgModal}
          onClose={() => setShowCreateOrgModal(false)}
          onOrgCreated={handleOrgCreated}
        />
      )}

      {/* POS Operating Profile Setup Modal */}
      <PosBusinessProfileModal
        isOpen={showPosProfileModal}
        currentType={getPosBusinessType(activeOrg)}
        orgName={activeOrg}
        onClose={() => {
          setShowPosProfileModal(false);
          setPendingPosModuleId(null);
        }}
        onConfirm={handleConfirmPosProfile}
        isActivating={isTogglingModule === pendingPosModuleId}
      />

      {/* 1. Single Unified Platform Header */}
      <AppHeader user={user} handleLogout={handleLogout} />

      {/* 2. Main Page Body */}
      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Compact Executive Header Card + Segmented View Switcher (Signed-in users only) */}
        {isAuthenticated && user && (
          <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 px-5 py-4 sm:px-6 sm:py-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div
              className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.10)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(59,130,246,0.14)_0%,transparent_70%)]"
              aria-hidden="true"
            />

            <div className="relative z-10 flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand to-indigo-600 text-white shadow-md shadow-brand/20 flex items-center justify-center shrink-0">
                <LayoutGrid className="w-5 h-5" />
              </div>

              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 tracking-tight truncate">
                  {language === 'km'
                    ? `សួស្តី, ${user.name}`
                    : `Welcome back, ${firstName}`}
                </h1>

                <div className="flex flex-wrap items-center gap-2 mt-1">
                  {displayOrgName && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                      <span className="truncate max-w-[220px] sm:max-w-xs">{displayOrgName}</span>
                    </span>
                  )}

                  {roleLabel && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-brand/10 dark:bg-brand/20 text-brand dark:text-blue-300 border border-brand/20 dark:border-brand/30">
                      {translateText(roleLabel)}
                    </span>
                  )}

                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>
                      {activeRunningModules.length} {translateText('Active')}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {!userIsEmployee && !isSuperAdmin && (
              <div className="relative z-10 inline-flex items-center p-1 rounded-xl bg-slate-100/90 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 self-start sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('my-apps')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'my-apps'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {translateText('My Apps')} ({activeRunningModules.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('manage')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'manage'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {translateText('Add / Manage Apps')}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Global Onboarding Callout Banner: Only prompt personal accounts / owners without organization */}
        {!userIsEmployee && !activeOrg && (
          <CreateOrgCalloutBanner
            user={user}
            onOpenModal={() => setShowCreateOrgModal(true)}
            onOrgCreated={handleOrgCreated}
          />
        )}

        {/* Calm Primary View: My Apps OR Add / Manage Apps */}
        {activeTab === 'my-apps' || userIsEmployee || isSuperAdmin || !isAuthenticated ? (
          <LaunchpadActiveModules
            activeModules={activeRunningModules}
            userRole={user?.role}
            user={user}
            hasOrganization={hasOrganization}
            isTogglingModule={isTogglingModule}
            onToggleModule={handleToggleModule}
            onOpenSubscriptionModal={() => setShowSubscriptionModal(true)}
          />
        ) : (
          <LaunchpadCatalogGrid
            catalogModules={visibleCatalogModules}
            moduleAccess={moduleAccess}
            hasPendingPayment={hasPendingPayment}
            loading={loadingCatalog}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            userRole={user?.role}
            isModuleEnabled={isModuleEnabled}
            isTogglingModule={isTogglingModule}
            onToggleModule={handleToggleModule}
            onOpenSubscriptionModal={handleOpenSubscribeFlow}
          />
        )}

        {/* For guests (signed out), show available apps below */}
        {!isAuthenticated && (
          <LaunchpadCatalogGrid
            catalogModules={visibleCatalogModules}
            moduleAccess={moduleAccess}
            hasPendingPayment={hasPendingPayment}
            loading={loadingCatalog}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            userRole={user?.role}
            isModuleEnabled={isModuleEnabled}
            isTogglingModule={isTogglingModule}
            onToggleModule={handleToggleModule}
            onOpenSubscriptionModal={handleOpenSubscribeFlow}
          />
        )}
      </main>
    </div>
  );
}
