'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { RefreshCw, Building2, LayoutGrid } from 'lucide-react';
import { getActiveShiftApi, getAuthUser } from '@/lib/api';
import { isOrgAdmin, isSuperAdmin } from '@/lib/rbac';
import { SYSTEM_VERSION_DISPLAY } from '@/lib/version';

import { SidebarNavList } from './SidebarNavList';
import { SIDEBAR_SURFACE } from './sidebarStyles';
import { useTranslation, useResizableSidebar, SidebarResizeHandle } from '@/components/common';

export interface POSSidebarProps {
  sidebarOpen: boolean;
  onToggleSidebar?: () => void;
}

// Compatibility aliases
export type OrganizationSidebarProps = POSSidebarProps;
export type PosSidebarProps = POSSidebarProps;

function SidebarNavContent({ sidebarOpen = true }: { sidebarOpen?: boolean }) {
  const { translateText } = useTranslation();
  const [activeShift, setActiveShift] = useState<any>(null);
  const [canViewWorkspace, setCanViewWorkspace] = useState<boolean>(false);

  useEffect(() => {
    const authUser = getAuthUser();
    setCanViewWorkspace(isOrgAdmin(authUser) || isSuperAdmin(authUser));
  }, []);

  useEffect(() => {
    async function loadDynamicStatus() {
      try {
        const shiftRes = await getActiveShiftApi();
        if (shiftRes?.data?.shift) {
          setActiveShift(shiftRes.data.shift);
        } else {
          setActiveShift(null);
        }
      } catch (err) {
        console.warn('Could not load sidebar status:', err);
      }
    }

    loadDynamicStatus();

    const handleShiftChange = () => {
      loadDynamicStatus();
    };

    window.addEventListener('cb_shift_changed', handleShiftChange);
    return () => {
      window.removeEventListener('cb_shift_changed', handleShiftChange);
    };
  }, []);

  return (
    <div className="flex flex-col h-full">
      <SidebarNavList activeShift={activeShift} sidebarOpen={sidebarOpen} />

      <div className="p-3 border-t border-slate-200/80 bg-transparent text-[11px] text-slate-400 flex items-center justify-between shrink-0">
        {sidebarOpen ? (
          <>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-semibold truncate text-slate-500">{translateText('Core POS')}</span>
              <span className="text-[10px] font-bold text-slate-400 px-1.5 py-0.5 rounded bg-slate-200/60 shrink-0">
                {SYSTEM_VERSION_DISPLAY}
              </span>
            </div>
            <Link
              href={canViewWorkspace ? '/organization/dashboard' : '/launchpad'}
              className="text-[11px] font-bold text-slate-500 hover:text-brand flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
              title={translateText(canViewWorkspace ? 'Return to Organization Dashboard' : 'Return to Launchpad')}
            >
              {canViewWorkspace ? <Building2 className="w-3.5 h-3.5" /> : <LayoutGrid className="w-3.5 h-3.5" />}
              <span>{translateText(canViewWorkspace ? 'Workspace' : 'Launchpad')}</span>
            </Link>
          </>
        ) : (
          <Link
            href={canViewWorkspace ? '/organization/dashboard' : '/launchpad'}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:text-brand hover:bg-slate-100 transition-colors mx-auto"
            title={translateText(canViewWorkspace ? 'Return to Organization Dashboard' : 'Return to Launchpad')}
          >
            {canViewWorkspace ? <Building2 className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
          </Link>
        )}
      </div>
    </div>
  );
}

export function POSSidebar({ sidebarOpen = true }: POSSidebarProps) {
  const { isDragging, sidebarStyle, handleMouseDown, resetWidth } = useResizableSidebar(sidebarOpen);

  return (
    <aside
      style={sidebarStyle}
      className={`${SIDEBAR_SURFACE} overflow-hidden ${
        isDragging ? 'transition-none' : 'transition-all duration-300'
      }`}
    >
      <Suspense
        fallback={
          <div className="p-4 text-xs text-slate-400 flex items-center gap-2">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-brand" />
            <span>Loading navigation...</span>
          </div>
        }
      >
        <SidebarNavContent sidebarOpen={sidebarOpen} />
      </Suspense>
      <SidebarResizeHandle
        sidebarOpen={sidebarOpen}
        isDragging={isDragging}
        onMouseDown={handleMouseDown}
        onDoubleClick={resetWidth}
      />
    </aside>
  );
}

// Aliases for seamless compatibility
export const PosSidebar = POSSidebar;
export const OrganizationSidebar = POSSidebar;
