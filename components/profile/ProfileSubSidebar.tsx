/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Super Admin Profile UI Redesign
 */

'use client';

import React, { useState } from 'react';
import { useTranslation } from '@/components/common/LanguageContext';
import {
  User,
  Lock,
  Laptop,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

export type ProfileTab = 'general' | 'security' | 'sessions';

export interface ProfileSubSidebarProps {
  activeTab: ProfileTab;
  onTabChange: (tab: ProfileTab) => void;
  isOpen?: boolean;
  onToggle?: () => void;
  className?: string;
}

const PROFILE_SECTIONS = [
  {
    id: 'general' as ProfileTab,
    label: 'Personal Details',
    description: 'Name, phone, email & profile photo',
    icon: User,
  },
  {
    id: 'security' as ProfileTab,
    label: 'Password & Security',
    description: 'Change password & 2FA protection',
    icon: Lock,
  },
  {
    id: 'sessions' as ProfileTab,
    label: 'Active Sessions',
    description: 'Connected devices & remote logout',
    icon: Laptop,
  },
];

export function ProfileSubSidebar({
  activeTab,
  onTabChange,
  isOpen,
  onToggle,
  className = '',
}: ProfileSubSidebarProps) {
  const { translateText } = useTranslation();
  const [internalOpen, setInternalOpen] = useState(true);
  const isExpanded = isOpen !== undefined ? isOpen : internalOpen;
  const toggle = onToggle || (() => setInternalOpen(!internalOpen));

  const toggleTooltip = translateText(
    isExpanded ? 'Collapse Setting Menu' : 'Expand Setting Menu'
  );

  return (
    <aside
      className={`shrink-0 transition-all duration-300 bg-white dark:bg-[#111827] rounded-3xl p-3 space-y-3 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none ${
        isExpanded ? 'w-full md:w-64 lg:w-72' : 'w-full md:w-[72px]'
      } ${className}`}
    >
      <div
        className={`px-2 pt-1 flex items-center ${
          isExpanded ? 'justify-between' : 'justify-center'
        } gap-2`}
      >
        {isExpanded && (
          <div className="min-w-0">
            <h2 className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate">
              {translateText('Setting Menu')}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 truncate">
              {translateText('Account & Security')}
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
        {PROFILE_SECTIONS.map((item) => {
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
                  ? `text-left px-3 py-2.5 rounded-2xl justify-between ${
                      isActive
                        ? 'bg-brand/10 dark:bg-brand/15 border border-brand/25 dark:border-brand/30 text-brand dark:text-blue-400 shadow-xs'
                        : 'bg-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800/70 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
                    }`
                  : `p-0 h-11 w-11 mx-auto rounded-2xl justify-center ${
                      isActive
                        ? 'bg-brand text-white shadow-md shadow-brand/25'
                        : 'bg-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800/70 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`
              }`}
            >
              {isExpanded ? (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        isActive
                          ? 'bg-brand text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-slate-200/80 dark:group-hover:bg-slate-700 group-hover:text-slate-900 dark:group-hover:text-slate-100'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-bold truncate ${
                          isActive
                            ? 'text-brand dark:text-blue-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {translatedLabel}
                      </div>
                      <div
                        className={`text-[10px] truncate font-normal ${
                          isActive
                            ? 'text-brand/80 dark:text-blue-300/80'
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
                        ? 'text-brand dark:text-blue-400 translate-x-0.5'
                        : 'text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100'
                    }`}
                  />
                </>
              ) : (
                <Icon
                  className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-500 dark:text-slate-400 group-hover:text-brand dark:group-hover:text-blue-400'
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
