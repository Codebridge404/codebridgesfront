/**
 * Author: Antigravity Team
 * Date: 2026-12-07
 * Task: Super Admin QA Fixes — Cross-Tenant Users pinned column, full info scroll, 1-row role, icon-only Master Actions
 */

'use client';

import React from 'react';
import {
  Building2,
  Store,
  Key,
  Ban,
  UserCheck,
  Loader2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Check,
  Eye,
  User,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { CrossTenantUser, getRoleBadge } from './types';
import { resolveMediaUrl, getUserInitials } from '@/lib/mediaUtils';
import { useTranslation } from '@/components/common';

export type SortField = 'name' | 'role' | 'tenant_name' | 'is_active' | 'created_at';
export type SortOrder = 'asc' | 'desc';

interface CrossTenantUsersTableProps {
  loading: boolean;
  users: CrossTenantUser[];
  sortField: SortField;
  sortOrder: SortOrder;
  onSort: (field: SortField) => void;
  selectedIds: (string | number)[];
  onToggleSelect: (id: string | number) => void;
  onToggleSelectAll: () => void;
  onResetPassword: (email: string, id: string | number) => void;
  onToggleActive: (id: string | number, currentActive: boolean | number) => void;
  onDeleteUser?: (id: string | number, name: string) => void;
  onViewUser?: (user: CrossTenantUser) => void;
  currentUserId?: string | number | null;
}

export function CrossTenantUsersTable({
  loading,
  users,
  sortField,
  sortOrder,
  onSort,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onResetPassword,
  onToggleActive,
  onDeleteUser,
  onViewUser,
  currentUserId,
}: CrossTenantUsersTableProps) {
  const { translateText } = useTranslation();
  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-8 h-8 text-brand animate-spin" />
        <p className="text-xs font-bold text-slate-500">
          {translateText('Querying live users from `auth-service` API...')}
        </p>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="py-16 text-center space-y-2">
        <UserCheck className="w-10 h-10 text-slate-300 mx-auto" />
        <p className="text-sm font-extrabold text-slate-700">
          {translateText('No matching users found')}
        </p>
        <p className="text-xs text-slate-400">
          {translateText('Try adjusting your search query, tenant selection, or role filter.')}
        </p>
      </div>
    );
  }

  const isAllSelected = users.length > 0 && users.every((u) => selectedIds.includes(u.id));
  const isPartiallySelected = selectedIds.length > 0 && !isAllSelected;

  const renderSortIndicator = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3 h-3 text-slate-300 group-hover:text-slate-500 transition-colors" />;
    }
    return sortOrder === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-brand" />
    ) : (
      <ArrowDown className="w-3 h-3 text-brand" />
    );
  };

  return (
    <div className="w-full overflow-x-auto custom-scrollbar">
      <table className="w-full min-w-[1160px] text-left text-xs border-collapse">
        <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-400 uppercase tracking-wider font-black text-[0.6875rem]">
          <tr>
            <th className="px-4 py-3.5 w-12 min-w-[48px] text-center whitespace-nowrap">
              <input
                type="checkbox"
                checked={isAllSelected}
                ref={(el) => {
                  if (el) el.indeterminate = isPartiallySelected;
                }}
                onChange={onToggleSelectAll}
                className="w-4 h-4 rounded text-brand focus:ring-brand border-slate-300 cursor-pointer"
                title={translateText('Select all matching users')}
              />
            </th>
            <th
              className="sticky left-0 z-30 bg-slate-50 px-5 py-4 min-w-[230px] cursor-pointer hover:bg-slate-100/80 transition-colors group select-none whitespace-nowrap border-r border-slate-200/80 shadow-[2px_0_6px_-2px_rgba(15,23,42,0.06)]"
              onClick={() => onSort('name')}
            >
              <div className="flex items-center gap-1.5">
                <span>{translateText('User Account')}</span>
                {renderSortIndicator('name')}
              </div>
            </th>
            <th
              className="px-5 py-4 min-w-[160px] cursor-pointer hover:bg-slate-100/60 transition-colors group select-none whitespace-nowrap"
              onClick={() => onSort('role')}
            >
              <div className="flex items-center gap-1.5">
                <span>{translateText('Assigned Role')}</span>
                {renderSortIndicator('role')}
              </div>
            </th>
            <th className="px-5 py-4 min-w-[130px] whitespace-nowrap">
              <span>{translateText('Phone')}</span>
            </th>
            <th
              className="px-5 py-4 min-w-[220px] cursor-pointer hover:bg-slate-100/60 transition-colors group select-none whitespace-nowrap"
              onClick={() => onSort('tenant_name')}
            >
              <div className="flex items-center gap-1.5">
                <span>{translateText('Tenant Organization & Outlet')}</span>
                {renderSortIndicator('tenant_name')}
              </div>
            </th>
            <th
              className="px-5 py-4 min-w-[110px] cursor-pointer hover:bg-slate-100/60 transition-colors group select-none whitespace-nowrap"
              onClick={() => onSort('is_active')}
            >
              <div className="flex items-center gap-1.5">
                <span>{translateText('Status')}</span>
                {renderSortIndicator('is_active')}
              </div>
            </th>
            <th className="px-5 py-4 min-w-[120px] whitespace-nowrap">
              <span>{translateText('Security')}</span>
            </th>
            <th
              className="px-5 py-4 min-w-[125px] cursor-pointer hover:bg-slate-100/60 transition-colors group select-none whitespace-nowrap"
              onClick={() => onSort('created_at')}
            >
              <div className="flex items-center gap-1.5">
                <span>{translateText('Created Date')}</span>
                {renderSortIndicator('created_at')}
              </div>
            </th>
            <th className="px-5 py-4 text-right min-w-[155px] whitespace-nowrap">{translateText('Master Actions')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
          {users.map((u) => {
            const isSelected = selectedIds.includes(u.id);
            const isSelf = currentUserId != null && String(u.id) === String(currentUserId);
            const stickyBg = isSelected ? 'bg-brand/[0.04] group-hover:bg-brand/[0.08]' : 'bg-white group-hover:bg-slate-50';
            return (
              <tr
                key={u.id}
                className={`group transition-colors ${
                  isSelected ? 'bg-brand/5 hover:bg-brand/10' : 'hover:bg-slate-50/80'
                }`}
              >
                <td className="px-4 py-4 text-center whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggleSelect(u.id)}
                    className="w-4 h-4 rounded text-brand focus:ring-brand border-slate-300 cursor-pointer"
                  />
                </td>
                <td className={`sticky left-0 z-20 px-5 py-4 whitespace-nowrap border-r border-slate-100 shadow-[2px_0_6px_-2px_rgba(15,23,42,0.06)] transition-colors ${stickyBg}`}>
                  <div
                    className={`flex items-center gap-3 ${onViewUser ? 'cursor-pointer group/user' : ''}`}
                    onClick={() => onViewUser && onViewUser(u)}
                    title={onViewUser ? translateText('Click to display full user profile') : undefined}
                  >
                    <div className="relative w-8 h-8 rounded-xl bg-brand-subtle text-brand border border-brand-border/60 flex items-center justify-center font-black text-xs shadow-2xs shrink-0 overflow-hidden select-none">
                      <span>{getUserInitials(u.name)}</span>
                      {resolveMediaUrl(u.avatar_url || (u as any).avatar || (u as any).photo_url) && (
                        <img
                          src={resolveMediaUrl(u.avatar_url || (u as any).avatar || (u as any).photo_url)!}
                          alt={u.name}
                          className="absolute inset-0 w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className={`font-extrabold text-slate-900 whitespace-nowrap ${onViewUser ? 'group-hover/user:text-brand group-hover/user:underline' : ''} transition-colors`}>
                        {u.name}
                      </p>
                      <p className="text-[11px] text-slate-400 font-mono whitespace-nowrap">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-full text-[10px] font-extrabold border uppercase ${getRoleBadge(
                      u.role
                    )}`}
                  >
                    {(u.role_name || u.role || 'user').replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="px-5 py-4 whitespace-nowrap font-mono text-[11px] text-slate-600">
                  {u.phone || '—'}
                </td>
                <td className="px-5 py-4 whitespace-nowrap">
                  <div>
                    <p className="font-extrabold text-slate-900 flex items-center gap-1.5 whitespace-nowrap">
                      <Building2 className="w-3.5 h-3.5 text-brand shrink-0" />
                      <span>{u.tenant_name || 'CodeBridges Platform'}</span>
                    </p>
                    {u.outlet_name && (
                      <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5 whitespace-nowrap">
                        <Store className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{u.outlet_name}</span>
                      </p>
                    )}
                  </div>
                </td>
                <td className="px-5 py-4 whitespace-nowrap">
                  {u.is_active ? (
                    <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-extrabold border border-emerald-200">
                      {translateText('Active')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 text-[10px] font-extrabold border border-amber-200">
                      {translateText('Suspended')}
                    </span>
                  )}
                </td>
                <td className="px-5 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                        u.two_factor_enabled
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-50 text-slate-400 border-slate-200'
                      }`}
                    >
                      {u.two_factor_enabled ? '2FA ON' : '2FA OFF'}
                    </span>
                  </div>
                </td>
                <td className="px-5 py-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                  {u.created_at || '—'}
                </td>
                <td className="px-5 py-4 text-right whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1.5">
                    {onViewUser && (
                      <button
                        type="button"
                        onClick={() => onViewUser(u)}
                        className="p-2 rounded-xl bg-brand-subtle hover:bg-brand/15 text-brand transition-colors cursor-pointer inline-flex items-center justify-center border border-brand/20 shadow-2xs hover:shadow-xs active:scale-95"
                        title={translateText('Display User Profile')}
                        aria-label={translateText('Display User Profile')}
                      >
                        <Eye className="w-3.5 h-3.5 text-brand" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onResetPassword(u.email, u.id)}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer inline-flex items-center justify-center shadow-2xs hover:shadow-xs active:scale-95"
                      title={translateText('Send Password Reset')}
                      aria-label={translateText('Send Password Reset')}
                    >
                      <Key className="w-3.5 h-3.5 text-slate-600" />
                    </button>
                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() => onToggleActive(u.id, u.is_active)}
                        className={`p-2 rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center shadow-2xs hover:shadow-xs active:scale-95 ${
                          u.is_active
                            ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                        }`}
                        title={
                          u.is_active
                            ? translateText('Suspend Account (Revoke Sign-in Access)')
                            : translateText('Activate Account (Grant Sign-in Access)')
                        }
                        aria-label={
                          u.is_active
                            ? translateText('Suspend Account')
                            : translateText('Activate Account')
                        }
                      >
                        {u.is_active ? <Ban className="w-3.5 h-3.5 text-amber-600" /> : <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                      </button>
                    )}
                    {onDeleteUser && !isSelf && (
                      <button
                        type="button"
                        onClick={() => onDeleteUser(u.id, u.name)}
                        className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer inline-flex items-center justify-center shadow-2xs hover:shadow-xs active:scale-95"
                        title={translateText('Permanently Delete User Account')}
                        aria-label={translateText('Permanently Delete User Account')}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                      </button>
                    )}
                    {isSelf && (
                      <span
                        className="p-2 rounded-xl bg-slate-100 text-slate-500 border border-slate-200 inline-flex items-center justify-center select-none"
                        title={translateText(
                          'Your current active Super Admin session cannot be suspended or deleted'
                        )}
                      >
                        <User className="w-3.5 h-3.5 text-slate-500" />
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
