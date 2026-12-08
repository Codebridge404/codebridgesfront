/**
 * Author: Antigravity Team
 * Date: 2026-12-08
 * Task: Redesign User Management header and KPI cards to compact OONE Enterprise Light Mode
 */

'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, UserPlus, Users, CheckCircle2, Shield } from 'lucide-react';
import { useTranslation } from '@/components/common';

interface UserStatsHeaderProps {
  totalUsers: number;
  activeUsersCount: number;
  superAdminsCount: number;
  onOpenPermissionsModal?: () => void;
  onOpenCreateModal: () => void;
  onOpenInviteModal?: () => void;
}

export function UserStatsHeader({
  totalUsers,
  activeUsersCount,
  superAdminsCount,
  onOpenCreateModal,
  onOpenInviteModal,
}: UserStatsHeaderProps) {
  const { translateText } = useTranslation();

  return (
    <div className="space-y-2.5">
      {/* Compact OONE Command Header */}
      <div className="bg-white border border-slate-200/80 rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-brand-subtle text-brand border border-brand-border/60 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4.5 h-4.5 text-brand" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-black text-slate-900 tracking-tight truncate">
              {translateText('User Management')}
            </h1>
            <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">
              {translateText('Manage operational staff accounts, access credentials, and role permission boundaries')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {onOpenInviteModal && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={onOpenInviteModal}
              className="px-3 py-1.5 rounded-xl bg-brand-subtle hover:bg-brand-subtle/80 border border-brand-border/60 text-brand font-bold text-xs shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{translateText('Invite Link')}</span>
            </motion.button>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={onOpenCreateModal}
            className="px-3.5 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{translateText('Add New User')}</span>
          </motion.button>
        </div>
      </div>

      {/* Compact Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <motion.div
          whileHover={{ y: -2 }}
          className="px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:border-brand-border flex items-center justify-between gap-2 transition-colors select-none"
        >
          <div className="min-w-0">
            <p className="text-[0.6875rem] font-bold text-slate-500 truncate">
              {translateText('Total Staff Registered')}
            </p>
            <h4 className="text-lg font-black text-slate-900 leading-snug">{totalUsers}</h4>
          </div>
          <div className="w-8 h-8 rounded-xl bg-brand-subtle text-brand border border-brand-border/60 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className="px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:border-emerald-300 flex items-center justify-between gap-2 transition-colors select-none"
        >
          <div className="min-w-0">
            <p className="text-[0.6875rem] font-bold text-slate-500 truncate">
              {translateText('Active User Accounts')}
            </p>
            <h4 className="text-lg font-black text-slate-900 leading-snug">{activeUsersCount}</h4>
          </div>
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/70 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className="px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:border-violet-300 flex items-center justify-between gap-2 transition-colors select-none"
        >
          <div className="min-w-0">
            <p className="text-[0.6875rem] font-bold text-slate-500 truncate">
              {translateText('Admins & Super Admins')}
            </p>
            <h4 className="text-lg font-black text-slate-900 leading-snug">{superAdminsCount}</h4>
          </div>
          <div className="w-8 h-8 rounded-xl bg-violet-50 text-violet-600 border border-violet-200/70 flex items-center justify-center shrink-0">
            <Shield className="w-4 h-4" />
          </div>
        </motion.div>
      </div>
    </div>
  );
}
