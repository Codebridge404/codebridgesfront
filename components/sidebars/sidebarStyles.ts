/**
 * Author: Antigravity Team
 * Date: 2026-12-24
 * Task: UX-SIDEBAR-REDESIGN - Unified Light/Dark sidebar design tokens with rem scaling & soft hover tints
 */

export const SIDEBAR_SURFACE =
  'relative h-full bg-white dark:bg-slate-900 border-r border-slate-200/75 dark:border-slate-800 flex flex-col shrink-0 select-none z-20';

export const SIDEBAR_SECTION_TITLE =
  'px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400/90 dark:text-slate-500 mb-1.5 truncate';

export const SIDEBAR_DIVIDER = 'h-px bg-slate-100 dark:bg-slate-800 my-2.5 mx-2';

export function sidebarNavItemClass(active: boolean, sidebarOpen: boolean): string {
  const layout = sidebarOpen
    ? 'justify-between px-3 py-2 gap-2.5'
    : 'justify-center px-0 w-10 h-10 mx-auto';
  const state = active
    ? 'text-brand dark:text-blue-400 font-bold'
    : 'text-slate-600 dark:text-slate-300 font-medium hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/75 dark:hover:bg-slate-800/70';
  return `group relative flex items-center ${layout} rounded-xl text-[0.8125rem] leading-tight transition-colors duration-150 select-none ${state}`;
}

export function sidebarIconClass(active: boolean): string {
  return `w-4 h-4 shrink-0 transition-transform duration-150 ${
    active
      ? 'text-brand dark:text-blue-400 scale-105'
      : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-200 group-hover:scale-105'
  }`;
}

export function sidebarBadgeClass(active: boolean, customColor?: string): string {
  if (active) {
    return 'px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-brand/15 dark:bg-brand/25 text-brand dark:text-blue-300 shrink-0 tabular-nums';
  }
  return `px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0 tabular-nums ${
    customColor || 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
  }`;
}

export const SIDEBAR_ACTIVE_PILL =
  'absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r-full bg-brand';

export const SIDEBAR_FOOTER =
  'px-3.5 py-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0';
