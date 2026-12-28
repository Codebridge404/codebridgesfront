/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { Building2, UserPlus, ShieldCheck, RefreshCw, Crown } from 'lucide-react';
import { getAuthUser, getOutletsApi, getUsersApi, getRoleDisplayName } from '@/lib/api';
import { getEnabledModulesForOrg, fetchAndSyncModulesForOrg } from '@/lib/modules';
import { AppIcons } from '@/components/ui/icons';
import {
  OrgKpiSummary,
  OrgModuleFleetCard,
  OrgOutletsPreview,
  OrgStaffPreview,
  OrgSetupGuideCard,
} from '@/components/organization/dashboard';
import { WorkspaceStaffModal } from '@/components/launchpad/WorkspaceStaffModal';
import { useTranslation } from '@/components/common';

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function OrganizationDashboard() {
  const { translateText } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [user, setUser] = useState<any>(null);
  const [orgName, setOrgName] = useState<string>('My Organization');
  const [outlets, setOutlets] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [enabledModules, setEnabledModules] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);

  const loadOrgData = async () => {
    const authUser = getAuthUser();
    setUser(authUser);

    const activeOrg =
      (typeof window !== 'undefined'
        ? localStorage.getItem('active_org') ||
          localStorage.getItem('cb_active_org_name') ||
          authUser?.tenant_name ||
          authUser?.company_name
        : authUser?.tenant_name) ||
      (authUser?.role === 'super_admin' ? 'CodeBridges Platform Hub' : '');

    setOrgName(activeOrg);
    setEnabledModules(activeOrg ? getEnabledModulesForOrg(activeOrg) : []);

    try {
      setLoading(true);
      const [outletsRes, usersRes, cloudModules] = await Promise.allSettled([
        getOutletsApi(),
        getUsersApi('all', undefined, 'staff'),
        fetchAndSyncModulesForOrg(activeOrg),
      ]);

      if (outletsRes.status === 'fulfilled') {
        const d = outletsRes.value?.data ?? outletsRes.value;
        setOutlets(Array.isArray(d) ? d : []);
      }
      if (usersRes.status === 'fulfilled') {
        const d = usersRes.value?.data ?? usersRes.value;
        setStaff(Array.isArray(d) ? d : []);
      }
      if (cloudModules.status === 'fulfilled' && Array.isArray(cloudModules.value)) {
        setEnabledModules(cloudModules.value);
      }
    } catch (err) {
      console.warn('Could not load organization data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrgData();

    const handleOrgChange = () => loadOrgData();
    const handleModulesChange = () => {
      const active = localStorage.getItem('active_org') || orgName;
      setEnabledModules(getEnabledModulesForOrg(active));
    };

    window.addEventListener('cb_org_changed', handleOrgChange);
    window.addEventListener('cb_modules_changed', handleModulesChange);
    return () => {
      window.removeEventListener('cb_org_changed', handleOrgChange);
      window.removeEventListener('cb_modules_changed', handleModulesChange);
    };
  }, []);

  const roleTitle = getRoleDisplayName(user || 'organization', orgName);
  const planName =
    user?.subscription?.plan?.name ||
    user?.plan_tier ||
    user?.plan ||
    (user?.role === 'super_admin' ? 'Platform Core Hub' : 'Enterprise Workspace');

  return (
    <div className="space-y-4 w-full font-sans pb-8 text-slate-900 dark:text-slate-100">
      {/* 1. Compact Executive Header Card */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: SMOOTH_EASE }}
        className="relative overflow-hidden rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 px-5 py-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col xl:flex-row xl:items-center justify-between gap-4 select-none"
      >
        {/* Subtle Radial Ambient Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 right-12 w-56 h-56 rounded-full bg-brand/[0.06] dark:bg-brand/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-10 w-48 h-48 rounded-full bg-indigo-500/[0.05] dark:bg-indigo-500/10 blur-3xl"
        />

        <div className="flex items-center gap-3.5 min-w-0 relative z-10">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand to-indigo-600 text-white shadow-md shadow-brand/20 flex items-center justify-center shrink-0">
            <AppIcons.Organization className="w-5 h-5" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
                {translateText('Executive Dashboard')}
              </h1>
              {orgName && (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-subtle dark:bg-brand/20 text-brand dark:text-blue-300 border border-brand/20 dark:border-brand/30 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 shrink-0" />
                  <span className="truncate max-w-[200px]">
                    {orgName} &bull; {roleTitle}
                  </span>
                </span>
              )}
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-500/30 inline-flex items-center gap-1">
                <Crown className="w-3 h-3 shrink-0" />
                <span>{translateText(planName)}</span>
              </span>
              <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-0.5 rounded-full border border-emerald-200/80 dark:border-emerald-500/30 inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {translateText('Live Tenancy')}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
              {translateText(
                'Centralized workspace operations hub. Manage store branches, staff roles, and independent business modules.'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 relative z-10">
          <button
            type="button"
            onClick={() => loadOrgData()}
            disabled={loading}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] disabled:opacity-60"
            title={translateText('Refresh live workspace data')}
          >
            <RefreshCw className={`w-3.5 h-3.5 text-brand ${loading ? 'animate-spin' : ''}`} />
            <span>{translateText('Refresh')}</span>
          </button>
          <Link
            href="/organization/outlets"
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
          >
            <Building2 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span>{translateText('Store Outlets')}</span>
          </Link>
          <button
            type="button"
            onClick={() => setIsStaffModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold text-xs shadow-sm shadow-brand/25 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{translateText('Manage Staff')}</span>
          </button>
        </div>
      </motion.div>

      {/* 2. Compact Workspace KPI Cards */}
      <OrgKpiSummary
        outletsCount={outlets.length}
        staffCount={staff.length}
        activeModulesCount={enabledModules.length}
        planName={planName}
        loading={loading}
      />

      {/* 3. Getting Started / Business Setup Roadmap Guide */}
      <OrgSetupGuideCard
        outletsCount={outlets.length}
        staffCount={staff.length}
        activeModulesCount={enabledModules.length}
        onOpenManageStaff={() => setIsStaffModalOpen(true)}
      />

      {/* 4. Independent Business Suites Fleet (Subscribed Modules Hub) */}
      <div id="business-suites">
        <OrgModuleFleetCard
          orgName={orgName}
          enabledModules={enabledModules}
          onModulesUpdated={(updated) => setEnabledModules(updated)}
        />
      </div>

      {/* 5. Split Overview: Store Outlets & Staff Roster */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <OrgOutletsPreview outlets={outlets} loading={loading} />
        <OrgStaffPreview
          staff={staff}
          loading={loading}
          onOpenManageStaff={() => setIsStaffModalOpen(true)}
        />
      </div>

      {/* Reusable Workspace Staff Modal */}
      <WorkspaceStaffModal
        isOpen={isStaffModalOpen}
        onClose={() => setIsStaffModalOpen(false)}
        activeOrgName={orgName}
        isHrmEnabled={enabledModules.includes('hrm')}
        onStaffUpdated={loadOrgData}
      />
    </div>
  );
}

export default OrganizationDashboard;
