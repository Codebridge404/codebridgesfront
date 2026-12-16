/**
 * Author: Antigravity Team
 * Date: 2026-12-16
 * Task: QA-FE-P0
 */

'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { getAuthToken, getAuthUser } from '@/lib/api';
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

    setAuthChecked(true);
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

  return (
    <div className="h-screen w-screen overflow-hidden bg-canvas font-sans text-slate-800 select-none">
      {children}
    </div>
  );
}
