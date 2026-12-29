/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useTranslation } from '@/components/common/LanguageContext';
import { useResizableSidebar, SidebarResizeHandle } from '@/components/common';
import {
  SIDEBAR_SURFACE,
  sidebarBadgeClass,
  sidebarIconClass,
  sidebarNavItemClass,
} from './sidebarStyles';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { appleSpring } from '@/lib/animations';
import {
  LayoutDashboard,
  Building2,
  Grid,
  Users,
  ShieldCheck,
  Store,
  Boxes,
  Briefcase,
  DollarSign,
  UserCheck,
  Calendar,
  Settings,
  CreditCard,
  ShoppingBag,
  ChevronDown,
  ExternalLink,
  Sparkles,
  LucideIcon,
} from 'lucide-react';
import { getAuthUser } from '@/lib/api';
import { getEnabledModulesForOrg, canonicalModuleId, fetchAndSyncModulesForOrg } from '@/lib/modules';
import { SYSTEM_VERSION_DISPLAY } from '@/lib/version';

export interface OrganizationSidebarProps {
  sidebarOpen: boolean;
  onToggleSidebar?: () => void;
  userRole?: string;
}

export interface OrgNavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  isExternal?: boolean;
}

interface OrgNavGroup {
  id: string;
  title: string;
  collapsible?: boolean;
  items: OrgNavItem[];
}

export function OrganizationSidebar({ sidebarOpen }: OrganizationSidebarProps) {
  const { translateText } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const pathname = usePathname();
  const [orgName, setOrgName] = useState<string>('');
  const [enabledModules, setEnabledModules] = useState<string[]>([]);

  const syncOrgState = () => {
    const authUser = getAuthUser();
    if (typeof window !== 'undefined') {
      if (authUser && (authUser.tenant_id || authUser.role === 'super_admin')) {
        const stored =
          localStorage.getItem('active_org') ||
          localStorage.getItem('cb_active_org_name') ||
          authUser?.tenant_name ||
          authUser?.company_name ||
          '';
        setOrgName(stored);
        setEnabledModules(stored ? getEnabledModulesForOrg(stored) : []);
        if (stored) {
          fetchAndSyncModulesForOrg(stored)
            .then((mods) => {
              if (Array.isArray(mods)) setEnabledModules(mods);
            })
            .catch(() => {});
        }
      } else {
        setOrgName('');
        setEnabledModules([]);
      }
    }
  };

  useEffect(() => {
    syncOrgState();
    const handleOrgChange = () => syncOrgState();
    const handleModulesChange = () => syncOrgState();
    window.addEventListener('cb_org_changed', handleOrgChange);
    window.addEventListener('cb_modules_changed', handleModulesChange);
    return () => {
      window.removeEventListener('cb_org_changed', handleOrgChange);
      window.removeEventListener('cb_modules_changed', handleModulesChange);
    };
  }, []);

  const rawNavGroups: OrgNavGroup[] = useMemo(() => {
    const suiteItems: OrgNavItem[] = [];
    const isModEnabled = (key: string) =>
      enabledModules.some((m) => canonicalModuleId(m) === canonicalModuleId(key));

    if (isModEnabled('pos')) suiteItems.push({ name: 'POS', href: '/pos/dashboard', icon: Store });
    if (isModEnabled('inventory')) {
      suiteItems.push({ name: 'Inventory', href: '/inventory/dashboard', icon: Boxes });
    }
    if (isModEnabled('meeting-management')) {
      suiteItems.push({ name: 'Meetings', href: '/meetings', icon: Calendar });
    }
    if (isModEnabled('hrm')) {
      suiteItems.push({ name: 'Staff & HR', href: '/hrm/dashboard', icon: Briefcase });
    }
    if (isModEnabled('finance')) {
      suiteItems.push({ name: 'Finance', href: '/financial/dashboard', icon: DollarSign });
    }
    if (isModEnabled('crm')) suiteItems.push({ name: 'Customers', href: '/crm', icon: UserCheck });
    if (isModEnabled('bill-subscription')) {
      suiteItems.push({ name: 'Billing & Plans', href: '/subscription', icon: CreditCard });
    }
    if (isModEnabled('shop')) {
      suiteItems.push({ name: 'Online Store', href: '/shop', icon: ShoppingBag });
    }

    const groups: OrgNavGroup[] = [
      {
        id: 'workspace-command',
        title: 'Overview',
        collapsible: false,
        items: [
          { name: 'Dashboard', href: '/organization/dashboard', icon: LayoutDashboard },
          {
            name: 'Apps & Modules',
            href: '/organization/modules',
            icon: Grid,
            badge: suiteItems.length > 0 ? String(suiteItems.length) : undefined,
          },
          {
            name: 'Renew & Billing',
            href: '/organization/billing/renew',
            icon: CreditCard,
          },
        ],
      },
      {
        id: 'store-fleet',
        title: 'Team & Outlets',
        items: [
          { name: 'Outlets', href: '/organization/outlets', icon: Building2 },
          { name: 'Staff', href: '/organization/staff', icon: Users },
          { name: 'Roles', href: '/organization/roles', icon: ShieldCheck },
        ],
      },
    ];

    if (suiteItems.length > 0) {
      groups.push({ id: 'business-suites', title: 'My Apps', items: suiteItems });
    }
    groups.push({
      id: 'workspace-governance',
      title: 'Settings',
      items: [
        {
          name: 'Workspace Settings',
          href: '/organization/settings',
          icon: Settings,
        },
        {
          name: 'My Profile',
          href: '/organization/profile',
          icon: UserCheck,
        },
      ],
    });

    return groups;
  }, [enabledModules]);

  const [expandedGroups, setExpandedGroups] = useState<{ [key: string]: boolean }>({
    'workspace-command': true,
    'store-fleet': true,
    'business-suites': true,
    'workspace-governance': true,
  });

  useEffect(() => {
    const currentGroup = rawNavGroups.find((g) =>
      g.items.some((item) => item.href.split('?')[0] === pathname)
    );
    if (currentGroup) setExpandedGroups((prev) => ({ ...prev, [currentGroup.id]: true }));
  }, [pathname, rawNavGroups]);

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const isItemActive = (href: string) => {
    return pathname === href || pathname.startsWith(href + '/');
  };

  const { isDragging, sidebarStyle, handleMouseDown, resetWidth } = useResizableSidebar(sidebarOpen);
  const displayOrgName = orgName || translateText('Workspace');

  return (
    <aside
      style={sidebarStyle}
      className={`${SIDEBAR_SURFACE} ${
        isDragging ? 'transition-none' : 'transition-all duration-300'
      }`}
    >
      {/* Top Organization Context Pill */}
      <div className="px-3 pt-3 pb-2.5 shrink-0">
        {sidebarOpen ? (
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-gradient-to-r from-brand/[0.08] via-blue-50/70 to-indigo-50/60 dark:from-brand/20 dark:via-slate-800/80 dark:to-slate-800/60 border border-brand-border/50 dark:border-brand/30 text-brand shadow-2xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="truncate text-[11px] font-black tracking-wide text-slate-800 dark:text-white">
                {displayOrgName}
              </span>
            </div>
            <Sparkles className="w-3.5 h-3.5 text-brand shrink-0 opacity-85" />
          </div>
        ) : (
          <div
            className="flex justify-center"
            title={`${displayOrgName} - ${translateText('Active')}`}
          >
            <div className="w-9 h-9 rounded-xl bg-brand-subtle dark:bg-brand/20 border border-brand-border/60 dark:border-brand/30 flex items-center justify-center text-brand">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
        )}
      </div>

      {/* Scrollable Navigation Groups */}
      <nav className="flex-1 px-2.5 py-1.5 space-y-3.5 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-700">
        {rawNavGroups.map((group) => {
          const isCollapsible = group.collapsible !== false;
          const isExpanded = !isCollapsible ? true : (expandedGroups[group.id] ?? true);

          return (
            <div key={group.id} className="space-y-1">
              {sidebarOpen ? (
                isCollapsible ? (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="w-full flex items-center justify-between px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100/60 dark:hover:bg-slate-800/50 active:scale-[0.99] transition-all cursor-pointer"
                  >
                    <span className="truncate">{translateText(group.title)}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[9px] font-mono font-bold text-slate-400 dark:text-slate-500 tabular-nums">
                        {group.items.length}
                      </span>
                      <ChevronDown
                        className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${
                          isExpanded ? 'rotate-0' : '-rotate-90'
                        }`}
                      />
                    </div>
                  </button>
                ) : (
                  <div className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate">
                    {translateText(group.title)}
                  </div>
                )
              ) : (
                <div className="h-px bg-slate-200/60 dark:bg-slate-800 my-2 mx-1.5" />
              )}

              <AnimatePresence initial={false}>
                {(isExpanded || !sidebarOpen) && (
                  <motion.div
                    initial={
                      isCollapsible && sidebarOpen && !prefersReducedMotion
                        ? { height: 0, opacity: 0 }
                        : false
                    }
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={
                      isCollapsible && sidebarOpen && !prefersReducedMotion
                        ? { height: 0, opacity: 0 }
                        : undefined
                    }
                    transition={appleSpring}
                    className="space-y-0.5 overflow-hidden"
                  >
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = isItemActive(item.href);
                      const translatedName = translateText(item.name);

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          title={!sidebarOpen ? translatedName : undefined}
                          className={sidebarNavItemClass(active, sidebarOpen)}
                        >
                          {active && (
                            <motion.span
                              layoutId="orgSidebarActiveBg"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="absolute inset-0 rounded-xl bg-brand/[0.09] dark:bg-brand/20 pointer-events-none"
                            />
                          )}
                          {active && sidebarOpen && (
                            <motion.span
                              layoutId="orgSidebarActivePill"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r-full bg-brand pointer-events-none"
                            />
                          )}
                          <div
                            className={`relative z-10 flex items-center ${
                              sidebarOpen ? 'gap-2.5 min-w-0' : 'justify-center'
                            }`}
                          >
                            <Icon className={sidebarIconClass(active)} />
                            {sidebarOpen && <span className="truncate">{translatedName}</span>}
                          </div>
                          {sidebarOpen && item.badge && (
                            <span className={`relative z-10 ${sidebarBadgeClass(active)}`}>
                              {item.badge}
                            </span>
                          )}
                          {sidebarOpen && item.isExternal && (
                            <ExternalLink className="relative z-10 w-3 h-3 text-slate-400 opacity-70 ml-auto shrink-0" />
                          )}
                        </Link>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 py-2.5 border-t border-slate-200/75 dark:border-slate-800 bg-transparent shrink-0">
        {sidebarOpen ? (
          <div className="flex items-center justify-between text-[10px] gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              <span className="font-bold text-slate-500 dark:text-slate-400 truncate">
                {translateText('Org Engine')} {SYSTEM_VERSION_DISPLAY}
              </span>
            </div>
            <span className="font-mono font-bold text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0">
              {translateText('Active')}
            </span>
          </div>
        ) : (
          <div
            className="flex justify-center"
            title={`${translateText('Org Engine')} ${SYSTEM_VERSION_DISPLAY}`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
        )}
      </div>

      <SidebarResizeHandle
        sidebarOpen={sidebarOpen}
        isDragging={isDragging}
        onMouseDown={handleMouseDown}
        onDoubleClick={resetWidth}
      />
    </aside>
  );
}
