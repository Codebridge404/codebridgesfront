'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslation } from '@/components/common/LanguageContext';
import { useResizableSidebar, SidebarResizeHandle } from '@/components/common';
import {
  LayoutDashboard,
  Users,
  Clock,
  Calendar,
  DollarSign,
  FileText,
  BarChart3,
  ShieldCheck,
  Settings,
  Building2,
  RefreshCw,
  LucideIcon,
} from 'lucide-react';
import { getEmployeesApi } from '@/lib/api';
import { SYSTEM_VERSION_DISPLAY } from '@/lib/version';

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string | number;
  badgeColor?: string;
}

interface NavSection {
  title?: string;
  items: NavItem[];
}

interface HrmSidebarProps {
  sidebarOpen: boolean;
  onToggleSidebar?: () => void;
}

function HrmSidebarContent({ sidebarOpen = true }: { sidebarOpen?: boolean }) {
  const pathname = usePathname();
  const { translateText } = useTranslation();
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

  const sections: NavSection[] = [
    {
      items: [
        { label: 'HR Dashboard', href: '/hrm/dashboard', icon: LayoutDashboard },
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
    <div className="flex flex-col h-full">
      {/* Navigation Sections */}
      <div className={`p-2.5 ${sidebarOpen ? 'space-y-4' : 'space-y-3'} flex-1 overflow-y-auto overflow-x-hidden`}>
        {sections.map((section, sIdx) => (
          <div key={sIdx} className="space-y-1">
            {section.title && (
              sidebarOpen ? (
                <div className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5 truncate">
                  {translateText(section.title)}
                </div>
              ) : (
                <div className="h-px bg-slate-200/60 my-2 mx-1" />
              )
            )}
            {section.items.map((item) => {
              const isActive = pathname === item.href || (item.href === '/hrm/dashboard' && pathname === '/hrm');
              const Icon = item.icon;
              const translatedLabel = translateText(item.label);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={!sidebarOpen ? translatedLabel : undefined}
                  className={`flex items-center ${
                    sidebarOpen ? 'justify-between px-3' : 'justify-center px-0 w-11 h-10 mx-auto'
                  } py-2 rounded-xl text-xs font-bold transition-colors ${
                    isActive
                      ? 'bg-brand text-white shadow-sm shadow-brand/25'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className={`flex items-center ${sidebarOpen ? 'gap-2.5 min-w-0' : 'justify-center'}`}>
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    {sidebarOpen && <span className="truncate">{translatedLabel}</span>}
                  </div>
                  {sidebarOpen && item.badge !== undefined && (
                    <span
                      className={`text-[10px] font-black px-1.5 py-0.2 rounded-full shrink-0 ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : item.badgeColor || 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {typeof item.badge === 'string' ? translateText(item.badge) : item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-slate-200/80 bg-transparent text-[11px] text-slate-400 flex items-center justify-between shrink-0">
        {sidebarOpen ? (
          <>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-semibold truncate text-slate-500">HRM Suite</span>
              <span className="text-[10px] font-bold text-slate-400 px-1.5 py-0.5 rounded bg-slate-200/60 shrink-0">
                {SYSTEM_VERSION_DISPLAY}
              </span>
            </div>
            <Link
              href="/organization/dashboard"
              className="text-[11px] font-bold text-slate-500 hover:text-brand flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
              title="Return to Organization Dashboard"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Workspace</span>
            </Link>
          </>
        ) : (
          <Link
            href="/organization/dashboard"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:text-brand hover:bg-slate-100 transition-colors mx-auto"
            title="Return to Organization Dashboard"
          >
            <Building2 className="w-4 h-4" />
          </Link>
        )}
      </div>
    </div>
  );
}

export function HrmSidebar({ sidebarOpen = true }: HrmSidebarProps) {
  const { isDragging, sidebarStyle, handleMouseDown, resetWidth } = useResizableSidebar(sidebarOpen);

  return (
    <aside
      style={sidebarStyle}
      className={`relative h-full bg-transparent border-r border-slate-200/80 flex flex-col shrink-0 select-none z-20 overflow-hidden ${
        isDragging ? 'transition-none' : 'transition-all duration-300'
      }`}
    >
      <Suspense
        fallback={
          <div className="p-4 text-xs text-slate-400 flex items-center gap-2">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-brand" />
            <span>Loading navigation...</span>
          </div>
        }
      >
        <HrmSidebarContent sidebarOpen={sidebarOpen} />
      </Suspense>
      <SidebarResizeHandle
        sidebarOpen={sidebarOpen}
        isDragging={isDragging}
        onMouseDown={handleMouseDown}
        onDoubleClick={resetWidth}
      />
    </aside>
  );
}
