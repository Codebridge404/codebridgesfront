/**
 * Author: Antigravity Team
 * Date: 2026-12-27
 * Task: Platform Operator Control Plane & Internal Staff RBAC
 */

'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { getAuthUser, logoutApi, getAuthToken } from '@/lib/api';
import {
  isPlatformOperator,
  canAccessSuperAdminRoute,
  UserAuthProfile,
} from '@/lib/rbac';
import { AppHeader } from '@/components/header/AppHeader';
import { SuperAdminSidebar } from '@/components/sidebars/SuperAdminSidebar';
import { SuperAdminCommandPalette } from '@/components/super-admin/SuperAdminCommandPalette';
import { ImpersonationBanner, PlatformAnnouncementBanner } from '@/components/ui';
import { useTranslation } from '@/components/common';
import { Loader2, ShieldAlert, ArrowLeft } from 'lucide-react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { translateText } = useTranslation();
  const [user, setUser] = useState<UserAuthProfile | null>(null);
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const currentUser = getAuthUser();
    const token = getAuthToken();
    if (!currentUser || !token) {
      router.replace('/login?redirect=/super-admin/dashboard');
      return;
    }

    // Enforce strict platform isolation: Only Platform Operators can access /super-admin/*
    if (!isPlatformOperator(currentUser)) {
      if (currentUser.role === 'cashier') {
        router.replace('/cashier/pos-terminal');
      } else {
        router.replace('/launchpad');
      }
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
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-canvas dark:bg-[#0B1120] text-slate-800 dark:text-slate-100 font-sans px-4">
        <div className="bg-white dark:bg-[#111827] p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col items-center gap-4 text-center max-w-sm">
          <div className="w-12 h-12 rounded-2xl bg-brand-subtle dark:bg-brand/20 text-brand flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
              {translateText('Verifying Platform Credentials')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
              {translateText(
                'Restricting access strictly to authorized Platform Operators and Super Administrators.'
              )}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const routeAllowed = canAccessSuperAdminRoute(user, pathname || '');

  return (
    <div className="h-screen w-screen overflow-hidden bg-canvas dark:bg-[#0B1120] text-slate-800 dark:text-slate-100 flex flex-col font-sans">
      <ImpersonationBanner />
      <PlatformAnnouncementBanner />
      <SuperAdminCommandPalette />

      <AppHeader
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        user={user}
        handleLogout={handleLogout}
      />

      <div className="flex-1 flex overflow-hidden">
        <Suspense
          fallback={
            <aside className="h-full w-64 bg-transparent border-r border-slate-200/80 dark:border-slate-800" />
          }
        >
          <SuperAdminSidebar
            sidebarOpen={sidebarOpen}
            user={user}
            userRole={user?.role_slug || user?.role || 'super_admin'}
          />
        </Suspense>

        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden bg-canvas dark:bg-[#0B1120] p-1 sm:p-1.5 lg:p-2">
          {routeAllowed ? (
            children
          ) : (
            <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center p-4">
              <div className="w-full max-w-md bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_16px_rgba(15,23,42,0.06)] p-8 text-center flex flex-col items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <ShieldAlert className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300">
                    {translateText('403 Forbidden')}
                  </span>
                  <h1 className="text-lg font-black text-slate-900 dark:text-slate-50 tracking-tight">
                    {translateText('Access Restricted')}
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                    {translateText(
                      'Your current platform operator role does not include permission to access this section. Contact a Super Administrator if you need elevated access.'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => router.push('/super-admin/dashboard')}
                  className="mt-1 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-blue-600/25 transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{translateText('Back to Dashboard')}</span>
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
