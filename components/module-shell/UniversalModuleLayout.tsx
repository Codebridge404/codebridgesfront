/**
 * Author: Antigravity Team
 * Date: 2026-12-16
 * Task: QA-FE-P0
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CreditCard, Loader2, Lock, ShieldAlert } from 'lucide-react';
import { ModuleSuiteHeader } from './ModuleSuiteHeader';
import { UniversalModuleSidebar, NavSection } from './UniversalModuleSidebar';
import { ImpersonationBanner, PlatformAnnouncementBanner, CreateOrgCalloutBanner } from '@/components/ui';
import { SubscriptionHubModal } from '@/components/ui/SubscriptionHubModal';
import {
  getAuthUser,
  getAuthToken,
  isModuleEnabledForOrg,
  enableModuleForOrg,
  getModuleDefaultLogo,
  getPlatformBillingSubscriptionApi,
  getTenantModuleEntitlementsApi,
  ModuleAccessItem,
} from '@/lib/api';
import { canonicalModuleId, fetchAndSyncModulesForOrg } from '@/lib/modules';
import { isEmployee, isOrgAdmin, isSuperAdmin, canUserAccessModule, canUserManageModules } from '@/lib/rbac';
import { useConfirm, useTranslation } from '@/components/common';
import { PosBusinessProfileModal } from '@/components/pos/onboarding/PosBusinessProfileModal';
import {
  setPosBusinessType,
  getPosBusinessType,
  PosBusinessTypeId,
  POS_BUSINESS_PROFILES,
} from '@/lib/posBusinessProfiles';

interface UniversalModuleLayoutProps {
  currentModuleId: 'pos' | 'crm' | 'hrm' | 'accounting' | 'inventory' | 'organization' | 'meeting-management' | 'meetings' | string;
  moduleTitle: string;
  moduleIcon: any;
  moduleBadge?: string;
  moduleBadgeColor?: string;
  sidebarSections?: NavSection[];
  customSidebar?: (props: { sidebarOpen: boolean; onToggleSidebar: () => void }) => React.ReactNode;
  mainClassName?: string;
  children: React.ReactNode;
}

export function UniversalModuleLayout({
  currentModuleId,
  moduleTitle,
  moduleIcon,
  moduleBadge,
  moduleBadgeColor,
  sidebarSections,
  customSidebar,
  mainClassName,
  children,
}: UniversalModuleLayoutProps) {
  const { translateText } = useTranslation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeOrg, setActiveOrg] = useState<string>('');
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const [billingChecked, setBillingChecked] = useState<boolean>(currentModuleId === 'organization');
  const [isBillingLocked, setIsBillingLocked] = useState<boolean>(false);
  const [hasPendingPayment, setHasPendingPayment] = useState<boolean>(false);
  const [billingAccessItem, setBillingAccessItem] = useState<ModuleAccessItem | null>(null);
  const [showRenewModal, setShowRenewModal] = useState<boolean>(false);
  const [isEnabled, setIsEnabled] = useState<boolean>(true);
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [showPosProfileModal, setShowPosProfileModal] = useState<boolean>(false);
  const router = useRouter();
  const confirm = useConfirm();

  const verifyLiveBillingAccess = useCallback(
    async (userObj: any, organization: string) => {
      if (currentModuleId === 'organization' || isSuperAdmin(userObj)) {
        setIsBillingLocked(false);
        setBillingAccessItem(null);
        setBillingChecked(true);
        return;
      }

      try {
        const res = isOrgAdmin(userObj)
          ? await getPlatformBillingSubscriptionApi()
          : await getTenantModuleEntitlementsApi();
        const data = res?.data as any;
        const accessList: ModuleAccessItem[] = Array.isArray(data?.module_access) ? data.module_access : [];
        const targetCanonical = canonicalModuleId(currentModuleId);
        const match =
          accessList.find((a) => canonicalModuleId(a.module_id) === targetCanonical) ?? null;

        const pending =
          data?.subscription?.status === 'pending' ||
          (Array.isArray(data?.subscriptions) &&
            data.subscriptions.some((sub: { status?: string }) => sub.status === 'pending'));
        setHasPendingPayment(pending);
        setBillingAccessItem(match);

        // Fail-closed: if the module is in the paid matrix and not unlocked, block access
        const unlocked = match ? match.unlocked === true : false;
        setIsBillingLocked(!unlocked);
        if (unlocked && organization) {
          setIsEnabled(true);
        } else if (!unlocked) {
          setIsEnabled(false);
          if (isOrgAdmin(userObj)) {
            router.replace(`/organization/billing/renew?module=${encodeURIComponent(targetCanonical)}`);
          }
        }
      } catch {
        // Fail-closed if billing verification fails for a paid module
        setIsBillingLocked(true);
        setIsEnabled(false);
        if (isOrgAdmin(userObj)) {
          router.replace(
            `/organization/billing/renew?module=${encodeURIComponent(canonicalModuleId(currentModuleId))}`
          );
        }
      } finally {
        setBillingChecked(true);
      }
    },
    [currentModuleId, router]
  );

  const handleConfirmPosProfile = async (selectedType: PosBusinessTypeId) => {
    setShowPosProfileModal(false);
    const profile = POS_BUSINESS_PROFILES[selectedType];
    const confirmed = await confirm.moduleToggle({
      moduleName: moduleTitle,
      enable: true,
      orgName: activeOrg,
      logoUrl: getModuleDefaultLogo(currentModuleId),
      profileTitle: profile?.shortTitle || selectedType,
    });
    if (!confirmed) return;

    setPosBusinessType(selectedType, activeOrg);
    enableModuleForOrg(activeOrg, currentModuleId);
    setIsEnabled(true);
  };

  useEffect(() => {
    const user = getAuthUser();
    const token = getAuthToken();
    setCurrentUser(user);

    if (!user || !token) {
      const redirectPath = typeof window !== 'undefined' ? window.location.pathname : '/';
      router.replace(`/login?redirect=${encodeURIComponent(redirectPath)}`);
      return;
    }
    if (user?.role === 'cashier' && currentModuleId === 'pos') {
      router.replace('/cashier/pos-terminal');
      return;
    }

    // Role-Based Module Access Check for all non-privileged roles (employees, meeting_organizer, customer, etc.)
    if (!canUserAccessModule(user, currentModuleId)) {
      setIsAuthorized(false);
      setBillingChecked(true);
      setAuthChecked(true);
      return;
    }
    setIsAuthorized(true);
    setAuthChecked(true);

    const org =
      typeof window !== 'undefined'
        ? localStorage.getItem('active_org') || user?.tenant_name || user?.company_name || ''
        : user?.tenant_name || '';
    setActiveOrg(org);

    // Verify if currentModuleId is enabled for this active organization (organization workspace is always enabled)
    const checkModuleEnabled = (organization: string) => {
      if (currentModuleId === 'organization') return true;
      return isModuleEnabledForOrg(organization, currentModuleId);
    };

    setIsEnabled(checkModuleEnabled(org));
    verifyLiveBillingAccess(user, org);

    const handleOrgChange = (e: any) => {
      const newOrg = e.detail?.orgName || localStorage.getItem('active_org') || '';
      setActiveOrg(newOrg);
      setIsEnabled(checkModuleEnabled(newOrg));
      verifyLiveBillingAccess(user, newOrg);
    };

    const handleModulesChange = () => {
      const currentOrg = localStorage.getItem('active_org') || org;
      setIsEnabled(checkModuleEnabled(currentOrg));
      verifyLiveBillingAccess(user, currentOrg);
    };

    window.addEventListener('cb_org_changed', handleOrgChange);
    window.addEventListener('cb_modules_changed', handleModulesChange);

    return () => {
      window.removeEventListener('cb_org_changed', handleOrgChange);
      window.removeEventListener('cb_modules_changed', handleModulesChange);
    };
  }, [router, currentModuleId, verifyLiveBillingAccess]);

  if (!authChecked || !billingChecked) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-canvas font-sans text-slate-700 dark:text-slate-200">
        <div className="flex items-center gap-2.5 text-xs font-bold text-slate-500 dark:text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin text-brand" />
          <span>{translateText('Verifying workspace permissions...')}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-canvas flex flex-col font-sans text-slate-800 dark:text-slate-100">
      {/* 1. Impersonation & Platform Announcement Banners */}
      <ImpersonationBanner />
      <PlatformAnnouncementBanner />
      {!isEmployee(currentUser) && <CreateOrgCalloutBanner className="mx-4 mt-2" />}
      {!isBillingLocked && billingAccessItem?.status === 'past_due' && (
        <div className="mx-4 mt-2 px-4 py-2.5 rounded-2xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {translateText('Your subscription for')} {moduleTitle}{' '}
              {translateText('is past due and in its 14-day grace period.')}
              {billingAccessItem.grace_period_ends_at
                ? ` ${translateText('Access locks on')} ${new Date(
                    billingAccessItem.grace_period_ends_at
                  ).toLocaleDateString()}.`
                : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowRenewModal(true)}
            className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-[11px] cursor-pointer transition-colors"
          >
            {translateText('Pay Again / Renew Now')}
          </button>
        </div>
      )}

      {/* 2. Top Header Bar */}
      <ModuleSuiteHeader
        currentModuleId={currentModuleId}
        moduleTitle={moduleTitle}
        moduleIcon={moduleIcon}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
      />

      {/* 3. Main Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Module Sidebar */}
        {customSidebar ? (
          customSidebar({ sidebarOpen, onToggleSidebar: () => setSidebarOpen(!sidebarOpen) })
        ) : (
          <UniversalModuleSidebar
            moduleName={moduleTitle}
            moduleBadge={moduleBadge}
            moduleBadgeColor={moduleBadgeColor}
            sections={sidebarSections || []}
            sidebarOpen={sidebarOpen}
          />
        )}

        <main className={`flex-1 min-w-0 h-full flex flex-col overflow-y-auto overflow-x-hidden bg-transparent ${mainClassName || 'p-1 sm:p-1.5 lg:p-2'}`}>
          {!isAuthorized ? (
            <div className="h-full flex items-center justify-center p-6">
              <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-rose-200/90 dark:border-rose-900/60 shadow-lg max-w-md w-full text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-xs">
                  <ShieldAlert className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight">
                    {translateText('Access Restricted')}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1 leading-relaxed">
                    {translateText('Your staff account does not have permission to access the')}{' '}
                    <strong className="text-slate-800 dark:text-slate-200 font-semibold">{translateText(moduleTitle)}</strong>{' '}
                    {translateText('suite. Please contact your organization administrator to assign this module.')}
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-center">
                  <Link
                    href="/launchpad"
                    className="px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-xs transition-colors text-center cursor-pointer shadow-sm"
                  >
                    {translateText('Return to Launchpad')}
                  </Link>
                </div>
              </div>
            </div>
          ) : isBillingLocked ? (
            <div className="h-full flex items-center justify-center p-6">
              <div className="bg-white dark:bg-[#111827] p-8 rounded-3xl border border-amber-200/90 dark:border-amber-500/30 shadow-lg max-w-md w-full text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200/80 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto shadow-xs">
                  <Lock className="w-7 h-7" />
                </div>
                <div>
                  <span className="inline-block mb-2 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300">
                    {hasPendingPayment
                      ? translateText('Pending Payment')
                      : translateText('Subscription Expired / Locked')}
                  </span>
                  <h2 className="text-lg font-black text-slate-900 dark:text-slate-50 tracking-tight">
                    {moduleTitle} {translateText('Requires Active Subscription')}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1 leading-relaxed">
                    {translateText(
                      'Access to this module has been disabled because the subscription expired or has not been paid for'
                    )}{' '}
                    <strong className="text-slate-800 dark:text-slate-200 font-semibold">
                      {activeOrg || translateText('your workspace')}
                    </strong>
                    . {translateText('Complete payment to unlock access immediately.')}
                  </p>
                </div>

                <div className="pt-2 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRenewModal(true)}
                    className="w-full px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold text-xs shadow-md shadow-brand/20 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>{translateText('Pay Again / Renew Subscription')}</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/organization/billing/renew?module=${encodeURIComponent(
                        canonicalModuleId(currentModuleId)
                      )}`}
                      className="flex-1 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 font-bold text-xs transition-colors text-center"
                    >
                      {translateText('Open Renewal Page')}
                    </Link>
                    <Link
                      href="/launchpad"
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors text-center"
                    >
                      {translateText('Launchpad')}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ) : !isEnabled ? (
            <div className="h-full flex items-center justify-center p-6">
              <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-lg max-w-md w-full text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/50 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto shadow-xs">
                  <Lock className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight">
                    {translateText(moduleTitle)} {translateText('is Disabled')}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1 leading-relaxed">
                    {translateText('This module is currently deactivated for workspace')}{' '}
                    <strong className="text-slate-800 dark:text-slate-200 font-semibold">{activeOrg}</strong>.
                  </p>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row items-center gap-2.5 justify-center">
                  <Link
                    href="/launchpad"
                    className="w-full sm:w-auto px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors text-center cursor-pointer"
                  >
                    {translateText('Back to Launchpad')}
                  </Link>
                  {canUserManageModules(currentUser) && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (currentModuleId === 'pos') {
                          setShowPosProfileModal(true);
                          return;
                        }
                        const confirmed = await confirm.moduleToggle({
                          moduleName: moduleTitle,
                          enable: true,
                          orgName: activeOrg,
                          logoUrl: getModuleDefaultLogo(currentModuleId),
                        });
                        if (!confirmed) return;
                        enableModuleForOrg(activeOrg, currentModuleId);
                        setIsEnabled(true);
                      }}
                      className="w-full sm:w-auto px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold text-xs shadow-md shadow-brand/20 transition-all text-center cursor-pointer"
                    >
                      {translateText('Activate Module')}
                    </button>
                  )}
                </div>
              </div>

              <PosBusinessProfileModal
                isOpen={showPosProfileModal}
                currentType={getPosBusinessType(activeOrg)}
                orgName={activeOrg}
                onClose={() => setShowPosProfileModal(false)}
                onConfirm={handleConfirmPosProfile}
              />
            </div>
          ) : (
            <React.Suspense
              fallback={
                <div className="h-full w-full flex items-center justify-center p-8 text-xs font-bold text-slate-400">
                  {translateText('Loading module content...')}
                </div>
              }
            >
              {children}
            </React.Suspense>
          )}
        </main>
      </div>

      <SubscriptionHubModal
        isOpen={showRenewModal}
        onClose={() => {
          setShowRenewModal(false);
          verifyLiveBillingAccess(currentUser, activeOrg);
          if (activeOrg) {
            fetchAndSyncModulesForOrg(activeOrg).catch(() => {});
          }
        }}
        user={currentUser}
        activeOrgName={activeOrg}
        initialModuleId={
          currentModuleId !== 'organization' ? canonicalModuleId(currentModuleId) : null
        }
      />
    </div>
  );
}
