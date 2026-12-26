/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Platform Settings to match unique.md
 */

'use client';

import React, { useState } from 'react';
import { useTranslation } from '@/components/common/LanguageContext';
import {
  Power,
  Coins,
  Key,
  Mail,
  ShieldCheck,
  BellRing,
  Database,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

export type PlatformSettingsTab =
  | 'general'
  | 'currency-tax'
  | 'integrations'
  | 'email-smtp'
  | 'notification-providers'
  | 'policies'
  | 'alerts'
  | 'data-retention';

export interface PlatformSettingsSubSidebarProps {
  activeTab: PlatformSettingsTab;
  onTabChange: (tab: PlatformSettingsTab) => void;
  isOpen?: boolean;
  onToggle?: () => void;
}

const PLATFORM_SECTIONS = [
  {
    id: 'general' as PlatformSettingsTab,
    label: 'Platform & Maintenance',
    description: 'Maintenance mode & system branding',
    icon: Power,
  },
  {
    id: 'currency-tax' as PlatformSettingsTab,
    label: 'Currency, FX & Tax',
    description: 'NBC exchange rates & VAT standards',
    icon: Coins,
  },
  {
    id: 'integrations' as PlatformSettingsTab,
    label: 'Master Gateways',
    description: 'NBC Bakong KHQR & SMS telecom',
    icon: Key,
  },
  {
    id: 'email-smtp' as PlatformSettingsTab,
    label: 'Email & SMTP Relay',
    description: 'Transactional mail server & tests',
    icon: Mail,
  },
  {
    id: 'notification-providers' as PlatformSettingsTab,
    label: 'Notification Providers',
    description: 'Telegram, SMTP, Webhooks & SMS relays',
    icon: BellRing,
  },
  {
    id: 'policies' as PlatformSettingsTab,
    label: 'Security & Sessions',
    description: '2FA rules, lockouts & PIN fast-switch',
    icon: ShieldCheck,
  },
  {
    id: 'alerts' as PlatformSettingsTab,
    label: 'Incident Webhooks',
    description: 'Telegram bot & Slack alarm routing',
    icon: BellRing,
  },
  {
    id: 'data-retention' as PlatformSettingsTab,
    label: 'Data Lifecycle',
    description: 'Audit log archiving & storage auto-prune',
    icon: Database,
  },
];

export function PlatformSettingsSubSidebar({
  activeTab,
  onTabChange,
  isOpen,
  onToggle,
}: PlatformSettingsSubSidebarProps) {
  const { translateText } = useTranslation();
  const [internalOpen, setInternalOpen] = useState(true);
  const isExpanded = isOpen !== undefined ? isOpen : internalOpen;
  const toggle = onToggle || (() => setInternalOpen(!internalOpen));

  const toggleTooltip = translateText(
    isExpanded ? 'Collapse Setting Menu' : 'Expand Setting Menu'
  );

  return (
    <aside
      className={`shrink-0 transition-all duration-300 bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3 space-y-3 md:h-full md:overflow-y-auto custom-scrollbar shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none ${
        isExpanded ? 'w-full md:w-72' : 'w-full md:w-[72px]'
      }`}
    >
      <div
        className={`px-2 pt-1 flex items-center ${isExpanded ? 'justify-between' : 'justify-center'} gap-2`}
      >
        {isExpanded && (
          <div className="min-w-0">
            <h2 className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate">
              {translateText('Settings Studio')}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 truncate">
              {translateText('Dynamic Governance Engine')}
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={toggle}
          className="p-1.5 rounded-xl text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          title={toggleTooltip}
          aria-label={toggleTooltip}
        >
          {isExpanded ? (
            <PanelLeftClose className="w-4 h-4" />
          ) : (
            <PanelLeftOpen className="w-4 h-4" />
          )}
        </button>
      </div>

      <nav className="space-y-1">
        {PLATFORM_SECTIONS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const translatedLabel = translateText(item.label);
          const translatedDescription = translateText(item.description);

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              title={!isExpanded ? `${translatedLabel} - ${translatedDescription}` : undefined}
              className={`w-full transition-colors cursor-pointer flex items-center group ${
                isExpanded
                  ? `text-left px-3 py-2.5 rounded-xl justify-between ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-500/30'
                        : 'bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-50 border border-transparent'
                    }`
                  : `p-0 h-11 w-11 mx-auto rounded-xl justify-center ${
                      isActive
                        ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-600/25'
                        : 'bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-50'
                    }`
              }`}
            >
              {isExpanded ? (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isActive
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-slate-200/80 dark:group-hover:bg-slate-700 group-hover:text-slate-900 dark:group-hover:text-slate-50'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-bold truncate ${
                          isActive
                            ? 'text-blue-700 dark:text-blue-300'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {translatedLabel}
                      </div>
                      <div
                        className={`text-[10px] truncate font-normal ${
                          isActive
                            ? 'text-blue-600/80 dark:text-blue-300/80'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {translatedDescription}
                      </div>
                    </div>
                  </div>

                  <ChevronRight
                    className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                      isActive
                        ? 'text-blue-600 dark:text-blue-300 translate-x-0.5'
                        : 'text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100'
                    }`}
                  />
                </>
              ) : (
                <Icon
                  className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400'
                  }`}
                />
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
