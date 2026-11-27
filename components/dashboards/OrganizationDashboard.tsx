'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Building2, UserPlus, Sparkles, ExternalLink, ShieldCheck, RefreshCw } from 'lucide-react';
import { getAuthUser, getOutletsApi, getUsersApi, getRoleDisplayName } from '@/lib/api';
import { getEnabledModulesForOrg, fetchAndSyncModulesForOrg } from '@/lib/modules';
import { AppIcons } from '@/components/ui/icons';
import { cardStyles, badgeStyles, buttonStyles, typography } from '@/lib/theme';
import {
  OrgKpiSummary,
  OrgModuleFleetCard,
  OrgOutletsPreview,
  OrgStaffPreview,
  OrgSetupGuideCard,
} from '@/components/organization/dashboard';
import { WorkspaceStaffModal } from '@/components/launchpad/WorkspaceStaffModal';
import { useTranslation } from '@/components/common';

export function OrganizationDashboard() {
  const { translateText } = useTranslation();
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
        : authUser?.tenant_name) || (authUser?.role === 'super_admin' ? 'CodeBridges Platform Hub' : '');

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
    <div className="space-y-3 w-full font-sans pb-6 text-slate-900">
      {/* 1. Transparent Glassmorphic Organization Identity Hero Card */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-6 shadow-xs hover:border-slate-300/80 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden select-none">
        {/* Soft Ambient Blur Glows */}
        <div className="pointer-events-none absolute -top-12 -right-12 w-64 h-64 bg-brand/10 rounded-full blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl" />

        <div className="flex items-center gap-3.5 relative z-10">
          <div className="w-12 h-12 rounded-2xl bg-brand-subtle text-brand border border-brand-border/60 flex items-center justify-center shrink-0 shadow-2xs">
            <AppIcons.Organization className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {translateText('Executive Dashboard')}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-brand-subtle text-brand border border-brand/20 inline-flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-brand" />
                {orgName} &bull; {roleTitle}
              </span>
              <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/80 inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {translateText('Live Tenancy')}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              {translateText(
                'Centralized workspace operations hub. Manage store branches, staff roles, and independent business modules.'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 relative z-10">
          <button
            type="button"
            onClick={() => loadOrgData()}
            disabled={loading}
            className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 font-bold text-xs shadow-2xs transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] disabled:opacity-60"
            title={translateText('Refresh live workspace data')}
          >
            <RefreshCw className={`w-3.5 h-3.5 text-brand ${loading ? 'animate-spin' : ''}`} />
            <span>{translateText('Refresh')}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsStaffModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold text-xs shadow-md shadow-brand/25 transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
          >
            <UserPlus className="w-4 h-4" />
            <span>{translateText('Manage Staff')}</span>
          </button>
          <Link
            href="/organization/outlets"
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 font-bold text-xs shadow-2xs transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
          >
            <Building2 className="w-4 h-4 text-slate-500" />
            <span>{translateText('Store Outlets')}</span>
          </Link>
        </div>
      </div>

      {/* 2. Workspace KPI Cards (Transparent Super-Admin Glass Design) */}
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

      {/* 4. Independent Business Suites Fleet (Subscribed Modules Hub - Kept Unchanged) */}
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
