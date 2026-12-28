/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React from 'react';
import Link from 'next/link';
import {
  Compass,
  Store,
  Users,
  Layers,
  Settings,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { useTranslation } from '@/components/common';

interface OrgSetupGuideCardProps {
  outletsCount: number;
  staffCount: number;
  activeModulesCount: number;
  onOpenManageStaff: () => void;
}

export function OrgSetupGuideCard({
  outletsCount,
  staffCount,
  activeModulesCount,
  onOpenManageStaff,
}: OrgSetupGuideCardProps) {
  const { translateText } = useTranslation();
  const steps = [
    {
      step: '1',
      title: translateText('Store Outlets & Terminals'),
      desc: translateText('Create physical retail branches and POS register terminals.'),
      completed: outletsCount > 0,
      badge:
        outletsCount > 0
          ? `${outletsCount} ${translateText('Outlets Active')}`
          : translateText('Setup Required'),
      action: (
        <Link
          href="/organization/outlets"
          className="text-xs font-bold text-brand dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
        >
          <span>{translateText('Manage Outlets')}</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      ),
      icon: Store,
      iconBg: 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400',
    },
    {
      step: '2',
      title: translateText('Staff & Dynamic Roles'),
      desc: translateText(
        'Invite store employees and assign permissions (Cashiers, Managers, Accountants).'
      ),
      completed: staffCount > 0,
      badge:
        staffCount > 0
          ? `${staffCount} ${translateText('Team Members')}`
          : translateText('Invite Team'),
      action: (
        <button
          type="button"
          onClick={onOpenManageStaff}
          className="text-xs font-bold text-brand dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
        >
          <span>{translateText('Assign Staff Roles')}</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      ),
      icon: Users,
      iconBg: 'bg-brand-subtle dark:bg-brand/20 text-brand dark:text-blue-400',
    },
    {
      step: '3',
      title: translateText('Subscribed Service Suites'),
      desc: translateText('Launch your licensed modules (POS, Meeting System MMS, Inventory, HRM).'),
      completed: activeModulesCount > 0,
      badge: `${activeModulesCount} ${translateText('Suites Ready')}`,
      action: (
        <a
          href="#business-suites"
          className="text-xs font-bold text-brand dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
        >
          <span>{translateText('View Active Suites')}</span>
          <ArrowRight className="w-3 h-3" />
        </a>
      ),
      icon: Layers,
      iconBg: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    },
    {
      step: '4',
      title: translateText('Branding & Store Settings'),
      desc: translateText(
        'Configure receipt print headers, dual currencies (USD/KHR), and tax rates.'
      ),
      completed: outletsCount > 0,
      badge: outletsCount > 0 ? translateText('Configured') : translateText('Defaults Active'),
      action: (
        <Link
          href="/organization/settings"
          className="text-xs font-bold text-brand dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
        >
          <span>{translateText('Store Settings')}</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      ),
      icon: Settings,
      iconBg: 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
    },
  ];

  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all space-y-4 select-none">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-brand-subtle dark:bg-brand/20 text-brand dark:text-blue-400 flex items-center justify-center font-bold shrink-0 shadow-2xs">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-slate-50 tracking-tight flex items-center gap-2 flex-wrap">
              <span>{translateText('Business Operations Roadmap')}</span>
              <span className="px-2 py-0.5 rounded-full bg-brand-subtle dark:bg-brand/20 text-brand dark:text-blue-300 text-[10px] font-extrabold border border-brand/20 dark:border-brand/30 uppercase">
                {translateText('Getting Started')}
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              {translateText(
                'Essential milestones to operate and scale your enterprise workspace after subscribing.'
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {steps.map((st) => {
          const Icon = st.icon;
          return (
            <div
              key={`setup-step-${st.step}`}
              className={`p-3.5 rounded-2xl border bg-slate-50/70 dark:bg-slate-900/50 transition-colors flex flex-col justify-between ${
                st.completed
                  ? 'border-emerald-300/80 dark:border-emerald-500/30'
                  : 'border-slate-200/70 dark:border-slate-800'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="w-6 h-6 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 font-black text-xs shadow-2xs tabular-nums">
                    {st.step}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                      st.completed
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                        : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {st.completed && (
                      <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />
                    )}
                    <span>{st.badge}</span>
                  </span>
                </div>

                <div className="pt-0.5">
                  <h4 className="font-extrabold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <span
                      className={`w-5 h-5 rounded-md ${st.iconBg} flex items-center justify-center shrink-0`}
                    >
                      <Icon className="w-3 h-3" />
                    </span>
                    <span className="truncate">{st.title}</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-1 leading-relaxed">
                    {st.desc}
                  </p>
                </div>
              </div>

              <div className="pt-2.5 mt-2.5 border-t border-slate-200/60 dark:border-slate-800">
                {st.action}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
