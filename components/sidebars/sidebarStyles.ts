/**
 * Author: Antigravity Team
 * Date: 2026-12-05
 * Task: Unified Crisp Minimal Light Sidebar Design Tokens
 */

export const SIDEBAR_SURFACE =
  'relative h-full bg-white border-r border-slate-200/75 flex flex-col shrink-0 select-none z-20';

export const SIDEBAR_SECTION_TITLE =
  'px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400/90 mb-1.5 truncate';

export const SIDEBAR_DIVIDER = 'h-px bg-slate-100 my-2.5 mx-2';

export function sidebarNavItemClass(active: boolean, sidebarOpen: boolean): string {
  const layout = sidebarOpen
    ? 'justify-between px-3 py-2 gap-2.5'
    : 'justify-center px-0 w-10 h-10 mx-auto';
  const state = active
    ? 'bg-brand/8 text-brand font-semibold'
    : 'text-slate-600 font-medium hover:text-slate-900 hover:bg-slate-100/70';
  return `group relative flex items-center ${layout} rounded-xl text-[13px] leading-tight transition-colors duration-150 select-none ${state}`;
}

export function sidebarIconClass(active: boolean): string {
  return `w-[17px] h-[17px] shrink-0 transition-colors duration-150 ${
    active ? 'text-brand' : 'text-slate-400 group-hover:text-slate-600'
  }`;
}

export function sidebarBadgeClass(active: boolean, customColor?: string): string {
  if (active) {
    return 'px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-brand/12 text-brand shrink-0';
  }
  return `px-1.5 py-0.5 rounded-md text-[10px] font-semibold shrink-0 ${
    customColor || 'bg-slate-100 text-slate-500'
  }`;
}

export const SIDEBAR_ACTIVE_PILL =
  'absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r-full bg-brand';

export const SIDEBAR_FOOTER = 'px-3.5 py-3 border-t border-slate-100 bg-white shrink-0';
