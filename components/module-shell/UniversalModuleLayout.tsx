/**
 * Author: Antigravity Team
 * Date: 2026-12-16
 * Task: QA-FE-P0
 */

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Lock, ShieldAlert } from 'lucide-react';
import { ModuleSuiteHeader } from './ModuleSuiteHeader';
import { UniversalModuleSidebar, NavSection } from './UniversalModuleSidebar';
import { ImpersonationBanner, PlatformAnnouncementBanner, CreateOrgCalloutBanner } from '@/components/ui';
import { getAuthUser, getAuthToken, isModuleEnabledForOrg, enableModuleForOrg, getModuleDefaultLogo } from '@/lib/api';
import { isEmployee, canUserAccessModule, canUserManageModules } from '@/lib/rbac';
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
  const [isEnabled, setIsEnabled] = useState<boolean>(true);
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [showPosProfileModal, setShowPosProfileModal] = useState<boolean>(false);
  const router = useRouter();
  const confirm = useConfirm();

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

    const handleOrgChange = (e: any) => {
      const newOrg = e.detail?.orgName || localStorage.getItem('active_org') || '';
      setActiveOrg(newOrg);
      setIsEnabled(checkModuleEnabled(newOrg));
    };

    const handleModulesChange = () => {
      const currentOrg = localStorage.getItem('active_org') || org;
      setIsEnabled(checkModuleEnabled(currentOrg));
    };

    window.addEventListener('cb_org_changed', handleOrgChange);
    window.addEventListener('cb_modules_changed', handleModulesChange);

    return () => {
      window.removeEventListener('cb_org_changed', handleOrgChange);
      window.removeEventListener('cb_modules_changed', handleModulesChange);
    };
  }, [router, currentModuleId]);

  if (!authChecked) {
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
    </div>
  );
}
