/**
 * Author: Antigravity Team
 * Date: 2026-12-21
 * Task: UX-SIMPLIFY-PHASE-2 - Calm My Apps vs Manage Apps Launchpad experience
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Store } from 'lucide-react';
import { AppHeader } from '@/components/header/AppHeader';
import { LaunchpadActiveModules } from './LaunchpadActiveModules';
import { LaunchpadCatalogGrid } from './LaunchpadCatalogGrid';
import { SubscriptionHubModal, CreateOrgCalloutBanner } from '@/components/ui';
import { CreateOrgModal } from '@/components/tenant/CreateOrgModal';
import { useConfirm, useToast, useTranslation } from '@/components/common';
import {
  getAuthToken, getAuthUser, clearAuthToken, logoutApi,
  getUsersApi, getEnabledModulesForOrg, fetchAndSyncModulesForOrg,
  enableModuleForOrg, disableModuleForOrg, enableModuleForOrgAsync, disableModuleForOrgAsync, canonicalModuleId,
  getRoleDisplayName, getActiveShiftApi, getModuleDefaultLogo,
  getTenantProfileApi,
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
import { isEmployee, canUserAccessModule, canUserManageModules } from '@/lib/rbac';
import { CatalogModule } from './types';

export function CodeBridgesOnboardingLaunchpad() {
  const confirm = useConfirm();
  const toast = useToast();
  const { language, translateText } = useTranslation();
  const [mounted, setMounted] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<any | null>(null);
  const [activeOrg, setActiveOrg] = useState<string>('');
  const [enabledModules, setEnabledModules] = useState<string[]>([]);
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
        isCore: r.id === 'bill-subscription' || (Boolean(r.is_core) && r.id !== 'pos-management' && r.id !== 'inventory-suite'),
      }));
      setCatalogModules(mapped);
    } catch {
      setCatalogModules([]);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const refreshEnabledModules = async (org: string) => {
    if (!org || org === 'No Organization Yet! Please Create') {
      setEnabledModules([]);
      return;
    }
    const cached = getEnabledModulesForOrg(org);
    setEnabledModules(cached);
    try {
      const cloud = await fetchAndSyncModulesForOrg(org);
      if (Array.isArray(cloud)) setEnabledModules(cloud);
    } catch {}
  };

  const syncUserState = () => {
    const token = getAuthToken();
    const currentUser = getAuthUser();
    setIsAuthenticated(!!token);
    setUser(currentUser);
    if (typeof window !== 'undefined') {
      if (currentUser && (currentUser.tenant_id || currentUser.tenant_name || currentUser.company_name || currentUser.tenant?.name)) {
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
            getTenantProfileApi().then((res) => {
              if (res?.data?.name) {
                setActiveOrg(res.data.name);
                localStorage.setItem('active_org', res.data.name);
                refreshEnabledModules(res.data.name);
              }
            }).catch(() => {});
          }
        }
      } else {
        setActiveOrg('');
        setEnabledModules([]);
        localStorage.removeItem('active_org');
      }
    }
  };

  useEffect(() => {
    setMounted(true);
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
  }, [loadCatalog]);

  const handleOrgCreated = async (newOrg: { id: string | number; name: string; type: 'Personal' | 'Company' }) => {
    setShowCreateOrgModal(false);
    toast.success(`Organization "${newOrg.name}" registered successfully!`);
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
  };

  const handleLogout = async () => {
    try { await logoutApi(); } catch {}
    clearAuthToken();
    setIsAuthenticated(false);
    setUser(null);
    setActiveOrg('');
    setEnabledModules([]);
  };

  const executeToggleModule = async (moduleId: string, enable: boolean, posProfile?: PosBusinessTypeId) => {
    const targetMod = catalogModules.find((m) => m.id === moduleId);
    if (moduleId === 'bill-subscription' || (targetMod?.isCore && moduleId !== 'pos-management' && moduleId !== 'inventory-suite')) {
      toast.info(`${targetMod?.name || 'This module'} is a built-in Core Platform Utility and cannot be deactivated.`);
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
            ? `${modName} activated with ${profile.shortTitle} profile for ${activeOrg}!`
            : `${modName} activated for ${activeOrg}!`
        );
      } else {
        updated = await disableModuleForOrgAsync(activeOrg, moduleId);
        toast.info(`${modName} deactivated.`);
      }
      setEnabledModules(updated);
    } catch {
      toast.error('Failed to update module state in cloud database.');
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
      toast.warning('Please select or create an organization first.');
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
  const hasOrgOrSuperAdmin = Boolean(
    user && (user.tenant_id || user.role === 'super_admin')
  );

  const isModuleEnabled = (modId: string) => {
    if (!isAuthenticated || !user) return false;
    // Platform Super Admin without an active organization context has global access
    if (user.role === 'super_admin' && !activeOrg) return true;
    const targetCanonical = canonicalModuleId(modId);
    if (!targetCanonical) return false;
    if (targetCanonical === 'bill-subscription') return hasOrgOrSuperAdmin;
    const canonicalEnabled = enabledModules.map(canonicalModuleId);
    return canonicalEnabled.includes(targetCanonical);
  };

  const displayOrgName = user
    ? (user?.role === 'super_admin'
        ? 'CodeBridges Platform Core'
        : (activeOrg && activeOrg !== 'No Organization Yet! Please Create'
            ? activeOrg
            : user?.tenant_name || (user?.name ? `${user.name}'s Workspace` : 'CodeBridges Workspace')))
    : '';

  const userIsEmployee = isEmployee(user);

  const activeRunningModules = (!isAuthenticated || !user || !hasOrgOrSuperAdmin)
    ? []
    : catalogModules.filter((m) => {
        if (userIsEmployee) {
          // Employees cannot see bill-subscription
          if (m.id === 'bill-subscription') return false;
          // Must be assigned to staff AND enabled in organization
          return canUserAccessModule(user, m.id, enabledModules) && isModuleEnabled(m.id);
        }
        return (m.isCore && m.id === 'bill-subscription') || isModuleEnabled(m.id);
      });

  const visibleCatalogModules = (!isAuthenticated || !user || !hasOrgOrSuperAdmin)
    ? catalogModules.filter((m) => m.id !== 'bill-subscription')
    : catalogModules;

  return (
    <div className="relative min-h-screen bg-transparent font-sans text-slate-900 selection:bg-brand selection:text-white pb-20">
      {/* Google One-Style Subscription & Quota Hub Modal (Organization Owners & Super Admin Only) */}
      {isAuthenticated && user && !userIsEmployee && hasOrgOrSuperAdmin && (
        <SubscriptionHubModal
          isOpen={showSubscriptionModal}
          onClose={() => setShowSubscriptionModal(false)}
          user={user}
          activeOrgName={displayOrgName}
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
        {/* Clean Greeting Header + Simple View Switcher (Signed-in users only) */}
        {isAuthenticated && user && (
          <div className="pb-4 border-b border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {language === 'km'
                  ? `សួស្តី, ${user.name}`
                  : `Welcome back, ${user.name.split(' ')[0]}`}
              </h1>
              {displayOrgName && (
                <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
                  {displayOrgName}
                </p>
              )}
            </div>

            {!userIsEmployee && !isSuperAdmin && (
              <div className="inline-flex items-center p-1 rounded-xl bg-slate-100/90 border border-slate-200/80 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab('my-apps')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'my-apps'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {translateText('My Apps')} ({activeRunningModules.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('manage')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'manage'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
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
            loading={loadingCatalog}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            userRole={user?.role}
            isModuleEnabled={isModuleEnabled}
            isTogglingModule={isTogglingModule}
            onToggleModule={handleToggleModule}
            onOpenSubscriptionModal={() => setShowSubscriptionModal(true)}
          />
        )}

        {/* For guests (signed out), show available apps below */}
        {!isAuthenticated && (
          <LaunchpadCatalogGrid
            catalogModules={visibleCatalogModules}
            loading={loadingCatalog}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            userRole={user?.role}
            isModuleEnabled={isModuleEnabled}
            isTogglingModule={isTogglingModule}
            onToggleModule={handleToggleModule}
            onOpenSubscriptionModal={() => setShowSubscriptionModal(true)}
          />
        )}
      </main>
    </div>
  );
}
