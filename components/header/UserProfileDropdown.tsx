/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Role-Aware Profile Dropdown + Multi-Organization Switcher
 */

'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  ChevronRight,
  Settings,
  Users,
  UserCircle2,
  ShieldCheck,
  Languages,
  Sun,
  Moon,
  Monitor,
  LogOut,
  Check,
  LayoutDashboard,
  Building2,
  Plus,
  Sliders,
  ArrowLeftRight,
  Loader2,
} from 'lucide-react';
import { useTranslation } from '@/components/common/LanguageContext';
import { useToast } from '@/components/common';
import {
  updateLanguagePreferenceApi,
  getUserOrganizationsApi,
  switchOrganizationApi,
  UserOrganizationItem,
} from '@/lib/api/auth';
import {
  isPlatformOperator,
  isOrgAdmin,
  isEmployee,
  hasPlatformPermission,
  UserAuthProfile,
} from '@/lib/rbac';
import { SYSTEM_VERSION_DISPLAY } from '@/lib/version';
import {
  UserThemePreferences,
  DEFAULT_PREFERENCES,
  applyUserThemePreferences,
} from '@/components/settings/UserSettingsModal';

export interface UserProfileDropdownProps {
  user: UserAuthProfile & Record<string, any>;
  orgName?: string;
  orgLogo?: string | null;
  avatarUrl: string | null;
  userInitials: string;
  roleTitle: string;
  profileRoute: string;
  impersonating?: boolean;
  onLogout: () => void;
  onOpenDisplayDrawer?: () => void;
  onOpenCreateOrg?: () => void;
}

export function UserProfileDropdown({
  user,
  orgName = 'CodeBridges',
  orgLogo = null,
  avatarUrl,
  userInitials,
  roleTitle,
  profileRoute,
  impersonating = false,
  onLogout,
  onOpenDisplayDrawer,
  onOpenCreateOrg,
}: UserProfileDropdownProps) {
  const { language, translateText } = useTranslation();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [expandedSub, setExpandedSub] = useState<'language' | 'theme' | 'org' | null>(null);
  const [prefs, setPrefs] = useState<UserThemePreferences>(DEFAULT_PREFERENCES);
  const [organizations, setOrganizations] = useState<UserOrganizationItem[]>([]);
  const [switchingOrgId, setSwitchingOrgId] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync theme preferences from localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncPrefs = () => {
      try {
        const raw = localStorage.getItem('cb_user_preferences');
        if (raw) {
          setPrefs({ ...DEFAULT_PREFERENCES, ...JSON.parse(raw) });
        }
      } catch {
        // ignore storage errors
      }
    };
    syncPrefs();
    window.addEventListener('cb_theme_updated', syncPrefs);
    return () => window.removeEventListener('cb_theme_updated', syncPrefs);
  }, [open]);

  // Fetch user's organization memberships when dropdown opens (for multi-org & dual-hat platform staff switching)
  useEffect(() => {
    if (!open || !user) return;
    let cancelled = false;
    getUserOrganizationsApi()
      .then(({ organizations: list }) => {
        if (!cancelled) setOrganizations(list);
      })
      .catch(() => {
        // silent fallback if user has no memberships or offline
      });
    return () => {
      cancelled = true;
    };
  }, [open, user]);

  const handleSwitchOrganization = async (org: UserOrganizationItem, navigateToLaunchpad = false) => {
    if ((!navigateToLaunchpad && org.is_active) || switchingOrgId !== null) return;
    setSwitchingOrgId(org.id);
    try {
      await switchOrganizationApi(org.id);
      toast.success(`${translateText('Switched to')} ${org.name}`);
      setOpen(false);
      setExpandedSub(null);
      if (typeof window !== 'undefined') {
        if (navigateToLaunchpad) {
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- intentional hard reload to reset tenant-scoped caches
          window.location.href = '/launchpad';
        } else {
          window.location.reload();
        }
      }
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to switch organization.'));
    } finally {
      setSwitchingOrgId(null);
    }
  };

  // Close on click-outside & Escape
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setExpandedSub(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setExpandedSub(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const updatePreference = <K extends keyof UserThemePreferences>(
    key: K,
    value: UserThemePreferences[K]
  ) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('cb_user_preferences', JSON.stringify(next));
      if (key === 'language') {
        localStorage.setItem('cb_pos_lang', String(value));
        window.dispatchEvent(new CustomEvent('cb_language_updated', { detail: value }));
        window.dispatchEvent(new CustomEvent('cb_pos_lang_changed', { detail: value }));
        void updateLanguagePreferenceApi(value as 'en' | 'km');
      }
      applyUserThemePreferences(next);
      window.dispatchEvent(new CustomEvent('cb_theme_updated', { detail: next }));
    }
  };

  // Role & Permission Scope Resolution
  const platformOp = isPlatformOperator(user) && !impersonating;
  const hasOrganization = Boolean(
    user?.tenant_id &&
      (!isPlatformOperator(user) || impersonating) &&
      user?.tenant_id !== 1 &&
      user?.tenant_id !== '1'
  );
  const orgAdmin = hasOrganization && (isOrgAdmin(user) || impersonating);
  const orgEmployee = hasOrganization && !orgAdmin && isEmployee(user);
  const isPersonal = !platformOp && !hasOrganization;

  // Platform operator sub-links strictly gated by platform.* permissions
  const canViewPlatformDashboard = platformOp && hasPlatformPermission(user, 'platform.dashboard.view');
  const canManagePlatformSettings = platformOp && hasPlatformPermission(user, 'platform.settings.manage');
  const canViewPlatformMembers =
    platformOp && hasPlatformPermission(user, 'platform.users.view|platform.users.manage');

  const hasPlatformTreeLinks =
    canViewPlatformDashboard || canManagePlatformSettings || canViewPlatformMembers;

  // Short uppercase pill tag matching reference screenshot (e.g. ADMIN / SUPER ADMIN / BILLING / STAFF)
  const shortRoleBadge = (() => {
    if (platformOp) {
      const slug = String(user?.role || '').toLowerCase();
      if (slug === 'super_admin') return translateText('SUPER ADMIN');
      if (slug === 'platform_billing') return translateText('BILLING');
      if (slug === 'platform_support') return translateText('SUPPORT');
      if (slug === 'platform_ops') return translateText('OPS');
      if (slug === 'platform_devops') return translateText('DEVOPS');
      if (slug === 'platform_auditor') return translateText('AUDITOR');
      return translateText('PLATFORM');
    }
    if (orgAdmin) return translateText('ADMIN');
    if (orgEmployee) return translateText('STAFF');
    return translateText('USER');
  })();

  const triggerPrimaryLabel = platformOp
    ? 'CodeBridges'
    : hasOrganization
    ? orgName
    : user?.name || translateText('Account');

  const themeLabel =
    prefs.theme === 'dark'
      ? translateText('Dark')
      : prefs.theme === 'system'
      ? translateText('System')
      : translateText('Light');

  const languageLabel = language === 'km' ? 'ខ្មែរ' : 'English';

  const closeMenu = () => {
    setOpen(false);
    setExpandedSub(null);
  };

  const orgInitials = (orgName || 'CB')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div ref={containerRef} className="relative">
      {/* Pill Trigger matching reference UI */}
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => !prev);
          if (open) setExpandedSub(null);
        }}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80 shadow-2xs transition-all cursor-pointer"
      >
        {/* Avatar / Org Logo with small user initials overlay badge */}
        <div className="relative shrink-0">
          {platformOp ? (
            <div className="w-7 h-7 rounded-full bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center overflow-hidden p-0.5">
              <img
                src="/logo/Codebridge.png"
                alt="CodeBridges"
                className="w-full h-full object-contain"
              />
            </div>
          ) : hasOrganization && orgLogo ? (
            <img
              src={orgLogo}
              alt={orgName}
              className="w-7 h-7 rounded-full object-cover border border-slate-200/80 dark:border-slate-700"
            />
          ) : avatarUrl ? (
            <img
              src={avatarUrl}
              alt={user?.name || 'User'}
              className="w-7 h-7 rounded-full object-cover border border-slate-200/80 dark:border-slate-700"
            />
          ) : (
            <div className="w-7 h-7 rounded-full bg-brand-subtle dark:bg-brand/20 text-brand dark:text-blue-400 font-extrabold text-[11px] flex items-center justify-center">
              {userInitials}
            </div>
          )}

          {(platformOp || hasOrganization) && (
            <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-slate-100 dark:bg-slate-800 border border-white dark:border-[#111827] text-[8px] font-black text-slate-700 dark:text-slate-200 flex items-center justify-center shadow-2xs">
              {userInitials}
            </span>
          )}
        </div>

        {/* Workspace / Name + Role Badge */}
        <div className="hidden md:flex items-center gap-1.5 min-w-0">
          <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate max-w-[130px]">
            {triggerPrimaryLabel}
          </span>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 shrink-0">
            {shortRoleBadge}
          </span>
        </div>

        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 dark:text-slate-500 transition-transform duration-200 shrink-0 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Floating Dropdown Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            role="menu"
            className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 shadow-[0_18px_45px_rgba(15,23,42,0.14)] dark:shadow-[0_18px_45px_rgba(0,0,0,0.55)] overflow-hidden z-[90] select-none"
          >
            {/* SECTION 1: Role-Aware Platform Control OR Organization Tree */}
            {platformOp && (
              <div className="p-3.5 pb-3 border-b border-slate-100 dark:border-slate-800 space-y-2">
                <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 px-1">
                  {translateText('Platform Control')}
                </p>

                <div className="flex items-center gap-2.5 px-1">
                  <div className="w-8 h-8 rounded-full bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center p-1 shrink-0">
                    <img
                      src="/logo/Codebridge.png"
                      alt="CodeBridges"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-slate-50 truncate">
                      {translateText('CodeBridges Platform')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate capitalize">
                      {roleTitle}
                    </p>
                  </div>
                </div>

                {hasPlatformTreeLinks && (
                  <div className="ml-4 pl-3.5 border-l border-slate-200/90 dark:border-slate-800 space-y-0.5 pt-0.5">
                    {canViewPlatformDashboard && (
                      <Link
                        href="/super-admin/dashboard"
                        onClick={closeMenu}
                        className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-50 transition-colors"
                      >
                        <LayoutDashboard className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                        <span>{translateText('Control Plane')}</span>
                      </Link>
                    )}
                    {canManagePlatformSettings && (
                      <Link
                        href="/super-admin/settings"
                        onClick={closeMenu}
                        className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-50 transition-colors"
                      >
                        <Settings className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                        <span>{translateText('Settings')}</span>
                      </Link>
                    )}
                    {canViewPlatformMembers && (
                      <Link
                        href="/super-admin/users"
                        onClick={closeMenu}
                        className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-50 transition-colors"
                      >
                        <Users className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                        <span>{translateText('Members')}</span>
                      </Link>
                    )}
                  </div>
                )}

                {/* Dual-Hat Internal Company Workspace Switcher for Platform Operators */}
                {organizations.length > 0 && (
                  <div className="pt-2 mt-1 border-t border-slate-100 dark:border-slate-800/80 space-y-1">
                    <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 px-1">
                      {translateText('My Company Workspace')}
                    </p>
                    {organizations.map((org) => {
                      const isSwitching = switchingOrgId === org.id;
                      return (
                        <button
                          key={org.id}
                          type="button"
                          disabled={switchingOrgId !== null}
                          onClick={() => handleSwitchOrganization(org, true)}
                          className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-xl text-left text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
                        >
                          {org.logo_url ? (
                            <img
                              src={org.logo_url}
                              alt={org.name}
                              className="w-6 h-6 rounded-lg object-cover border border-slate-200/80 dark:border-slate-700 shrink-0"
                            />
                          ) : (
                            <span className="w-6 h-6 rounded-lg bg-brand-subtle dark:bg-brand/20 text-brand dark:text-blue-400 text-[10px] font-black flex items-center justify-center shrink-0">
                              {org.name.charAt(0).toUpperCase()}
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                              {org.name}
                            </p>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate capitalize">
                              {org.role_name || org.role_slug}
                            </p>
                          </div>
                          {isSwitching ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-brand shrink-0" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {hasOrganization && (
              <div className="p-3.5 pb-3 border-b border-slate-100 dark:border-slate-800 space-y-2">
                <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 px-1">
                  {translateText('Organization')}
                </p>

                <div className="flex items-center gap-2.5 px-1">
                  {orgLogo ? (
                    <img
                      src={orgLogo}
                      alt={orgName}
                      className="w-8 h-8 rounded-full object-cover border border-slate-200/80 dark:border-slate-700 shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-brand-subtle dark:bg-brand/20 text-brand dark:text-blue-400 font-black text-xs flex items-center justify-center shrink-0">
                      {orgInitials}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-slate-50 truncate">
                      {orgName}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate capitalize">
                      {orgAdmin ? translateText('Admin') : roleTitle}
                    </p>
                  </div>
                </div>

                {/* Multi-Organization Switcher (shown when user belongs to 2+ organizations) */}
                {organizations.length > 1 && (
                  <div className="pt-0.5">
                    <button
                      type="button"
                      onClick={() => setExpandedSub(expandedSub === 'org' ? null : 'org')}
                      className="w-full flex items-center justify-between px-2 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <ArrowLeftRight className="w-3.5 h-3.5 text-brand dark:text-blue-400 shrink-0" />
                        <span>{translateText('Switch organization')}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 dark:text-slate-500">
                        <span>{organizations.length}</span>
                        <ChevronRight
                          className={`w-3.5 h-3.5 transition-transform duration-150 ${
                            expandedSub === 'org' ? 'rotate-90 text-brand' : ''
                          }`}
                        />
                      </span>
                    </button>

                    {expandedSub === 'org' && (
                      <div className="mt-1 ml-2 pl-2.5 border-l border-slate-200/90 dark:border-slate-800 space-y-0.5 max-h-44 overflow-y-auto">
                        {organizations.map((org) => {
                          const isSwitching = switchingOrgId === org.id;
                          return (
                            <button
                              key={org.id}
                              type="button"
                              disabled={org.is_active || switchingOrgId !== null}
                              onClick={() => handleSwitchOrganization(org)}
                              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left transition-colors ${
                                org.is_active
                                  ? 'bg-brand/10 dark:bg-brand/15 text-brand dark:text-blue-300 cursor-default'
                                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer'
                              }`}
                            >
                              {org.logo_url ? (
                                <img
                                  src={org.logo_url}
                                  alt={org.name}
                                  className="w-5 h-5 rounded-md object-cover border border-slate-200/80 dark:border-slate-700 shrink-0"
                                />
                              ) : (
                                <span className="w-5 h-5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-black flex items-center justify-center shrink-0">
                                  {org.name.charAt(0).toUpperCase()}
                                </span>
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-bold truncate">{org.name}</p>
                                <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate capitalize">
                                  {org.role_name || org.role_slug}
                                </p>
                              </div>
                              {isSwitching ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-brand shrink-0" />
                              ) : org.is_active ? (
                                <Check className="w-3.5 h-3.5 text-brand dark:text-blue-400 shrink-0" />
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Only Organization Admins/Owners see Settings & Members */}
                {orgAdmin && (
                  <div className="ml-4 pl-3.5 border-l border-slate-200/90 dark:border-slate-800 space-y-0.5 pt-0.5">
                    <Link
                      href="/organization/settings"
                      onClick={closeMenu}
                      className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-50 transition-colors"
                    >
                      <Settings className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                      <span>{translateText('Settings')}</span>
                    </Link>
                    <Link
                      href="/organization/staff"
                      onClick={closeMenu}
                      className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-50 transition-colors"
                    >
                      <Users className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                      <span>{translateText('Members')}</span>
                    </Link>
                    {onOpenCreateOrg && (
                      <button
                        type="button"
                        onClick={() => {
                          closeMenu();
                          onOpenCreateOrg();
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-brand dark:text-blue-400 hover:bg-brand/10 dark:hover:bg-brand/15 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 shrink-0" />
                        <span>{translateText('Create Organization')}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {isPersonal && onOpenCreateOrg && (
              <div className="p-3 border-b border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    onOpenCreateOrg();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-brand/10 dark:bg-brand/15 hover:bg-brand/15 dark:hover:bg-brand/25 text-brand dark:text-blue-400 text-xs font-bold transition-colors cursor-pointer"
                >
                  <Building2 className="w-4 h-4 shrink-0" />
                  <span className="flex-1 text-left">{translateText('Create Organization')}</span>
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            )}

            {/* SECTION 2: Account (Visible to ALL signed-in users) */}
            <div className="p-3.5 pb-3 border-b border-slate-100 dark:border-slate-800 space-y-2">
              <p className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 px-1">
                {translateText('Account')}
              </p>

              {/* User Identity Row */}
              <div className="flex items-center gap-2.5 px-1 pb-1">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={user?.name || 'User'}
                    className="w-8 h-8 rounded-full object-cover border border-slate-200/80 dark:border-slate-700 shrink-0"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 font-extrabold text-xs flex items-center justify-center shrink-0">
                    {userInitials}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-slate-50 truncate">
                    {user?.name || translateText('User')}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                    {user?.email || ''}
                  </p>
                </div>
              </div>

              {/* Account Menu Links */}
              <div className="space-y-0.5">
                <Link
                  href={profileRoute}
                  onClick={closeMenu}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-50 transition-colors"
                >
                  <UserCircle2 className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  <span>{translateText('My profile')}</span>
                </Link>

                <Link
                  href={`${profileRoute}?tab=security`}
                  onClick={closeMenu}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-50 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  <span>{translateText('Security')}</span>
                </Link>

                {/* Language Inline Accordion */}
                <div>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedSub((prev) => (prev === 'language' ? null : 'language'))
                    }
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-50 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Languages className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                      <span>{translateText('Language')}</span>
                    </span>
                    <span className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <span>{languageLabel}</span>
                      <ChevronRight
                        className={`w-3.5 h-3.5 transition-transform ${
                          expandedSub === 'language' ? 'rotate-90' : ''
                        }`}
                      />
                    </span>
                  </button>

                  {expandedSub === 'language' && (
                    <div className="mt-1 ml-6 pl-2.5 border-l border-slate-200 dark:border-slate-800 space-y-0.5">
                      {(
                        [
                          { id: 'en', label: 'English' },
                          { id: 'km', label: 'ភាសាខ្មែរ (Khmer)' },
                        ] as const
                      ).map((opt) => {
                        const active = language === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              updatePreference('language', opt.id);
                              setExpandedSub(null);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-brand/10 dark:bg-brand/20 text-brand dark:text-blue-400'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {active && <Check className="w-3.5 h-3.5" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Theme Inline Accordion */}
                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedSub((prev) => (prev === 'theme' ? null : 'theme'))}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-50 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      {prefs.theme === 'dark' ? (
                        <Moon className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                      ) : prefs.theme === 'system' ? (
                        <Monitor className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                      ) : (
                        <Sun className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                      )}
                      <span>{translateText('Theme')}</span>
                    </span>
                    <span className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <span>{themeLabel}</span>
                      <ChevronRight
                        className={`w-3.5 h-3.5 transition-transform ${
                          expandedSub === 'theme' ? 'rotate-90' : ''
                        }`}
                      />
                    </span>
                  </button>

                  {expandedSub === 'theme' && (
                    <div className="mt-1 ml-6 pl-2.5 border-l border-slate-200 dark:border-slate-800 space-y-0.5">
                      {(
                        [
                          { id: 'light', label: 'Light', icon: Sun },
                          { id: 'dark', label: 'Dark', icon: Moon },
                          { id: 'system', label: 'System', icon: Monitor },
                        ] as const
                      ).map((opt) => {
                        const Icon = opt.icon;
                        const active = prefs.theme === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              updatePreference('theme', opt.id);
                              setExpandedSub(null);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-brand/10 dark:bg-brand/20 text-brand dark:text-blue-400'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <Icon className="w-3.5 h-3.5" />
                              <span>{translateText(opt.label)}</span>
                            </span>
                            {active && <Check className="w-3.5 h-3.5" />}
                          </button>
                        );
                      })}

                      {onOpenDisplayDrawer && (
                        <button
                          type="button"
                          onClick={() => {
                            closeMenu();
                            onOpenDisplayDrawer();
                          }}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
                        >
                          <Sliders className="w-3.5 h-3.5" />
                          <span>{translateText('Display preferences...')}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* SECTION 3: Footer — Sign out + Version */}
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-slate-50/50 dark:bg-slate-900/40">
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  onLogout();
                }}
                className="flex items-center gap-2 px-2 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>{translateText('Sign out')}</span>
              </button>

              <span className="text-[11px] font-mono font-medium text-slate-400 dark:text-slate-500">
                {SYSTEM_VERSION_DISPLAY}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
