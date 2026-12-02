/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 1-5 - Module Layout & Navigation
 */

'use client';

import React from 'react';
import {
  Zap,
  LayoutDashboard,
  ScanLine,
  Radar,
  BarChart3,
  Users,
  CreditCard,
  ShieldCheck,
  Kanban,
  Building2,
  CalendarRange,
  Receipt,
  TrendingUp,
} from 'lucide-react';
import { UniversalModuleLayout } from '@/components/module-shell';

export default function SubscriptionLayout({ children }: { children: React.ReactNode }) {
  return (
    <UniversalModuleLayout
      currentModuleId="bill-subscription"
      moduleTitle="Subscription Tracker"
      moduleIcon={Zap}
      moduleBadge="SAAS SUITE"
      moduleBadgeColor="bg-purple-50 text-purple-700 border border-purple-200"
      sidebarSections={[
        {
          title: 'Overview',
          items: [
            { label: 'Spend Dashboard', href: '/subscription', icon: LayoutDashboard },
            { label: 'Invoice OCR Scanner', href: '/subscription/new', icon: ScanLine },
            { label: 'Co-Terming Timeline', href: '/subscription/timeline', icon: CalendarRange },
            { label: 'Scenario Forecast', href: '/subscription/forecast', icon: TrendingUp },
          ],
        },
        {
          title: 'Governance & Spend',
          items: [
            { label: 'Shadow IT Radar', href: '/subscription/shadow-it', icon: Radar },
            { label: 'Market Benchmarks', href: '/subscription/analytics', icon: BarChart3 },
            { label: 'Seat & SSO Audit', href: '/subscription/seats', icon: Users },
            { label: 'Virtual Cards', href: '/subscription/cards', icon: CreditCard },
            { label: 'Vendor Compliance', href: '/subscription/compliance', icon: ShieldCheck },
          ],
        },
        {
          title: 'Procurement & Tax',
          items: [
            { label: 'Procurement Kanban', href: '/subscription/procurement', icon: Kanban },
            { label: 'Intercompany Reports', href: '/subscription/reports', icon: Building2 },
            { label: 'WHT & VAT Tax Ledger', href: '/subscription/reports/tax', icon: Receipt },
          ],
        },
      ]}
      mainClassName="p-3 sm:p-5 max-w-7xl mx-auto"
    >
      {children}
    </UniversalModuleLayout>
  );
}
