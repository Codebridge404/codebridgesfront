/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React from 'react';
import Link from 'next/link';
import { Users, UserPlus, ArrowRight } from 'lucide-react';
import { useTranslation } from '@/components/common';

interface OrgStaffPreviewProps {
  staff: any[];
  loading?: boolean;
  onOpenManageStaff?: () => void;
}

export function OrgStaffPreview({ staff, loading, onOpenManageStaff }: OrgStaffPreviewProps) {
  const { translateText } = useTranslation();
  const displayStaff = staff.slice(0, 4);

  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all flex flex-col justify-between space-y-3 select-none">
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-brand-subtle dark:bg-brand/20 text-brand dark:text-blue-400 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-50 tracking-tight">
                {translateText('Workspace Staff Roster')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {translateText('Active team and store permissions')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-subtle dark:bg-brand/20 text-brand dark:text-blue-300 border border-brand/20 dark:border-brand/30 tabular-nums">
              {staff.length} {translateText('Members')}
            </span>
            {onOpenManageStaff ? (
              <button
                type="button"
                onClick={onOpenManageStaff}
                className="p-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                title={translateText('Add Staff Member')}
              >
                <UserPlus className="w-3.5 h-3.5" />
              </button>
            ) : (
              <Link
                href="/organization/staff"
                className="p-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                title={translateText('Manage Staff')}
              >
                <UserPlus className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>

        {loading ? (
          <div className="py-6 text-center text-xs text-slate-400 dark:text-slate-500 font-medium animate-pulse">
            {translateText('Synchronizing team roster from live cloud database...')}
          </div>
        ) : displayStaff.length === 0 ? (
          <div className="py-6 text-center space-y-2 rounded-2xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800">
            <div className="w-9 h-9 rounded-2xl bg-brand-subtle dark:bg-brand/20 text-brand dark:text-blue-400 mx-auto flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {translateText('No team members invited yet.')}
            </p>
            {onOpenManageStaff ? (
              <button
                type="button"
                onClick={onOpenManageStaff}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand text-white text-xs font-bold shadow-xs hover:bg-brand-hover transition-all cursor-pointer active:scale-[0.98]"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{translateText('Invite First Staff')}</span>
              </button>
            ) : (
              <Link
                href="/organization/staff"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand text-white text-xs font-bold shadow-xs hover:bg-brand-hover transition-all active:scale-[0.98]"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{translateText('Invite First Staff')}</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {displayStaff.map((member, idx) => (
              <div
                key={`staff-preview-${member.id ?? idx}-${idx}`}
                className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-900/50 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand to-blue-600 text-white font-black text-xs flex items-center justify-center shrink-0 uppercase shadow-2xs">
                    {member.name?.[0] || 'U'}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 dark:text-slate-100 truncate">
                      {member.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                      {member.email}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-300 capitalize">
                    {member.role ? member.role.replace('_', ' ') : translateText('Staff')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <Link
          href="/organization/staff"
          className="w-full flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-brand dark:hover:text-blue-400 transition-colors"
        >
          <span>{translateText('Manage Team & Permissions')}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
