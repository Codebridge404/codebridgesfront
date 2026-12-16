'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  LayoutDashboard,
  Store,
  Clock,
  Receipt,
  Package,
  BarChart3,
  ShieldCheck,
  Settings,
  UtensilsCrossed,
  Tags,
  LucideIcon,
} from 'lucide-react';

import {
  isTablesAndDiningEnabled,
  getPosBusinessType,
  PosBusinessTypeId,
} from '@/lib/posBusinessProfiles';
import { useTranslation } from '@/components/common/LanguageContext';
import {
  SIDEBAR_ACTIVE_PILL,
  SIDEBAR_DIVIDER,
  SIDEBAR_SECTION_TITLE,
  sidebarBadgeClass,
  sidebarIconClass,
  sidebarNavItemClass,
} from './sidebarStyles';

export interface OrgNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string | number;
  badgeColor?: string;
  target?: string;
}

export interface OrgNavSection {
  title: string;
  items: OrgNavItem[];
}

export function getSidebarNavSections(activeShift: any, businessType?: PosBusinessTypeId): OrgNavSection[] {
  const showTables = isTablesAndDiningEnabled(businessType);

  const fleetItems: OrgNavItem[] = [
    {
      label: 'POS Terminal',
      href: '/pos/pos-terminal',
      icon: Store,
      badge: 'Live',
      badgeColor: 'bg-amber-100 text-amber-800',
      target: '_blank',
    },
    {
      label: 'Shifts & Till Float',
      href: '/pos/shifts',
      icon: Clock,
      badge: activeShift ? 'Open' : undefined,
      badgeColor: 'bg-emerald-100 text-emerald-800',
    },
    {
      label: 'Orders & Receipts',
      href: '/pos/orders',
      icon: Receipt,
    },
    ...(showTables
      ? [
          {
            label: 'Tables & Dining',
            href: '/pos/tables',
            icon: UtensilsCrossed,
          },
        ]
      : []),
  ];

  return [
    {
      title: 'Executive Command',
      items: [
        {
          label: 'POS Dashboard',
          href: '/pos/dashboard',
          icon: LayoutDashboard,
        },
      ],
    },
    {
      title: 'Point of Sale Fleet',
      items: fleetItems,
    },
    {
      title: 'Items & Catalog',
      items: [
        {
          label: 'Products & Pricing',
          href: '/pos/products',
          icon: Package,
        },
        {
          label: 'Categories & Taxonomy',
          href: '/pos/categories',
          icon: Tags,
        },
      ],
    },
    {
      title: 'Analytics & Settings',
      items: [
        {
          label: 'POS Analytics & Reports',
          href: '/pos/reports',
          icon: BarChart3,
        },
        {
          label: 'POS Access & Security',
          href: '/pos/security',
          icon: ShieldCheck,
        },
        {
          label: 'Setting',
          href: '/pos/settings',
          icon: Settings,
        },
      ],
    },
  ];
}

interface SidebarNavListProps {
  sections?: OrgNavSection[];
  activeShift?: any;
  lowStockCount?: number;
  sidebarOpen?: boolean;
}

export function SidebarNavList({ sections, activeShift, lowStockCount, sidebarOpen = true }: SidebarNavListProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams?.get('tab');
  const { translateText } = useTranslation();
  const [, setSettingVersion] = React.useState(0);
  const [activeBusinessType, setActiveBusinessType] = React.useState<PosBusinessTypeId>(() => getPosBusinessType());

  React.useEffect(() => {
    const handleSettingsUpdate = () => {
      setSettingVersion((v) => v + 1);
      setActiveBusinessType(getPosBusinessType());
    };
    window.addEventListener('cb_terminal_settings_updated', handleSettingsUpdate);
    window.addEventListener('cb_modules_changed', handleSettingsUpdate);
    return () => {
      window.removeEventListener('cb_terminal_settings_updated', handleSettingsUpdate);
      window.removeEventListener('cb_modules_changed', handleSettingsUpdate);
    };
  }, []);

  const navSections = sections || getSidebarNavSections(activeShift, activeBusinessType);

  const checkIsActive = (href: string) => {
    const [itemPath, itemQuery] = href.split('?');

    if (itemQuery) {
      const itemParams = new URLSearchParams(itemQuery);
      const itemTab = itemParams.get('tab');
      return pathname === itemPath && currentTab === itemTab;
    }

    if (currentTab && currentTab !== 'overview' && currentTab !== 'dashboard') {
      return false;
    }

    return pathname === itemPath;
  };

  return (
    <div className={`p-2.5 ${sidebarOpen ? 'space-y-4' : 'space-y-2.5'} flex-1 overflow-y-auto overflow-x-hidden`}>
      {navSections.map((section, sIdx) => (
        <div key={sIdx} className="space-y-0.5">
          {section.title && (
            sidebarOpen ? (
              <div className={SIDEBAR_SECTION_TITLE}>
                {translateText(section.title)}
              </div>
            ) : (
              <div className={SIDEBAR_DIVIDER} />
            )
          )}

          {section.items.map((item, iIdx) => {
            const IconComp = item.icon;
            const isActive = checkIsActive(item.href);
            const translatedLabel = translateText(item.label);

            return (
              <Link
                key={iIdx}
                href={item.href}
                target={item.target}
                rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
                title={!sidebarOpen ? translatedLabel : undefined}
                className={sidebarNavItemClass(isActive, sidebarOpen)}
              >
                {isActive && sidebarOpen && <span className={SIDEBAR_ACTIVE_PILL} />}
                <div className={`flex items-center ${sidebarOpen ? 'gap-2.5 min-w-0' : 'justify-center'}`}>
                  <IconComp className={sidebarIconClass(isActive)} />
                  {sidebarOpen && <span className="truncate">{translatedLabel}</span>}
                </div>

                {sidebarOpen && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.badge !== undefined && (
                      <span className={sidebarBadgeClass(isActive, item.badgeColor)}>
                        {typeof item.badge === 'string' ? translateText(item.badge) : item.badge}
                      </span>
                    )}
                    {item.target === '_blank' && (
                      <span className="text-[10px] font-semibold text-slate-400 opacity-60 group-hover:opacity-100 transition-opacity">
                        ↗
                      </span>
                    )}
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </div>
  );
}
