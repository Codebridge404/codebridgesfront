'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { LucideIcon } from 'lucide-react';
import { SYSTEM_VERSION_DISPLAY } from '@/lib/version';
import { useTranslation } from '@/components/common/LanguageContext';
import { useResizableSidebar, SidebarResizeHandle } from '@/components/common';
import {
  SIDEBAR_ACTIVE_PILL,
  SIDEBAR_DIVIDER,
  SIDEBAR_FOOTER,
  SIDEBAR_SECTION_TITLE,
  SIDEBAR_SURFACE,
  sidebarBadgeClass,
  sidebarIconClass,
  sidebarNavItemClass,
} from '@/components/sidebars/sidebarStyles';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string | number;
  badgeColor?: string;
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

export interface UniversalModuleSidebarProps {
  moduleName?: string;
  moduleBadge?: string;
  moduleBadgeColor?: string;
  sections: NavSection[];
  sidebarOpen?: boolean;
}

function SidebarNavList({
  sections,
  sidebarOpen = true,
}: {
  sections: NavSection[];
  sidebarOpen?: boolean;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams?.get('tab');
  const { translateText } = useTranslation();

  const checkIsActive = (href: string) => {
    const [itemPath, itemQuery] = href.split('?');

    // 1. If link targets a specific query param (e.g. /inventory?tab=products)
    if (itemQuery) {
      const itemParams = new URLSearchParams(itemQuery);
      const itemTab = itemParams.get('tab');
      return pathname === itemPath && currentTab === itemTab;
    }

    // 2. If current URL has a tab query param and link has no query param, it's not active
    if (currentTab && currentTab !== 'overview' && currentTab !== 'dashboard') {
      return false;
    }

    // 3. Exact pathname match for routes
    return pathname === itemPath;
  };

  return (
    <div className={`p-2.5 ${sidebarOpen ? 'space-y-4' : 'space-y-2.5'} flex-1 overflow-y-auto overflow-x-hidden`}>
      {sections.map((section, sIdx) => (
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
                title={!sidebarOpen ? translatedLabel : undefined}
                className={sidebarNavItemClass(isActive, sidebarOpen)}
              >
                {isActive && sidebarOpen && <span className={SIDEBAR_ACTIVE_PILL} />}
                <div className={`flex items-center ${sidebarOpen ? 'gap-2.5 min-w-0' : 'justify-center'}`}>
                  <IconComp className={sidebarIconClass(isActive)} />
                  {sidebarOpen && <span className="truncate">{translatedLabel}</span>}
                </div>

                {sidebarOpen && item.badge !== undefined && (
                  <span className={sidebarBadgeClass(isActive, item.badgeColor)}>
                    {typeof item.badge === 'string' ? translateText(item.badge) : item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function UniversalModuleSidebar({
  moduleName,
  sections,
  sidebarOpen = true,
}: UniversalModuleSidebarProps) {
  const { translateText } = useTranslation();
  const { isDragging, sidebarStyle, handleMouseDown, resetWidth } = useResizableSidebar(sidebarOpen);
  const displayModuleName = translateText(moduleName || 'Suite');

  return (
    <aside
      style={sidebarStyle}
      className={`${SIDEBAR_SURFACE} overflow-hidden ${
        isDragging ? 'transition-none' : 'transition-all duration-300'
      }`}
    >
      <Suspense fallback={<div className="p-4 text-xs text-slate-400">{translateText('Loading navigation...')}</div>}>
        <SidebarNavList sections={sections} sidebarOpen={sidebarOpen} />
      </Suspense>

      {/* Footer */}
      <div className={SIDEBAR_FOOTER}>
        {sidebarOpen ? (
          <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-semibold truncate text-slate-500 dark:text-slate-400">{displayModuleName}</span>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-400 px-1.5 py-0.5 rounded bg-slate-200/60 dark:bg-slate-800 shrink-0">
                {SYSTEM_VERSION_DISPLAY}
              </span>
            </div>
            <Link
              href="/launchpad"
              className="text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-brand dark:hover:text-blue-400 flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
              title={translateText('Launchpad')}
            >
              <span>{translateText('Launchpad')}</span>
            </Link>
          </div>
        ) : (
          <div className="flex justify-center" title={`${displayModuleName} - ${translateText('Active')}`}>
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
