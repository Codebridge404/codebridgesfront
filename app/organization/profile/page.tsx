/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { getAuthUser, getRoleDisplayName } from '@/lib/api';
import { UserProfileView } from '@/components/profile/UserProfileView';
import { OrgCustomDomainsPanel } from '@/components/organization/suite/OrgCustomDomainsPanel';
import { useTranslation } from '@/components/common';
import { Loader2, UserCheck, Mail, ChevronRight } from 'lucide-react';

export default function OrganizationProfilePage() {
  const [user, setUser] = useState<any>(null);
  const { translateText } = useTranslation();

  useEffect(() => {
    const currentUser = getAuthUser();
    setUser(currentUser);

    const handleUserUpdate = (e: any) => {
      const updated = e?.detail?.user || getAuthUser();
      if (updated) setUser(updated);
    };

    window.addEventListener('cb_user_updated', handleUserUpdate);
    return () => window.removeEventListener('cb_user_updated', handleUserUpdate);
  }, []);

  if (!user) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin text-brand" />
        <span className="text-xs font-semibold">
          {translateText('Loading organization profile...')}
        </span>
      </div>
    );
  }

  const roleLabel = getRoleDisplayName(user, user?.tenant_name || user?.company_name);

  return (
    <div className="flex flex-col gap-4 w-full font-sans pb-10">
      {/* Compact Executive Header */}
      <header className="shrink-0 relative overflow-hidden rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 px-5 py-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.12)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(59,130,246,0.14)_0%,transparent_70%)]"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand to-indigo-600 text-white shadow-md shadow-brand/20 flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 dark:text-slate-500 mb-0.5">
                <span>{translateText('Admin')}</span>
                <ChevronRight className="w-3 h-3" />
                <span className="text-brand dark:text-blue-400">
                  {translateText('My Organization Profile')}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 tracking-tight truncate">
                {translateText('My Organization Profile')}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 line-clamp-1">
                {translateText(
                  'Manage your organization administrator credentials, security keys, custom domains, and active device sessions'
                )}
              </p>
            </div>
          </div>

          {/* Live Identity Status Pill */}
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shrink-0 self-start lg:self-auto max-w-full">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-brand/10 dark:bg-brand/20 text-brand dark:text-blue-400 text-[10px] font-black uppercase tracking-wider shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {roleLabel}
            </span>
            {user?.email && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 truncate">
                <Mail className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                <span className="truncate">{user.email}</span>
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Pinned Profile Workspace */}
      <div className="flex-1 min-h-0 flex flex-col">
        <UserProfileView user={user} pinnedLayout />
      </div>

      {/* Organization Custom Domains */}
      <OrgCustomDomainsPanel />
    </div>
  );
}
