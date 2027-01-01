/**
 * Author: Antigravity Team
 * Date: 2026-12-27
 * Task: Platform Operator Control Plane & Internal Staff RBAC
 */

'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { apiFetch, getAuthUser } from '@/lib/api/client';
import {
  UserAuthProfile,
  hasPlatformPermission,
  isSuperAdmin,
  SUPER_ADMIN_ROUTE_PERMISSIONS,
} from '@/lib/rbac';
import { useTranslation } from '@/components/common/LanguageContext';
import { useResizableSidebar, SidebarResizeHandle } from '@/components/common';
import {
  SIDEBAR_SURFACE,
  sidebarBadgeClass,
  sidebarIconClass,
  sidebarNavItemClass,
} from './sidebarStyles';
import { usePathname, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { appleSpring } from '@/lib/animations';
import {
  ClipboardCheck,
  LayoutDashboard,
  Building2,
  Layers,
  CreditCard,
  XCircle,
  Users,
  BarChart3,
  LifeBuoy,
  ShieldCheck,
  Sliders,
  DollarSign,
  Key,
  Lock,
  Server,
  Receipt,
  UserCheck,
  Shield,
  ChevronDown,
  ExternalLink,
  Sparkles,
  LucideIcon,
  Settings,
  MonitorSmartphone,
  ShieldAlert,
  Megaphone,
  ShoppingBag,
  Search,
} from 'lucide-react';
import { SYSTEM_VERSION_DISPLAY } from '@/lib/version';

export interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  isExternal?: boolean;
  requiredPermission?: string;
}

export interface NavGroup {
  id: string;
  title: string;
  collapsible?: boolean;
  items: NavItem[];
}

export const platformNavGroups: NavGroup[] = [
  {
    id: 'platform-overview',
    title: 'Overview',
    collapsible: false,
    items: [
      {
        name: 'Dashboard',
        href: '/super-admin/dashboard',
        icon: LayoutDashboard,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/dashboard'],
      },
      {
        name: 'Analytics',
        href: '/super-admin/analytics',
        icon: BarChart3,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/analytics'],
      },
    ],
  },
  {
    id: 'multi-tenant',
    title: 'Organizations',
    items: [
      {
        name: 'Organizations',
        href: '/super-admin/platform/tenants',
        icon: Building2,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/platform/tenants'],
      },
      {
        name: 'Users',
        href: '/super-admin/users',
        icon: Users,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/users'],
      },
      {
        name: 'Modules',
        href: '/super-admin/platform/modules',
        icon: Layers,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/platform/modules'],
      },
      {
        name: 'Master Catalog',
        href: '/super-admin/platform/catalog-templates',
        icon: Layers,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/platform/modules'],
      },
      {
        name: 'Quotas & Limits',
        href: '/super-admin/platform/quotas',
        icon: Sliders,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/platform/quotas'],
      },
    ],
  },
  {
    id: 'saas-monetization',
    title: 'Billing & Revenue',
    items: [
      {
        name: 'Subscriptions',
        href: '/super-admin/finance/billing',
        icon: CreditCard,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/finance/billing'],
      },
      {
        name: 'Cancellations',
        href: '/super-admin/finance/cancellations',
        icon: XCircle,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/finance/billing'],
      },
      {
        name: 'Revenue Reports',
        href: '/super-admin/finance/reports',
        icon: DollarSign,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/finance/reports'],
      },
      {
        name: 'Payments',
        href: '/super-admin/finance/reconciliation',
        icon: Receipt,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/finance/reconciliation'],
      },
    ],
  },
  {
    id: 'customer-ops',
    title: 'Support & Orders',
    items: [
      {
        name: 'Announcements',
        href: '/super-admin/communications',
        icon: Megaphone,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/communications'],
      },
      {
        name: 'Support Tickets',
        href: '/super-admin/security/support',
        icon: LifeBuoy,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/security/support'],
      },
      {
        name: 'Orders',
        href: '/super-admin/platform/orders',
        icon: ShoppingBag,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/platform/orders'],
      },
    ],
  },
  {
    id: 'testing-quality',
    title: 'Testing & Quality',
    items: [
      {
        name: 'Smoke Tests',
        href: '/super-admin/smoke-tests',
        icon: ClipboardCheck,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/smoke-tests'],
      },
    ],
  },
  {
    id: 'infrastructure',
    title: 'System & API',
    items: [
      {
        name: 'Server Health',
        href: '/super-admin/infrastructure',
        icon: Server,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/infrastructure'],
      },
      {
        name: 'API Keys',
        href: '/super-admin/api-keys',
        icon: Key,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/api-keys'],
      },
    ],
  },
  {
    id: 'security-governance',
    title: 'Security & Settings',
    items: [
      {
        name: 'Global Sessions',
        href: '/super-admin/security/sessions',
        icon: MonitorSmartphone,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/security/sessions'],
      },
      {
        name: 'Settings',
        href: '/super-admin/settings',
        icon: Settings,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/settings'],
      },
      {
        name: 'Roles & Permissions',
        href: '/super-admin/security/roles',
        icon: Shield,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/security/roles'],
      },
      {
        name: 'Security Alerts',
        href: '/super-admin/security/events',
        icon: ShieldAlert,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/security/events'],
      },
      {
        name: 'IP Rules',
        href: '/super-admin/security/ip-rules',
        icon: ShieldCheck,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/security/ip-rules'],
      },
      {
        name: 'Audit Logs',
        href: '/super-admin/security/audit-logs',
        icon: Lock,
        requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/security/audit-logs'],
      },
      { name: 'My Profile', href: '/super-admin/security/profile', icon: UserCheck },
    ],
  },
];

export function SuperAdminSidebar({
  sidebarOpen,
  user,
}: {
  sidebarOpen: boolean;
  userRole?: string;
  user?: UserAuthProfile | null;
}) {
  const { translateText } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const effectiveUser = useMemo<UserAuthProfile | null>(
    () => (user !== undefined ? user : getAuthUser()),
    [user]
  );
  const [expandedGroups, setExpandedGroups] = useState<{ [key: string]: boolean }>({
    'platform-overview': true,
    'multi-tenant': true,
    'saas-monetization': true,
    'customer-ops': false,
    infrastructure: false,
    'security-governance': false,
  });
  const [opsBadges, setOpsBadges] = useState<{ tickets?: number; announcements?: number }>({});

  const canViewSupport = hasPlatformPermission(effectiveUser, 'platform.support.manage');
  const canViewAnnouncements = hasPlatformPermission(
    effectiveUser,
    'platform.communications.manage'
  );

  useEffect(() => {
    if (!canViewSupport && !canViewAnnouncements) return;
    let active = true;
    async function loadOpsCounts() {
      const [ticketsRes, annRes] = await Promise.allSettled([
        canViewSupport
          ? apiFetch('/super-admin/support/tickets?status=open')
          : Promise.resolve(null),
        canViewAnnouncements
          ? apiFetch('/super-admin/support/announcements')
          : Promise.resolve(null),
      ]);
      if (!active) return;
      const openTickets =
        ticketsRes.status === 'fulfilled' && Array.isArray(ticketsRes.value?.data)
          ? ticketsRes.value.data.filter(
              (t: any) => t.status === 'open' || t.status === 'in_progress'
            ).length
          : undefined;
      const activeAnnouncements =
        annRes.status === 'fulfilled' && Array.isArray(annRes.value?.data)
          ? annRes.value.data.filter((a: any) => a.is_active).length
          : undefined;
      setOpsBadges({ tickets: openTickets, announcements: activeAnnouncements });
    }
    loadOpsCounts();
    return () => {
      active = false;
    };
  }, [canViewSupport, canViewAnnouncements]);

  const dynamicNavGroups = useMemo(() => {
    return platformNavGroups
      .map((group) => {
        const permittedItems = group.items
          .filter((item) => hasPlatformPermission(effectiveUser, item.requiredPermission))
          .map((item) => {
            if (group.id !== 'customer-ops') return item;
            if (
              item.href === '/super-admin/security/support' &&
              opsBadges.tickets &&
              opsBadges.tickets > 0
            ) {
              return { ...item, badge: String(opsBadges.tickets) };
            }
            if (
              item.href === '/super-admin/communications' &&
              opsBadges.announcements &&
              opsBadges.announcements > 0
            ) {
              return { ...item, badge: String(opsBadges.announcements) };
            }
            return item;
          });
        return { ...group, items: permittedItems };
      })
      .filter((group) => group.items.length > 0);
  }, [effectiveUser, opsBadges]);

  useEffect(() => {
    const currentGroup = platformNavGroups.find((g) =>
      g.items.some((item) => item.href.split('?')[0] === pathname)
    );
    if (currentGroup) setExpandedGroups((prev) => ({ ...prev, [currentGroup.id]: true }));
  }, [pathname]);

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const isItemActive = (href: string) => {
    const [itemPath, itemQuery] = href.split('?');
    if (pathname === itemPath) {
      if (itemQuery) {
        const itemParams = new URLSearchParams(itemQuery);
        return searchParams.get('tab') === itemParams.get('tab');
      }
      return true;
    }
    return false;
  };

  const { isDragging, sidebarStyle, handleMouseDown, resetWidth } = useResizableSidebar(sidebarOpen);

  return (
    <aside
      style={sidebarStyle}
      className={`${SIDEBAR_SURFACE} ${
        isDragging ? 'transition-none' : 'transition-all duration-300'
      }`}
    >
      {/* Top Role Context Badge + Omni-Search Trigger */}
      <div className="px-3 pt-3 pb-2.5 space-y-2 shrink-0">
        {sidebarOpen ? (
          <>
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-gradient-to-r from-brand/[0.08] via-blue-50/70 to-indigo-50/60 dark:from-brand/20 dark:via-slate-800/80 dark:to-slate-800/60 border border-brand-border/50 dark:border-brand/30 text-brand shadow-2xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <span className="truncate text-[11px] font-black tracking-wide text-slate-800 dark:text-white">
                  {isSuperAdmin(effectiveUser)
                    ? translateText('Super Admin')
                    : effectiveUser?.role_name || translateText('Platform Staff')}
                </span>
              </div>
              <Sparkles className="w-3.5 h-3.5 text-brand shrink-0 opacity-85" />
            </div>

            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('cb_open_command_palette'))}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/70 hover:bg-slate-100/90 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 text-xs font-medium transition-colors cursor-pointer active:scale-[0.99]"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{translateText('Quick search...')}</span>
              </span>
              <kbd className="text-[10px] font-bold text-slate-400 dark:text-slate-400 bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded-md border border-slate-200/80 dark:border-slate-700 shrink-0">
                Ctrl+K
              </kbd>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('cb_open_command_palette'))}
            className="flex justify-center w-full cursor-pointer"
            title={`${translateText('Omni-Search')} (Ctrl+K)`}
          >
            <div className="w-9 h-9 rounded-xl bg-brand-subtle dark:bg-brand/20 hover:bg-brand/15 border border-brand-border/60 dark:border-brand/30 flex items-center justify-center text-brand transition-colors">
              <Search className="w-4 h-4" />
            </div>
          </button>
        )}
      </div>

      {/* Scrollable Navigation Groups */}
      <nav className="flex-1 px-2.5 py-1.5 space-y-3.5 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-700">
        {dynamicNavGroups.map((group) => {
          const isCollapsible = group.collapsible !== false;
          const isExpanded = !isCollapsible ? true : (expandedGroups[group.id] ?? true);
          const groupBadgeTotal =
            group.id === 'customer-ops'
              ? (opsBadges.tickets || 0) + (opsBadges.announcements || 0)
              : 0;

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
                      {!isExpanded && groupBadgeTotal > 0 ? (
                        <span className="px-1.5 py-0.5 rounded-full bg-brand/15 text-brand text-[9px] font-black tabular-nums">
                          {groupBadgeTotal}
                        </span>
                      ) : (
                        <span className="text-[9px] font-mono font-bold text-slate-400 dark:text-slate-500 tabular-nums">
                          {group.items.length}
                        </span>
                      )}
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
                              layoutId="superAdminSidebarActiveBg"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="absolute inset-0 rounded-xl bg-brand/[0.09] dark:bg-brand/20 pointer-events-none"
                            />
                          )}
                          {active && sidebarOpen && (
                            <motion.span
                              layoutId="superAdminSidebarActivePill"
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
                {translateText('Core Engine')} {SYSTEM_VERSION_DISPLAY}
              </span>
            </div>
            <span className="font-mono font-bold text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0">
              {translateText('Prod')}
            </span>
          </div>
        ) : (
          <div
            className="flex justify-center"
            title={`${translateText('Core Engine')} ${SYSTEM_VERSION_DISPLAY}`}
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
