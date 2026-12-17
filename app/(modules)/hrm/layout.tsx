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
import { getEmployeesApi } from '@/lib/api';

export default function HrmLayout({ children }: { children: React.ReactNode }) {
  const [employeeCount, setEmployeeCount] = useState<number | null>(null);

  useEffect(() => {
    async function loadEmployeeCount() {
      try {
        const res = await getEmployeesApi();
        const list = Array.isArray(res?.data) ? res.data : res?.data?.data || [];
        setEmployeeCount(list.length);
      } catch {
        setEmployeeCount(0);
      }
    }
    loadEmployeeCount();
  }, []);

  const sections = [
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
            ? { badge: String(employeeCount), badgeColor: 'bg-purple-100 text-purple-700 font-bold' }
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

