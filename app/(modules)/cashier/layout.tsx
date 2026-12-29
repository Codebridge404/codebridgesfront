/**
 * Author: Antigravity Team
 * Date: 2026-12-16
 * Task: QA-FE-P0
 */

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Lock } from 'lucide-react';
import {
  getAuthToken,
  getAuthUser,
  getPlatformBillingSubscriptionApi,
  getTenantModuleEntitlementsApi,
} from '@/lib/api';
import { canonicalModuleId } from '@/lib/modules';
import { canUserAccessModule, isOrgAdmin, isSuperAdmin } from '@/lib/rbac';

const ALLOWED_CASHIER_ROLES = new Set([
  'cashier',
  'supervisor',
  'outlet_manager',
  'organization',
  'organization_owner',
  'owner',
  'admin',
  'tenant_admin',
  'super_admin',
]);

export default function CashierLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [billingLocked, setBillingLocked] = useState(false);
  const [billingVerifyError, setBillingVerifyError] = useState(false);

  useEffect(() => {
    const user = getAuthUser();
    const token = getAuthToken();

    if (!user || !token) {
      const redirectPath = typeof window !== 'undefined' ? window.location.pathname : '/cashier/pos-terminal';
      router.replace(`/login?redirect=${encodeURIComponent(redirectPath)}`);
      return;
    }

    const slug = (user.role_slug || user.role || '').toLowerCase();
    const allowed =
      isSuperAdmin(user) ||
      isOrgAdmin(user) ||
      ALLOWED_CASHIER_ROLES.has(slug) ||
      canUserAccessModule(user, 'pos');

    if (!allowed) {
      router.replace('/launchpad');
      return;
    }

    if (isSuperAdmin(user)) {
      setAuthChecked(true);
      return;
    }

    const checkAccess = isOrgAdmin(user)
      ? getPlatformBillingSubscriptionApi()
      : getTenantModuleEntitlementsApi();

    checkAccess
      .then((res) => {
        const accessList = Array.isArray(res?.data?.module_access) ? res.data.module_access : [];
        const posAccess = accessList.find(
          (a) => canonicalModuleId(a.module_id) === canonicalModuleId('pos-management')
        );
        if (!posAccess?.unlocked) {
          if (isOrgAdmin(user)) {
            router.replace('/organization/billing/renew?module=pos-management');
            return;
          }
          setBillingLocked(true);
        }
        setAuthChecked(true);
      })
      .catch(() => {
        if (isOrgAdmin(user)) {
          router.replace('/organization/billing/renew?module=pos-management');
          return;
        }
        setBillingVerifyError(true);
        setAuthChecked(true);
      });
  }, [router]);

  if (!authChecked) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-canvas font-sans text-slate-700">
        <div className="flex items-center gap-2.5 text-xs font-bold text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-brand" />
          <span>Verifying POS Terminal Access...</span>
        </div>
      </div>
    );
  }

  if (billingLocked || billingVerifyError) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-canvas p-6 font-sans">
        <div className="bg-white dark:bg-[#111827] p-8 rounded-3xl border border-amber-200/90 dark:border-amber-500/30 shadow-lg max-w-md w-full text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-slate-50">
              {billingVerifyError ? 'Unable to Verify POS Access' : 'POS Subscription Expired'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              {billingVerifyError
                ? 'We could not verify POS workspace access right now. Please try again or contact your organization administrator.'
                : 'The POS Management subscription for this workspace has expired or has not been paid. Please ask your organization administrator to renew the subscription.'}
            </p>
          </div>
          <Link
            href="/launchpad"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold text-xs transition-colors"
          >
            Return to Launchpad
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-canvas font-sans text-slate-800 select-none">
      {children}
    </div>
  );
}
