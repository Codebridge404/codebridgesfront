'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getAuthToken, getAuthUser } from '@/lib/api/client';

const GUEST_ONLY_PATHS = ['/login', '/register', '/register-tenant'];

function isGuestOnlyRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return GUEST_ONLY_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function getAuthenticatedHome(user: any): string {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const redirect = params.get('redirect');
    if (
      redirect &&
      redirect.startsWith('/') &&
      !redirect.startsWith('//') &&
      !isGuestOnlyRoute(redirect.split('?')[0])
    ) {
      return redirect;
    }
  }

  if (user?.role === 'super_admin') {
    return '/super-admin/dashboard';
  }
  return '/launchpad';
}

export default function AuthGuestLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [blockingRedirect, setBlockingRedirect] = useState(false);

  useEffect(() => {
    if (!isGuestOnlyRoute(pathname)) {
      setBlockingRedirect(false);
      return;
    }

    const token = getAuthToken();
    const user = getAuthUser();

    if (token && user) {
      setBlockingRedirect(true);
      router.replace(getAuthenticatedHome(user));
    } else {
      setBlockingRedirect(false);
    }
  }, [pathname, router]);

  if (blockingRedirect) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-canvas text-xs font-bold text-slate-500">
        Redirecting to your workspace...
      </div>
    );
  }

  return <>{children}</>;
}
