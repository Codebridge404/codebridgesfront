/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Merge platform/users & security/users into unified sortable UserTable with Dark Mode
 */

'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { resolveMediaUrl, getUserInitials } from '@/lib/mediaUtils';
import { useTranslation } from '@/components/common';
import {
  Users,
  Shield,
  Lock,
  Building2,
  KeyRound,
  Edit3,
  Phone,
  Store,
  Calendar,
  Check,
  Copy,
  Eye,
  CheckCircle2,
  Ban,
  Trash2,
  X,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ShieldCheck,
  MailCheck,
  MailWarning,
  Languages,
  Clock,
} from 'lucide-react';

export type UserSortField = 'name' | 'email' | 'role' | 'tenant' | 'status' | 'created_at';
export type UserSortOrder = 'asc' | 'desc';

interface UserTableProps {
  users: any[];
  loading: boolean;
  selectedUserIds: Array<number | string>;
  sortField?: UserSortField;
  sortOrder?: UserSortOrder;
  onSort?: (field: UserSortField) => void;
  onToggleSelectUser: (id: number | string) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onBulkActivate: () => void;
  onBulkDeactivate: () => void;
  onBulkDelete: () => void;
  onViewUser: (user: any) => void;
  onResetPassword: (user: any) => void;
  onEditUser: (user: any) => void;
  onToggleStatus: (user: any) => void;
  onDeleteUser: (id: number | string, name: string) => void;
  tenantMap?: Map<string, string>;
  currentUserId?: number | string | null;
}

export function UserTable({
  users,
  loading,
  selectedUserIds,
  sortField = 'created_at',
  sortOrder = 'desc',
  onSort,
  onToggleSelectUser,
  onSelectAll,
  onClearSelection,
  onBulkActivate,
  onBulkDeactivate,
  onBulkDelete,
  onViewUser,
  onResetPassword,
  onEditUser,
  onToggleStatus,
  onDeleteUser,
  tenantMap,
  currentUserId,
}: UserTableProps) {
  const { translateText } = useTranslation();
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const headerCheckboxRef = useRef<HTMLInputElement>(null);

  const isAllSelected = users.length > 0 && selectedUserIds.length === users.length;
  const isPartiallySelected = selectedUserIds.length > 0 && selectedUserIds.length < users.length;

  useEffect(() => {
    if (headerCheckboxRef.current) {
      headerCheckboxRef.current.indeterminate = isPartiallySelected;
    }
  }, [isPartiallySelected]);

  const handleCopyEmail = (email: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(email);
    setCopiedEmail(email);
    setTimeout(() => setCopiedEmail(null), 2000);
  };

  const getRoleBadgeStyle = (role: string) => {
    switch (role) {
      case 'super_admin':
        return 'bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30';
      case 'organization':
      case 'admin':
      case 'administrator':
      case 'owner':
        return 'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30';
      case 'outlet_manager':
      case 'manager':
        return 'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30';
      case 'supervisor':
        return 'bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30';
      case 'cashier':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
      case 'inventory_clerk':
        return 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
      case 'accountant':
        return 'bg-teal-50 text-teal-700 border-teal-200/80 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30';
      case 'meeting_organizer':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30';
      case 'employee':
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
    }
  };

  const renderSortIcon = (field: UserSortField) => {
    if (!onSort) return null;
    if (sortField !== field) {
      return <ArrowUpDown className="w-3 h-3 text-slate-300 dark:text-slate-600" />;
    }
    return sortOrder === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-blue-600 dark:text-blue-400" />
    ) : (
      <ArrowDown className="w-3 h-3 text-blue-600 dark:text-blue-400" />
    );
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col font-sans relative">
      {loading ? (
        <div className="p-14 text-center text-xs text-slate-500 dark:text-slate-400 font-bold space-y-2">
          <div className="w-5 h-5 rounded-full border-2 border-blue-600 dark:border-blue-400 border-t-transparent animate-spin mx-auto" />
          <p>{translateText('Querying live user records across microservices...')}</p>
        </div>
      ) : users.length === 0 ? (
        <div className="p-16 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <p className="text-sm text-slate-900 dark:text-slate-100 font-extrabold">
            {translateText('No user accounts found')}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText('Try adjusting your search query, role filter, or organization scope.')}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[1920px]">
            <thead className="bg-slate-50/90 dark:bg-slate-900/80 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200/80 dark:border-slate-800 select-none whitespace-nowrap">
              <tr>
                {/* 0. Selection Checkbox */}
                <th scope="col" className="w-[46px] px-3.5 py-3 text-center">
                  <input
                    ref={headerCheckboxRef}
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={onSelectAll}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    title={
                      isAllSelected
                        ? translateText('Deselect all users')
                        : translateText('Select all users')
                    }
                  />
                </th>

                {/* 1. User Account & Identity */}
                <th scope="col" className="px-4 py-3 min-w-[215px]">
                  <button
                    type="button"
                    onClick={() => onSort?.('name')}
                    className="inline-flex items-center gap-1.5 uppercase cursor-pointer hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                  >
                    <span>{translateText('User Account & Identity')}</span>
                    {renderSortIcon('name')}
                  </button>
                </th>

                {/* 2. Email Address */}
                <th scope="col" className="px-4 py-3 min-w-[215px]">
                  <button
                    type="button"
                    onClick={() => onSort?.('email')}
                    className="inline-flex items-center gap-1.5 uppercase cursor-pointer hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                  >
                    <span>{translateText('Email Address')}</span>
                    {renderSortIcon('email')}
                  </button>
                </th>

                {/* 3. Phone Contact */}
                <th scope="col" className="px-4 py-3 min-w-[140px]">
                  {translateText('Phone Contact')}
                </th>

                {/* 4. Role (RBAC) */}
                <th scope="col" className="px-4 py-3 min-w-[160px]">
                  <button
                    type="button"
                    onClick={() => onSort?.('role')}
                    className="inline-flex items-center gap-1.5 uppercase cursor-pointer hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                  >
                    <span>{translateText('Assigned Role (RBAC)')}</span>
                    {renderSortIcon('role')}
                  </button>
                </th>

                {/* 5. Organization / Tenant */}
                <th scope="col" className="px-4 py-3 min-w-[185px]">
                  <button
                    type="button"
                    onClick={() => onSort?.('tenant')}
                    className="inline-flex items-center gap-1.5 uppercase cursor-pointer hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                  >
                    <span>{translateText('Organization / Tenant')}</span>
                    {renderSortIcon('tenant')}
                  </button>
                </th>

                {/* 6. Store Outlet */}
                <th scope="col" className="px-4 py-3 min-w-[145px]">
                  {translateText('Store Outlet')}
                </th>

                {/* 7. POS PIN */}
                <th scope="col" className="px-4 py-3 min-w-[110px]">
                  {translateText('POS PIN')}
                </th>

                {/* 8. Email Verified */}
                <th scope="col" className="px-4 py-3 min-w-[130px]">
                  {translateText('Email Verified')}
                </th>

                {/* 9. 2FA Security */}
                <th scope="col" className="px-4 py-3 min-w-[115px]">
                  {translateText('2FA')}
                </th>

                {/* 10. Language */}
                <th scope="col" className="px-4 py-3 min-w-[95px]">
                  {translateText('Language')}
                </th>

                {/* 11. Status */}
                <th scope="col" className="px-4 py-3 min-w-[125px]">
                  <button
                    type="button"
                    onClick={() => onSort?.('status')}
                    className="inline-flex items-center gap-1.5 uppercase cursor-pointer hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                  >
                    <span>{translateText('Status')}</span>
                    {renderSortIcon('status')}
                  </button>
                </th>

                {/* 12. Registered At */}
                <th scope="col" className="px-4 py-3 min-w-[135px]">
                  <button
                    type="button"
                    onClick={() => onSort?.('created_at')}
                    className="inline-flex items-center gap-1.5 uppercase cursor-pointer hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                  >
                    <span>{translateText('Registered At')}</span>
                    {renderSortIcon('created_at')}
                  </button>
                </th>

                {/* 13. Last Updated */}
                <th scope="col" className="px-4 py-3 min-w-[135px]">
                  {translateText('Last Updated')}
                </th>

                {/* 14. Actions (Sticky Right) */}
                <th
                  scope="col"
                  className="px-4 py-3 text-right sticky right-0 z-10 bg-slate-50 dark:bg-slate-900 border-l border-slate-200/70 dark:border-slate-800 shadow-[-6px_0_12px_-8px_rgba(15,23,42,0.12)]"
                >
                  {translateText('Actions')}
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-medium text-slate-700 dark:text-slate-200 bg-transparent">
              {users.map((user, idx) => {
                const isActive = user.is_active === 1 || user.is_active === true;
                const isSelected = selectedUserIds.includes(user.id);
                const isSelf = currentUserId != null && String(user.id) === String(currentUserId);
                const orgName =
                  user.tenant_name ||
                  (tenantMap && user.tenant_id ? tenantMap.get(String(user.tenant_id)) : null) ||
                  (user.tenant_id
                    ? `${translateText('Organization')} #${user.tenant_id}`
                    : translateText('CodeBridges Platform (Root)'));

                return (
                  <tr
                    key={user.id ? `user-row-${user.id}` : idx}
                    className={`transition-colors group cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/50 dark:bg-blue-500/10 hover:bg-blue-50/80 dark:hover:bg-blue-500/15'
                        : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/45'
                    }`}
                    onClick={() => onViewUser(user)}
                  >
                    {/* 0. Selection Checkbox */}
                    <td
                      className="px-3.5 py-3.5 text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggleSelectUser(user.id)}
                        className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                    </td>

                    {/* 1. User Account & Identity */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-black flex items-center justify-center text-xs shrink-0 shadow-xs uppercase overflow-hidden select-none">
                          <span>{getUserInitials(user.name)}</span>
                          {resolveMediaUrl(
                            user.avatar_url || user.avatar || user.photo_url || user.logo_url
                          ) && (
                            <img
                              src={
                                resolveMediaUrl(
                                  user.avatar_url || user.avatar || user.photo_url || user.logo_url
                                )!
                              }
                              alt={user.name || 'User avatar'}
                              className="absolute inset-0 w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-extrabold text-slate-900 dark:text-slate-50 text-xs truncate">
                            {user.name || 'Unnamed User'}
                          </p>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono truncate" title={user.uuid || undefined}>
                            ID #{user.id}
                            {user.uuid ? ` · ${String(user.uuid).slice(0, 8)}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* 2. Email Address */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {user.email || '—'}
                        </span>
                        {user.email && (
                          <button
                            type="button"
                            onClick={(e) => handleCopyEmail(user.email, e)}
                            className="p-1 rounded-md text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors opacity-0 group-hover:opacity-100 cursor-pointer shrink-0"
                            title={translateText('Copy email address')}
                          >
                            {copiedEmail === user.email ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </td>

                    {/* 3. Phone Contact */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {user.phone ? (
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{user.phone}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500">—</span>
                      )}
                    </td>

                    {/* 4. Role (RBAC) */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border tracking-wider ${getRoleBadgeStyle(
                          user.role
                        )}`}
                      >
                        <Shield className="w-3 h-3" />
                        <span className="truncate max-w-[130px]">
                          {user.role_name || (user.role || 'employee').replace(/_/g, ' ')}
                        </span>
                      </span>
                    </td>

                    {/* 5. Organization / Tenant */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5 text-xs text-slate-800 dark:text-slate-100">
                        <Building2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span className="font-bold truncate max-w-[160px]">{orgName}</span>
                      </div>
                    </td>

                    {/* 6. Store Outlet */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                        <Store className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[130px]">
                          {user.outlet_name || translateText('All Outlets')}
                        </span>
                      </span>
                    </td>

                    {/* 7. POS PIN */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {user.pin_code ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-[10px] font-mono">
                          <Lock className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                          <span>{translateText('PIN Set')}</span>
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 dark:text-slate-500">
                          {translateText('None')}
                        </span>
                      )}
                    </td>

                    {/* 8. Email Verified */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {user.is_email_verified || user.email_verified_at ? (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30"
                          title={
                            user.email_verified_at
                              ? new Date(user.email_verified_at).toLocaleString()
                              : undefined
                          }
                        >
                          <MailCheck className="w-3 h-3" />
                          <span>{translateText('Verified')}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30">
                          <MailWarning className="w-3 h-3" />
                          <span>{translateText('Unverified')}</span>
                        </span>
                      )}
                    </td>

                    {/* 9. 2FA Security */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {user.two_factor_enabled ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30">
                          <ShieldCheck className="w-3 h-3" />
                          <span>{translateText('Enabled')}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500 border border-slate-200/80 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700">
                          <span>{translateText('Off')}</span>
                        </span>
                      )}
                    </td>

                    {/* 10. Preferred Language */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-[10px] uppercase">
                        <Languages className="w-3 h-3 text-slate-400" />
                        <span>{(user.preferred_language || 'en').toUpperCase()}</span>
                      </span>
                    </td>

                    {/* 11. Status with Quick Toggle */}
                    <td
                      className="px-4 py-3.5 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleStatus(user)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider transition-all cursor-pointer ${
                          isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30 dark:hover:bg-emerald-500/25'
                            : 'bg-amber-50 text-amber-700 border-amber-200/80 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 dark:hover:bg-amber-500/25'
                        }`}
                        title={
                          isActive
                            ? translateText('Click to Suspend Account (Revoke Sign-in Access)')
                            : translateText('Click to Activate Account (Grant Sign-in Access)')
                        }
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isActive ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                        />
                        <span>{isActive ? translateText('Active') : translateText('Suspended')}</span>
                      </button>
                    </td>

                    {/* 12. Registered At */}
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>
                          {user.created_at
                            ? new Date(user.created_at).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })
                            : '—'}
                        </span>
                      </span>
                    </td>

                    {/* 13. Last Updated */}
                    <td className="px-4 py-3.5 whitespace-nowrap text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>
                          {user.updated_at
                            ? new Date(user.updated_at).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })
                            : '—'}
                        </span>
                      </span>
                    </td>

                    {/* 14. Actions (Sticky Right) */}
                    <td
                      className={`px-4 py-3.5 sticky right-0 z-10 border-l border-slate-100 dark:border-slate-800/80 shadow-[-6px_0_12px_-8px_rgba(15,23,42,0.12)] transition-colors ${
                        isSelected
                          ? 'bg-blue-50 dark:bg-slate-900'
                          : 'bg-white dark:bg-[#111827] group-hover:bg-slate-50 dark:group-hover:bg-slate-800/95'
                      }`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onViewUser(user)}
                          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          title={translateText('View Complete User Profile')}
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onResetPassword(user)}
                          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 transition-colors cursor-pointer"
                          title={translateText('Reset Master Password')}
                        >
                          <KeyRound className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onEditUser(user)}
                          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/15 transition-colors cursor-pointer"
                          title={translateText('Edit User Details & Roles')}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        {isSelf ? (
                          <span
                            className="p-1.5 rounded-lg text-slate-300 dark:text-slate-600 cursor-not-allowed"
                            title={translateText('You cannot delete your own active account')}
                          >
                            <Lock className="w-4 h-4" />
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onDeleteUser(user.id, user.name)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
                            title={translateText('Permanently Delete User Account')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer */}
      {!loading && users.length > 0 && (
        <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>
            {translateText('Showing')}{' '}
            <strong className="text-slate-900 dark:text-slate-100 font-bold">{users.length}</strong>{' '}
            {translateText('user accounts')}
          </span>
          {selectedUserIds.length > 0 && (
            <span className="font-bold text-blue-600 dark:text-blue-400">
              {selectedUserIds.length} {translateText('selected')}
            </span>
          )}
        </div>
      )}

      {/* Floating Bulk Actions Dock */}
      <AnimatePresence>
        {selectedUserIds.length > 0 && (
          <div className="fixed bottom-6 inset-x-0 mx-auto max-w-2xl z-40 px-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.96 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/90 text-slate-800 dark:text-slate-100 p-3 sm:p-3.5 rounded-2xl shadow-2xl flex items-center justify-between gap-3 pointer-events-auto"
            >
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400" />
                <span className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-extrabold text-xs">
                  {selectedUserIds.length}{' '}
                  {selectedUserIds.length === 1 ? translateText('user') : translateText('users')}{' '}
                  {translateText('selected')}
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={onBulkActivate}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{translateText('Activate')}</span>
                </button>

                <button
                  type="button"
                  onClick={onBulkDeactivate}
                  className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>{translateText('Suspend')}</span>
                </button>

                <button
                  type="button"
                  onClick={onBulkDelete}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{translateText('Delete')}</span>
                </button>

                <button
                  type="button"
                  onClick={onClearSelection}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                  title={translateText('Clear all selection')}
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{translateText('Clear')}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
