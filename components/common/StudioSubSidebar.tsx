/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Upgrade StudioSubSidebar with full Light & Dark Mode matching unique.md
 */

'use client';

import React, { useState } from 'react';
import { ChevronRight, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useTranslation } from './LanguageContext';

export interface StudioSubSidebarItem<T extends string = string> {
  id: T;
  label: string;
  description?: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
}

export interface StudioSubSidebarProps<T extends string = string> {
  title: string;
  subtitle?: string;
  items: StudioSubSidebarItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  footer?: React.ReactNode;
  isOpen?: boolean;
  onToggle?: () => void;
}

export function StudioSubSidebar<T extends string = string>({
  title,
  subtitle,
  items,
  activeId,
  onChange,
  footer,
  isOpen,
  onToggle,
}: StudioSubSidebarProps<T>) {
  const { translateText } = useTranslation();
  const [internalOpen, setInternalOpen] = useState(true);
  const isExpanded = isOpen !== undefined ? isOpen : internalOpen;
  const toggle = onToggle || (() => setInternalOpen((prev) => !prev));

  return (
    <aside
      className={`shrink-0 transition-all duration-300 bg-white dark:bg-[#111827] rounded-2xl p-2.5 space-y-3 border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${
        isExpanded ? 'w-full md:w-64' : 'w-full md:w-[68px]'
      }`}
    >
      <div
        className={`px-2 pt-1 flex items-center ${isExpanded ? 'justify-between' : 'justify-center'} gap-2`}
      >
        {isExpanded && (
          <div className="min-w-0">
            <h2 className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate">
              {translateText(title)}
            </h2>
            {subtitle && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5 truncate">
                {translateText(subtitle)}
              </p>
            )}
          </div>
        )}
        <button
          type="button"
          onClick={toggle}
          className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          title={isExpanded ? translateText('Collapse Menu') : translateText('Expand Menu')}
          aria-label={isExpanded ? translateText('Collapse Menu') : translateText('Expand Menu')}
        >
          {isExpanded ? (
            <PanelLeftClose className="w-4 h-4" />
          ) : (
            <PanelLeftOpen className="w-4 h-4" />
          )}
        </button>
      </div>

      <nav className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeId === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              title={
                !isExpanded
                  ? `${translateText(item.label)}${item.description ? ` - ${translateText(item.description)}` : ''}`
                  : undefined
              }
              className={`w-full transition-all cursor-pointer flex items-center group ${
                isExpanded
                  ? `text-left px-3 py-2.5 rounded-xl justify-between gap-2 ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                        : 'bg-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-50'
                    }`
                  : `p-0 h-11 w-11 mx-auto rounded-xl justify-center relative ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/25'
                        : 'bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`
              }`}
            >
              {isExpanded ? (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-xs shadow-blue-600/25'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-slate-200/80 dark:group-hover:bg-slate-700 group-hover:text-slate-900 dark:group-hover:text-slate-100'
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
                        {translateText(item.label)}
                      </div>
                      {item.description && (
                        <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate font-normal">
                          {translateText(item.description)}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.badge !== undefined && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-black font-mono ${
                          isActive
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    <ChevronRight
                      className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                        isActive
                          ? 'text-blue-600 dark:text-blue-400 translate-x-0.5'
                          : 'text-slate-300 dark:text-slate-600 opacity-0 group-hover:opacity-100'
                      }`}
                    />
                  </div>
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

      {isExpanded && footer && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 px-2">{footer}</div>
      )}
    </aside>
  );
}
