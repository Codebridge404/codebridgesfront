/**
 * Author: Antigravity Team
 * Date: 2026-12-16
 * Task: SuperAdmin-FE-35 & SuperAdmin-FE-36
 */

'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api/client';
import { useTranslation } from '@/components/common/LanguageContext';
import { useResizableSidebar, SidebarResizeHandle } from '@/components/common';
import {
  SIDEBAR_ACTIVE_PILL,
  SIDEBAR_DIVIDER,
  SIDEBAR_FOOTER,
  SIDEBAR_SURFACE,
  sidebarBadgeClass,
  sidebarIconClass,
  sidebarNavItemClass,
} from './sidebarStyles';
import { usePathname, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { appleSpring } from '@/lib/animations';
import {
  ClipboardCheck, LayoutDashboard, Building2, Layers, CreditCard, Users, BarChart3, LifeBuoy,
  ShieldCheck, Sliders, DollarSign, Key, Lock, Server, Receipt, UserCheck, Shield,
  ChevronDown, ChevronRight, ExternalLink, Sparkles, LucideIcon, Settings,
  MonitorSmartphone, ShieldAlert, Megaphone, ShoppingBag, Search,
} from 'lucide-react';
import { SYSTEM_VERSION_DISPLAY } from '@/lib/version';

export interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  isExternal?: boolean;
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
    title: 'Platform Overview',
    collapsible: false,
    items: [
      { name: 'Executive Dashboard', href: '/super-admin/dashboard', icon: LayoutDashboard, badge: 'Live' },
      { name: 'Cross-Tenant Analytics', href: '/super-admin/analytics', icon: BarChart3 },
    ],
  },
  {
    id: 'multi-tenant',
    title: 'Tenant & Workspace Fleet',
    items: [
      { name: 'Client Organizations', href: '/super-admin/platform/tenants', icon: Building2, badge: 'Fleet' },
      { name: 'Cross-Tenant Users', href: '/super-admin/platform/users', icon: Users },
      { name: 'Platform Modules Catalog', href: '/super-admin/platform/modules', icon: Layers },
      { name: 'Tenant Quotas & Limits', href: '/super-admin/platform/quotas', icon: Sliders },
    ],
  },
  {
    id: 'saas-monetization',
    title: 'SaaS Monetization & Plans',
    items: [
      { name: 'Subscription Management', href: '/super-admin/finance/billing', icon: CreditCard },
      { name: 'SaaS Revenue Reports', href: '/super-admin/finance/reports', icon: DollarSign },
      { name: 'Payment Gateways & Invoices', href: '/super-admin/finance/reconciliation', icon: Receipt },
    ],
  },
  {
    id: 'customer-ops',
    title: 'Customer Ops & Support',
    items: [
      { name: 'Broadcast & Announcements', href: '/super-admin/communications', icon: Megaphone },
      { name: 'Support Tickets Desk', href: '/super-admin/security/support', icon: LifeBuoy },
      { name: 'Platform Orders Queue', href: '/super-admin/platform/orders', icon: ShoppingBag },
    ],
  },
  {
    id: 'testing-quality',
    title: 'Testing & Quality',
    items: [
      { name: 'Smoke Tests', href: '/super-admin/smoke-tests', icon: ClipboardCheck },
    ],
  },
  {
    id: 'infrastructure',
    title: 'Cloud Infrastructure & Telemetry',
    items: [
      { name: 'Server Health & Telemetry', href: '/super-admin/infrastructure', icon: Server, badge: 'Live' },
      { name: 'Developer API Keys', href: '/super-admin/api-keys', icon: Key },
    ],
  },
  {
    id: 'security-governance',
    title: 'Security & Governance',
    items: [
      { name: 'User Management', href: '/super-admin/users', icon: Users, badge: 'Admin' },
      { name: 'Active User Sessions', href: '/super-admin/security/sessions', icon: MonitorSmartphone, badge: 'Live' },
      { name: 'Platform Settings', href: '/super-admin/settings', icon: Settings },
      { name: 'Dynamic Roles & RBAC', href: '/super-admin/security/roles', icon: Shield },
      { name: 'Security Events & Threat Defense', href: '/super-admin/security/events', icon: ShieldAlert, badge: 'WAF' },
      { name: 'IP Rules & WAF', href: '/super-admin/security/ip-rules', icon: ShieldCheck, badge: 'ACL' },
      { name: 'Immutable Audit Trail', href: '/super-admin/security/audit-logs', icon: Lock },
      { name: 'Admin Profile', href: '/super-admin/security/profile', icon: UserCheck },
    ],
  },
];

export function SuperAdminSidebar({ sidebarOpen }: { sidebarOpen: boolean; userRole?: string }) {
  const { translateText } = useTranslation();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [expandedGroups, setExpandedGroups] = useState<{ [key: string]: boolean }>({
    'platform-overview': true,
    'multi-tenant': true,
    'saas-monetization': true,
    'customer-ops': true,
    'infrastructure': true,
    'security-governance': true,
  });
  const [opsBadges, setOpsBadges] = useState<{ tickets?: number; announcements?: number }>({});

  useEffect(() => {
    let active = true;
    async function loadOpsCounts() {
      const [ticketsRes, annRes] = await Promise.allSettled([
        apiFetch('/super-admin/support/tickets?status=open'),
        apiFetch('/super-admin/support/announcements'),
      ]);
      if (!active) return;
      const openTickets =
        ticketsRes.status === 'fulfilled' && Array.isArray(ticketsRes.value?.data)
          ? ticketsRes.value.data.filter((t: any) => t.status === 'open' || t.status === 'in_progress').length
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
  }, []);

  const dynamicNavGroups = useMemo(() => {
    return platformNavGroups.map((group) => {
      if (group.id !== 'customer-ops') return group;
      return {
        ...group,
        items: group.items.map((item) => {
          if (item.href === '/super-admin/security/support' && opsBadges.tickets && opsBadges.tickets > 0) {
            return { ...item, badge: String(opsBadges.tickets) };
          }
          if (item.href === '/super-admin/communications' && opsBadges.announcements && opsBadges.announcements > 0) {
            return { ...item, badge: String(opsBadges.announcements) };
          }
          return item;
        }),
      };
    });
  }, [opsBadges]);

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
      {/* Top Context Pill + Omni-Search Trigger */}
      <div className="px-3 pt-3 pb-2 space-y-2">
        {sidebarOpen ? (
          <>
            <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-brand-subtle/50 border border-brand-border/60 text-brand text-[11px] font-black tracking-wide shadow-2xs">
              <div className="flex items-center gap-2 truncate">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <span className="truncate uppercase text-[10px] font-extrabold tracking-wider text-slate-700">
                  Platform Core Engine
                </span>
              </div>
              <Sparkles className="w-3.5 h-3.5 text-brand shrink-0 opacity-80" />
            </div>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('cb_open_command_palette'))}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-500 text-xs font-medium transition-colors cursor-pointer shadow-2xs"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Search className="w-3.5 h-3.5 text-slate-400" />
                <span className="truncate">{translateText('Quick search...')}</span>
              </span>
              <kbd className="text-[10px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200/80">
                Ctrl+K
              </kbd>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('cb_open_command_palette'))}
            className="flex justify-center w-full cursor-pointer"
            title="Omni-Search (Ctrl+K)"
          >
            <div className="w-9 h-9 rounded-xl bg-brand-subtle border border-brand-border/60 flex items-center justify-center text-brand">
              <Search className="w-4 h-4" />
            </div>
          </button>
        )}
      </div>



      {/* Scrollable Navigation List */}
      <nav className="flex-1 px-2.5 py-2 space-y-4 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-slate-200 hover:scrollbar-thumb-slate-300">
        {dynamicNavGroups.map((group) => {
          const isCollapsible = group.collapsible !== false;
          const isExpanded = !isCollapsible ? true : (expandedGroups[group.id] ?? true);

          return (
            <div key={group.id} className="space-y-1">
              {sidebarOpen ? (
                isCollapsible ? (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400 hover:text-slate-700 active:scale-[0.98] transition-all group cursor-pointer"
                  >
                    <span className="truncate">{translateText(group.title)}</span>
                    <div className="flex items-center gap-1">
                      <span className="text-[9px] font-mono font-bold text-slate-400 bg-slate-100/80 px-1 rounded">
                        {group.items.length}
                      </span>
                      {isExpanded ? <ChevronDown className="w-3 h-3 text-slate-400 transition-transform duration-200" /> : <ChevronRight className="w-3 h-3 text-slate-400 transition-transform duration-200" />}
                    </div>
                  </button>
                ) : (
                  <div className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400 truncate">
                    {translateText(group.title)}
                  </div>
                )
              ) : (
                <div className="h-px bg-slate-200/50 my-2 mx-1" />
              )}

              <AnimatePresence initial={false}>
                {(isExpanded || !sidebarOpen) && (
                  <motion.div
                    initial={isCollapsible && sidebarOpen ? { height: 0, opacity: 0 } : false}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={isCollapsible && sidebarOpen ? { height: 0, opacity: 0 } : undefined}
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
                          {active && sidebarOpen && <span className={SIDEBAR_ACTIVE_PILL} />}
                          <div className={`flex items-center ${sidebarOpen ? 'gap-2.5 min-w-0' : 'justify-center'}`}>
                            <Icon className={sidebarIconClass(active)} />
                            {sidebarOpen && <span className="truncate">{translatedName}</span>}
                          </div>
                          {sidebarOpen && item.badge && (
                            <span className={sidebarBadgeClass(active)}>
                              {translateText(item.badge)}
                            </span>
                          )}
                          {sidebarOpen && item.isExternal && <ExternalLink className="w-3 h-3 text-slate-400 opacity-70 ml-auto shrink-0" />}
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
      <div className="p-3 border-t border-slate-200/80 bg-transparent">
        {sidebarOpen ? (
          <div className="flex items-center justify-between text-[10px]">
            <div className="flex items-center gap-1.5 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              <span className="font-bold text-slate-500 truncate">Core Engine {SYSTEM_VERSION_DISPLAY}</span>
            </div>
            <span className="font-mono font-bold text-[9px] bg-slate-200/80 text-slate-700 px-1.5 py-0.5 rounded uppercase tracking-wider">
              Prod
            </span>
          </div>
        ) : (
          <div className="flex justify-center" title={`Core Engine ${SYSTEM_VERSION_DISPLAY}: Online`}>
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
