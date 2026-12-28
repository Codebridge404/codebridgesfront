/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthToken, getAuthUser, logoutApi } from '@/lib/api';
import { isOrgAdmin, isSuperAdmin } from '@/lib/rbac';
import { AppHeader } from '@/components/header/AppHeader';
import { OrganizationSidebar } from '@/components/sidebars/OrganizationSidebar';
import { ImpersonationBanner, PlatformAnnouncementBanner } from '@/components/ui';
import { useTranslation } from '@/components/common';
import { Loader2 } from 'lucide-react';

export default function OrganizationLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { translateText } = useTranslation();
  const [user, setUser] = useState<any>(null);
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const currentUser = getAuthUser();
    const token = getAuthToken();
    if (!currentUser || !token) {
      const redirectPath =
        typeof window !== 'undefined' ? window.location.pathname : '/organization/dashboard';
      router.replace(`/login?redirect=${encodeURIComponent(redirectPath)}`);
      return;
    }

    // Cashiers without workspace privileges go straight to POS Terminal
    if (currentUser.role === 'cashier') {
      router.replace('/cashier/pos-terminal');
      return;
    }

    // Strictly restrict Organization Admin console to Org Admins and Super Admins
    if (!isOrgAdmin(currentUser) && !isSuperAdmin(currentUser)) {
      router.replace('/launchpad');
      return;
    }

    // Users without an active tenant organization cannot access organization workspace
    if (!currentUser.tenant_id && !isSuperAdmin(currentUser)) {
      router.replace('/launchpad');
      return;
    }

    setUser(currentUser);
    setIsAuthorized(true);
  }, [router]);

  const handleLogout = async () => {
    await logoutApi();
    router.push('/launchpad');
  };

  if (!isAuthorized) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-canvas dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 font-sans px-4">
        <div className="bg-white dark:bg-[#111827] p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col items-center gap-4 text-center max-w-sm">
          <div className="w-12 h-12 rounded-2xl bg-brand-subtle dark:bg-brand/20 text-brand flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
              {translateText('Verifying Workspace Access')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
              {translateText(
                'Synchronizing organization workspace credentials and subscribed suites.'
              )}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-canvas dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex flex-col font-sans">
      <ImpersonationBanner />
      <PlatformAnnouncementBanner />

      <AppHeader
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        user={user}
        handleLogout={handleLogout}
      />

      <div className="flex-1 flex overflow-hidden">
        <Suspense
          fallback={
            <aside className="h-full w-64 bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800" />
          }
        >
          <OrganizationSidebar sidebarOpen={sidebarOpen} userRole={user?.role} />
        </Suspense>

        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden bg-canvas dark:bg-[#0B1120] p-1 sm:p-1.5 lg:p-2">
          {children}
        </main>
      </div>
    </div>
  );
}
