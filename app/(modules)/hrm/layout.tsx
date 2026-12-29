/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  LayoutDashboard,
  Users,
  Building2,
  Clock,
  Calendar,
  DollarSign,
  FileText,
  BarChart3,
  ShieldCheck,
  UserCheck,
  Settings,
} from 'lucide-react';
import { UniversalModuleLayout } from '@/components/module-shell';
import { getAuthUser, getEmployeesApi } from '@/lib/api';
import { hasPermission, isOrgAdmin, isSuperAdmin } from '@/lib/rbac';

function canManageHrmWorkspace(user: any): boolean {
  if (!user) return false;
  if (isSuperAdmin(user) || isOrgAdmin(user)) return true;
  const slug = String(user.role_slug || user.role || '').toLowerCase();
  if (['hr', 'hr_admin', 'hr_manager', 'hrm_admin', 'hrm_manager', 'human_resources'].includes(slug)) {
    return true;
  }
  const perms = Array.isArray(user.permissions) ? user.permissions : [];
  return (
    hasPermission(user, 'hrm.manage') ||
    hasPermission(user, 'hrm.employees.view') ||
    hasPermission(user, 'hrm.employees.manage') ||
    perms.includes('hrm.*')
  );
}

export default function HrmLayout({ children }: { children: React.ReactNode }) {
  const [employeeCount, setEmployeeCount] = useState<number | null>(null);
  const [isHrmAdmin, setIsHrmAdmin] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    let requestSeq = 0;

    async function loadEmployeeCount(seq: number) {
      try {
        const res = await getEmployeesApi();
        if (cancelled || seq !== requestSeq) return;
        const list = Array.isArray(res?.data) ? res.data : res?.data?.data || [];
        setEmployeeCount(list.length);
      } catch {
        if (cancelled || seq !== requestSeq) return;
        setEmployeeCount(0);
      }
    }

    const syncAuth = () => {
      const seq = ++requestSeq;
      const user = getAuthUser();
      const adminAccess = canManageHrmWorkspace(user);
      setIsHrmAdmin(adminAccess);
      if (!adminAccess) {
        setEmployeeCount(null);
        return;
      }
      void loadEmployeeCount(seq);
    };

    syncAuth();
    window.addEventListener('cb_user_updated', syncAuth);
    return () => {
      cancelled = true;
      window.removeEventListener('cb_user_updated', syncAuth);
    };
  }, []);

  const sections = isHrmAdmin
    ? [
        {
          items: [
            { label: 'HR Dashboard', href: '/hrm/dashboard', icon: LayoutDashboard },
            { label: 'My Portal (ESS)', href: '/hrm/my-portal', icon: UserCheck },
          ],
        },
        {
          title: 'Workforce & Time Tracking',
          items: [
            {
              label: 'Employees Directory',
              href: '/hrm/employees',
              icon: Users,
              ...(employeeCount && employeeCount > 0
                ? {
                    badge: String(employeeCount),
                    badgeColor:
                      'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-bold',
                  }
                : {}),
            },
            { label: 'Departments', href: '/hrm/departments', icon: Building2 },
            { label: 'Attendance & Clock-In', href: '/hrm/attendance', icon: Clock },
            { label: 'Leave Management', href: '/hrm/leaves', icon: Calendar },
            { label: 'Payroll Studio', href: '/hrm/payroll', icon: DollarSign },
            { label: 'Documents & Contracts', href: '/hrm/documents', icon: FileText },
          ],
        },
        {
          title: 'Analytics & Compliance',
          items: [
            { label: 'HR Reports', href: '/hrm/reports', icon: BarChart3 },
            { label: 'HR Access & RBAC', href: '/hrm/access', icon: ShieldCheck },
            { label: 'Setting', href: '/hrm/settings', icon: Settings },
          ],
        },
      ]
    : [
        {
          items: [
            { label: 'My Portal (ESS)', href: '/hrm/my-portal', icon: UserCheck },
          ],
        },
        {
          title: 'Self-Service',
          items: [
            { label: 'Attendance & Clock-In', href: '/hrm/attendance', icon: Clock },
            { label: 'Leave Management', href: '/hrm/leaves', icon: Calendar },
          ],
        },
      ];

  return (
    <UniversalModuleLayout
      currentModuleId="hrm"
      moduleTitle="HR & Workforce Suite"
      moduleIcon={Briefcase}
      sidebarSections={sections}
    >
      {children}
    </UniversalModuleLayout>
  );
}

