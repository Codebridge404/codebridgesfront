/**
 * Author: Antigravity Team
 * Date: 2026-12-23
 * Task: UX-SUPERADMIN-DASHBOARD-REDESIGN - 100% live dynamic module adoption card backed by platform-modules API
 */

'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
  Layers,
  Monitor,
  Boxes,
  DollarSign,
  Users,
  Briefcase,
  UtensilsCrossed,
  Calendar,
  ShoppingBag,
} from 'lucide-react';
import Link from 'next/link';
import { ModuleAdoptionMetric } from './useSuperAdminDashboard';
import { useTranslation } from '@/components/common';

interface ModuleAdoptionCardProps {
  moduleStats: ModuleAdoptionMetric[];
  isLoading?: boolean;
}

function resolveModuleIcon(id: string) {
  const key = id.toLowerCase();
  if (key.includes('pos')) return Monitor;
  if (key.includes('inventory')) return Boxes;
  if (key.includes('financ')) return DollarSign;
  if (key.includes('hrm') || key.includes('staff')) return Briefcase;
  if (key.includes('crm')) return Users;
  if (key.includes('kds') || key.includes('kitchen')) return UtensilsCrossed;
  if (key.includes('meeting')) return Calendar;
  if (key.includes('shop')) return ShoppingBag;
  return Layers;
}

export function ModuleAdoptionCard({ moduleStats, isLoading = false }: ModuleAdoptionCardProps) {
  const { translateText } = useTranslation();

  if (isLoading) {
    return (
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-[0_2px_8px_rgba(15,23,42,0.03)] animate-pulse h-80 space-y-4">
        <div className="h-5 bg-slate-100 rounded w-40" />
        {[...Array(5)].map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="h-3.5 bg-slate-100 rounded w-3/4" />
            <div className="h-2 bg-slate-100 rounded w-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_22px_-8px_rgba(15,23,42,0.07)] transition-shadow flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-subtle to-indigo-50 text-brand border border-brand-border/50 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">
                {translateText('Module Adoption')}
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                {translateText('Enabled suites across tenants')}
              </p>
            </div>
          </div>
          <Link
            href="/super-admin/platform/modules"
            className="text-xs font-extrabold text-brand hover:text-brand-hover transition-colors shrink-0"
          >
            {translateText('Registry')} →
          </Link>
        </div>

        {moduleStats.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400 font-semibold">
            {translateText('No registered platform modules found.')}
          </div>
        ) : (
          <div className="mt-4 space-y-3.5">
            {moduleStats.slice(0, 7).map((mod) => {
              const pct = Math.min(100, Math.round((mod.count / Math.max(mod.totalOrgs, 1)) * 100) || 0);
              const IconComp = resolveModuleIcon(mod.id);

              return (
                <div key={mod.id} className="space-y-1.5 group">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-2 font-bold text-slate-800 min-w-0">
                      <span className={`w-7 h-7 rounded-lg ${mod.bgColor} ${mod.textColor} flex items-center justify-center shrink-0`}>
                        <IconComp className="w-3.5 h-3.5" />
                      </span>
                      <span className="truncate">{translateText(mod.name)}</span>
                      {!mod.isActive && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 text-[9px] font-black uppercase shrink-0">
                          {translateText('Off')}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 font-semibold text-slate-500 text-[11px] shrink-0 tabular-nums">
                      <span>
                        {mod.count} {translateText('orgs')}
                      </span>
                      <span className="font-black text-slate-900 font-mono">({pct}%)</span>
                    </div>
                  </div>

                  {/* Animated Gradient Progress Bar */}
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(pct, mod.count > 0 ? 4 : 0)}%` }}
                      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                      className={`h-full rounded-full bg-gradient-to-r ${mod.color}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-medium">
        <span>{moduleStats.length} {translateText('Registered Modules')}</span>
        <span className="font-bold text-brand">
          {translateText('Multi-Tenant')}
        </span>
      </div>
    </div>
  );
}
