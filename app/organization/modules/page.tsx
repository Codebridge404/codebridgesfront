/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Sparkles, ShieldCheck, Building2 } from 'lucide-react';
import { getAuthUser } from '@/lib/api';
import { getEnabledModulesForOrg, fetchAndSyncModulesForOrg } from '@/lib/modules';
import { useTranslation } from '@/components/common';
import { OrgModuleFleetCard } from '@/components/organization/dashboard/OrgModuleFleetCard';

export default function OrganizationModulesPage() {
  const { translateText } = useTranslation();
  const [orgName, setOrgName] = useState<string>('');
  const [enabledModules, setEnabledModules] = useState<string[]>([]);

  useEffect(() => {
    const authUser = getAuthUser();
    const active =
      typeof window !== 'undefined'
        ? localStorage.getItem('active_org') ||
          localStorage.getItem('cb_active_org_name') ||
          authUser?.tenant_name ||
          ''
        : authUser?.tenant_name || '';
    setOrgName(active);
    setEnabledModules(active ? getEnabledModulesForOrg(active) : []);

    if (active) {
      fetchAndSyncModulesForOrg(active)
        .then((mods) => {
          if (Array.isArray(mods)) setEnabledModules(mods);
        })
        .catch(() => {});
    }
  }, []);

  return (
    <div className="space-y-5 w-full font-sans pb-10">
      {/* Compact Executive Header */}
      <header className="relative overflow-hidden rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 px-5 py-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.12)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(59,130,246,0.14)_0%,transparent_70%)]"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand to-indigo-600 text-white shadow-md shadow-brand/20 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 tracking-tight truncate">
                  {translateText('Subscribed Modules Hub')}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80">
                  <Building2 className="w-3 h-3 text-brand dark:text-blue-400" />
                  <span suppressHydrationWarning>{orgName || translateText('Workspace')}</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 line-clamp-1">
                {translateText(
                  'Configure your enterprise workspace to run strictly the tools your team needs. Subscribe or unsubscribe to POS, Inventory, Meeting System (MMS), Accounting, HRM, or CRM independently.'
                )}
              </p>
            </div>
          </div>

          {/* Live Quota Status Pill */}
          <div className="flex flex-wrap items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shrink-0 self-start lg:self-auto">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {translateText('Multi-Tenant Quota Verified')}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-brand/10 dark:bg-brand/20 text-brand dark:text-blue-400 text-[10px] font-black tabular-nums">
              <ShieldCheck className="w-3 h-3" />
              <span>
                {enabledModules.length} {translateText('Active Cloud Services')}
              </span>
            </span>
          </div>
        </div>
      </header>

      {/* Module Fleet Card */}
      <OrgModuleFleetCard
        orgName={orgName}
        enabledModules={enabledModules}
        onModulesUpdated={(updated) => setEnabledModules(updated)}
      />
    </div>
  );
}
