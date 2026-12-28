/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React from 'react';
import Link from 'next/link';
import { Building2, Plus, MapPin, ArrowRight } from 'lucide-react';
import { useTranslation } from '@/components/common';

interface OrgOutletsPreviewProps {
  outlets: any[];
  loading?: boolean;
}

export function OrgOutletsPreview({ outlets, loading }: OrgOutletsPreviewProps) {
  const { translateText } = useTranslation();
  const displayOutlets = outlets.slice(0, 4);

  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all flex flex-col justify-between space-y-3 select-none">
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-50 tracking-tight">
                {translateText('Store Outlets & Hubs')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {translateText('Physical registers and retail branches')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/30 tabular-nums">
              {outlets.length} {translateText('Active')}
            </span>
            <Link
              href="/organization/outlets"
              className="p-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title={translateText('Add New Outlet')}
            >
              <Plus className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="py-6 text-center text-xs text-slate-400 dark:text-slate-500 font-medium animate-pulse">
            {translateText('Loading store locations from live cloud database...')}
          </div>
        ) : displayOutlets.length === 0 ? (
          <div className="py-6 text-center space-y-2 rounded-2xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800">
            <div className="w-9 h-9 rounded-2xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {translateText('No store outlets registered yet.')}
            </p>
            <Link
              href="/organization/outlets"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand text-white text-xs font-bold shadow-xs hover:bg-brand-hover transition-all active:scale-[0.98]"
            >
              <Plus className="w-3 h-3" />
              <span>{translateText('Create First Store')}</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {displayOutlets.map((outlet, idx) => (
              <div
                key={`outlet-preview-${outlet.id ?? idx}-${idx}`}
                className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-900/50 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-black text-slate-900 dark:text-slate-100 truncate">
                      {outlet.name}
                    </p>
                    {outlet.code && (
                      <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-[9px] font-mono font-bold text-slate-700 dark:text-slate-300">
                        {outlet.code}
                      </span>
                    )}
                  </div>
                  {outlet.address && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" />
                      <span className="truncate">{outlet.address}</span>
                    </p>
                  )}
                </div>
                {outlet.phone && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono hidden sm:inline-block shrink-0">
                    {outlet.phone}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <Link
          href="/organization/outlets"
          className="w-full flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-brand dark:hover:text-blue-400 transition-colors"
        >
          <span>{translateText('Manage All Store Locations')}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
