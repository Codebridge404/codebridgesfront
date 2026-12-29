/**
 * Author: Antigravity Team
 * Date: 2026-12-16
 * Task: QA-FE-P1
 */

'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Monitor } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { UniversalModuleLayout } from '@/components/module-shell';
import {
  getAuthToken,
  getAuthUser,
  getPlatformBillingSubscriptionApi,
  getTenantModuleEntitlementsApi,
} from '@/lib/api';
import { canonicalModuleId } from '@/lib/modules';
import { canUserAccessModule, isOrgAdmin, isSuperAdmin } from '@/lib/rbac';
import { POSSidebar } from '@/components/sidebars/POSSidebar';

export default function PosLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [standaloneChecked, setStandaloneChecked] = useState(false);

  // Dedicated operational displays (POS Terminal, Customer Display CFD, Kitchen Display KDS)
  // are standalone full-screen interfaces without the outer suite header or module sidebar.
  const isStandalone =
    pathname === '/pos/pos-terminal' ||
    pathname.startsWith('/pos/pos-terminal/') ||
    pathname === '/pos/customer-display' ||
    pathname.startsWith('/pos/customer-display/') ||
    pathname === '/pos/kitchen-display' ||
    pathname.startsWith('/pos/kitchen-display/');

  useEffect(() => {
    const authUser = getAuthUser();
    const token = getAuthToken();

    if (!authUser || !token) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname || '/pos/dashboard')}`);
      return;
    }

    const isAllowedForCashier =
      pathname === '/pos/pos-terminal' ||
      pathname.startsWith('/pos/pos-terminal/') ||
      pathname === '/pos/customer-display' ||
      pathname.startsWith('/pos/customer-display/');

    if (authUser?.role === 'cashier' && !isAllowedForCashier) {
      router.replace('/cashier/pos-terminal');
      return;
    }

    if (isStandalone) {
      const hasPosAccess = isSuperAdmin(authUser) || isOrgAdmin(authUser) || canUserAccessModule(authUser, 'pos');
      if (!hasPosAccess) {
        router.replace('/launchpad');
        return;
      }

      if (!isSuperAdmin(authUser)) {
        const checkAccess = isOrgAdmin(authUser)
          ? getPlatformBillingSubscriptionApi()
          : getTenantModuleEntitlementsApi();

        checkAccess
          .then((res) => {
            const accessList = Array.isArray(res?.data?.module_access) ? res.data.module_access : [];
            const posAccess = accessList.find(
              (a) => canonicalModuleId(a.module_id) === canonicalModuleId('pos-management')
            );
            if (!posAccess?.unlocked) {
              router.replace('/organization/billing/renew?module=pos-management');
              return;
            }
            setStandaloneChecked(true);
          })
          .catch(() => {
            router.replace('/organization/billing/renew?module=pos-management');
          });
        return;
      }

      setStandaloneChecked(true);
    }
  }, [pathname, router, isStandalone]);

  if (isStandalone) {
    if (!standaloneChecked) {
      return (
        <div className="h-screen w-screen flex items-center justify-center bg-canvas font-sans text-slate-700">
          <div className="flex items-center gap-2.5 text-xs font-bold text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-brand" />
            <span>Verifying POS Terminal Access...</span>
          </div>
        </div>
      );
    }
    return <>{children}</>;
  }

  return (
    <UniversalModuleLayout
      currentModuleId="pos"
      moduleTitle="POS Management"
      moduleIcon={Monitor}
      moduleBadge="CORE"
      moduleBadgeColor="bg-brand-subtle text-brand border border-brand-border/40"
      customSidebar={({ sidebarOpen, onToggleSidebar }) => (
        <POSSidebar
          sidebarOpen={sidebarOpen}
          onToggleSidebar={onToggleSidebar}
        />
      )}
      mainClassName="p-1 sm:p-1.5 lg:p-2 h-full flex flex-col overflow-hidden"
    >
      {children}
    </UniversalModuleLayout>
  );
}
