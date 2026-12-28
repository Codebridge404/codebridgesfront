/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Super Admin Profile UI Redesign
 */
/**
 * Author: Antigravity Team
 * Date: 2026-11-04
 * Task: 2FA Recovery Codes & Email OTP UI (BD-0133)
 */
/**
 * Author: Antigravity Team
 * Date: 2026-11-05
 * Task: BD-0138
 */

'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '@/components/common/LanguageContext';
import { useConfirm } from '@/components/common/ConfirmContext';
import { useToast } from '@/components/common/ToastContext';
import {
  User,
  ShieldCheck,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Building2,
  Mail,
  Trash2,
  Camera,
  UploadCloud,
  Eye,
  EyeOff,
  Copy,
  Check,
  KeyRound,
  ShieldAlert,
} from 'lucide-react';
import {
  getAuthUser,
  updateUserProfileApi,
  updateUserPasswordApi,
  getSessionsApi,
  revokeSessionApi,
  logoutAllDevicesApi,
  getRoleDisplayName,
} from '@/lib/api';
import { setup2faApi, confirm2faApi, getCurrentUserApi } from '@/lib/api/auth';
import TwoFactorEnrollmentModal from '@/components/security/TwoFactorEnrollmentModal';
import TwoFactorDisableModal from '@/components/security/TwoFactorDisableModal';
import { ActiveSessionsCard } from '@/components/security/settings/ActiveSessionsCard';
import { ProfileSubSidebar, ProfileTab } from './ProfileSubSidebar';
import { TwoFactorRecoveryCodesModal } from './TwoFactorRecoveryCodesModal';
import { EmailVerificationOtpModal } from './EmailVerificationOtpModal';
import { PasskeyManagerCard } from './PasskeyManagerCard';
import { SessionInactivityCard } from './SessionInactivityCard';
import { resolveMediaUrl } from '@/lib/mediaUtils';

interface UserProfileViewProps {
  user: any;
  pinnedLayout?: boolean;
}

export function UserProfileView({
  user: initialUser,
  pinnedLayout = false,
}: UserProfileViewProps) {
  const [user, setUser] = useState<any>(initialUser);
  const [activeTab, setActiveTab] = useState<ProfileTab>(() => {
    if (typeof window === 'undefined') return 'general';
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (tab === 'security' || tab === 'sessions' || tab === 'general') return tab;
    return 'general';
  });

  // Personal Info Form State
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [avatarPreview, setAvatarPreview] = useState<string | null>(user?.avatar_url || null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const { translateText } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();

  // Password Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  // 2FA State
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(!!user?.two_factor_enabled);
  const [twoFactorSecret, setTwoFactorSecret] = useState<string | null>(null);
  const [toggling2fa, setToggling2fa] = useState(false);
  const [showEnroll2faModal, setShowEnroll2faModal] = useState(false);
  const [showDisable2faModal, setShowDisable2faModal] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [showRecoveryCodesModal, setShowRecoveryCodesModal] = useState(false);
  const [showEmailOtpModal, setShowEmailOtpModal] = useState(false);
  const [newRecoveryCodes, setNewRecoveryCodes] = useState<string[]>([]);
  const [reconfigPassword, setReconfigPassword] = useState('');
  const [reconfigQrUrl, setReconfigQrUrl] = useState<string | null>(null);
  const [reconfigCode, setReconfigCode] = useState('');
  const [showReconfig2fa, setShowReconfig2fa] = useState(false);
  const [reconfigError, setReconfigError] = useState<string | null>(null);

  // Status & Feedback States
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Sessions State
  const [sessions, setSessions] = useState<any[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [sessionActionMsg, setSessionActionMsg] = useState<string | null>(null);

  const refreshCurrentUser = async () => {
    try {
      const res = await getCurrentUserApi();
      const freshUser = res?.user ?? res?.data?.user ?? null;
      if (freshUser) {
        setUser(freshUser);
        setTwoFactorEnabled(!!freshUser.two_factor_enabled);
      }
    } catch {
      // Keep current state if /me temporarily fails
    }
  };

  useEffect(() => {
    if (initialUser) {
      setUser(initialUser);
      setName(initialUser.name || '');
      setPhone(initialUser.phone || '');
      setAvatarPreview(initialUser.avatar_url || null);
      setAvatarFile(null);
      setTwoFactorEnabled(!!initialUser.two_factor_enabled);
    }
  }, [initialUser]);

  // Always hydrate real two_factor_enabled state from GET /api/v1/me on mount
  useEffect(() => {
    refreshCurrentUser();
  }, []);

  const loadSessions = async () => {
    setLoadingSessions(true);
    try {
      const res = await getSessionsApi();
      const list = Array.isArray(res) ? res : res?.data || [];
      setSessions(list);
    } catch {
      setSessions([]);
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'sessions') {
      loadSessions();
    }
  }, [activeTab]);

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n: string) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'U';

  const hasActiveOrg = Boolean(
    user?.tenant_id ||
      user?.tenant_name ||
      user?.company_name ||
      (typeof window !== 'undefined' && localStorage.getItem('active_org'))
  );
  const effectiveRole =
    user?.role === 'super_admin'
      ? 'super_admin'
      : hasActiveOrg && (!user?.role || user?.role === 'user' || user?.role === 'customer')
      ? 'organization'
      : user?.role || 'user';

  const roleName = getRoleDisplayName(
    { ...user, role: effectiveRole },
    user?.tenant_name || user?.company_name
  );
  const orgName = user?.tenant_name || user?.company_name;
  const isEmailUnverified = !user?.email_verified_at && !user?.is_email_verified;

  useEffect(() => {
    if (user && hasActiveOrg && (!user.role || user.role === 'user' || user.role === 'customer')) {
      const updated = { ...user, role: 'organization' };
      if (typeof window !== 'undefined') {
        localStorage.setItem('pos_user', JSON.stringify(updated));
        localStorage.setItem('cb_user', JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('cb_user_updated', { detail: { user: updated } }));
      }
    }
  }, [user, hasActiveOrg]);

  // Avatar File Handler
  const handleAvatarFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setProfileError(translateText('Avatar image must be under 10MB.'));
        return;
      }
      setProfileError(null);
      setAvatarFile(file);
      const previewUrl = URL.createObjectURL(file);
      setAvatarPreview(previewUrl);
    }
  };

  // Avatar Removal Handler
  const handleRemoveAvatar = async () => {
    setAvatarFile(null);
    setAvatarPreview(null);
    if (avatarInputRef.current) {
      avatarInputRef.current.value = '';
    }

    if (user?.avatar_url) {
      setSavingProfile(true);
      try {
        const res = await updateUserProfileApi({ remove_avatar: true });
        if (res?.user) {
          setUser(res.user);
        }
        setProfileSuccess(true);
        setTimeout(() => setProfileSuccess(false), 3000);
      } catch (err: any) {
        setProfileError(err?.message || translateText('Failed to remove profile photo.'));
      } finally {
        setSavingProfile(false);
      }
    }
  };

  // Handle Profile Update
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileError(null);
    setProfileSuccess(false);

    try {
      let res: any;
      if (avatarFile) {
        const formData = new FormData();
        formData.append('name', name.trim());
        if (phone.trim()) formData.append('phone', phone.trim());
        formData.append('avatar', avatarFile);
        res = await updateUserProfileApi(formData);
      } else {
        res = await updateUserProfileApi({
          name: name.trim(),
          phone: phone.trim(),
          avatar_url: avatarPreview,
        });
      }

      if (res?.user) {
        setUser(res.user);
        setAvatarPreview(res.user.avatar_url || null);
        setAvatarFile(null);
      }
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 4000);
    } catch (err: any) {
      setProfileError(
        err?.message || translateText('Failed to update profile. Please try again.')
      );
    } finally {
      setSavingProfile(false);
    }
  };

  // Handle Password Update
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (newPassword.length < 8) {
      setPasswordError(translateText('New password must be at least 8 characters long.'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(translateText('New passwords do not match.'));
      return;
    }

    setSavingPassword(true);
    try {
      await updateUserPasswordApi({
        current_password: currentPassword,
        new_password: newPassword,
      });

      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordSuccess(false), 4000);
    } catch (err: any) {
      setPasswordError(
        err?.message ||
          translateText('Failed to change password. Please check your current password.')
      );
    } finally {
      setSavingPassword(false);
    }
  };

  // Handle 2FA Toggle
  const handleToggle2FA = async () => {
    if (!twoFactorEnabled) {
      setShowEnroll2faModal(true);
      return;
    }
    setShowDisable2faModal(true);
  };

  const handleReconfigSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setReconfigError(null);
    setToggling2fa(true);
    try {
      const res = await setup2faApi(reconfigPassword);
      setTwoFactorSecret(res.secret || null);
      setReconfigQrUrl(res.qr_code_url || null);
    } catch (err: any) {
      setReconfigError(err?.message || translateText('Password verification failed.'));
    } finally {
      setToggling2fa(false);
    }
  };

  const handleReconfigConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setReconfigError(null);
    setToggling2fa(true);
    try {
      const res = await confirm2faApi(reconfigCode);
      setTwoFactorEnabled(true);
      setUser((prev: any) => (prev ? { ...prev, two_factor_enabled: true } : prev));
      setShowReconfig2fa(false);
      setReconfigPassword('');
      setReconfigCode('');
      setReconfigQrUrl(null);
      refreshCurrentUser();
      const codes = Array.isArray(res.recovery_codes)
        ? res.recovery_codes
        : Array.isArray(res.data?.recovery_codes)
          ? res.data.recovery_codes
          : [];
      if (codes.length > 0) {
        setNewRecoveryCodes(codes);
        setShowRecoveryCodesModal(true);
      }
    } catch (err: any) {
      setReconfigError(err?.message || translateText('Invalid 6-digit verification code.'));
    } finally {
      setToggling2fa(false);
    }
  };

  const handleCopySecret = (secret: string) => {
    navigator.clipboard.writeText(secret);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2000);
  };

  // Handle Revoke Remote Session
  const handleRevokeSession = async (id: number | string) => {
    try {
      await revokeSessionApi(id);
      const msg = translateText('Session terminated successfully.');
      setSessionActionMsg(msg);
      toast.success(msg);
      loadSessions();
      setTimeout(() => setSessionActionMsg(null), 3000);
    } catch {
      const msg = translateText('Failed to revoke session.');
      setSessionActionMsg(msg);
      toast.error(msg);
    }
  };

  // Handle Logout All Other Devices
  const handleLogoutOtherDevices = async () => {
    const confirmed = await confirm({
      title: translateText('Log Out All Other Devices'),
      description: translateText(
        'Are you sure you want to log out all other active sessions across your devices?'
      ),
      variant: 'danger',
      confirmText: translateText('Log Out Others'),
      cancelText: translateText('Cancel'),
    });
    if (!confirmed) return;

    try {
      await logoutAllDevicesApi(false);
      const msg = translateText('All other sessions terminated successfully.');
      setSessionActionMsg(msg);
      toast.success(msg);
      loadSessions();
      setTimeout(() => setSessionActionMsg(null), 3000);
    } catch {
      const msg = translateText('Failed to terminate other sessions.');
      setSessionActionMsg(msg);
      toast.error(msg);
    }
  };

  const cardSurfaceClass =
    'bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none';
  const inputClass =
    'w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs font-semibold focus:ring-2 focus:ring-brand/20 focus:border-brand outline-none transition-all';
  const disabledInputClass =
    'w-full px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-slate-500 dark:text-slate-400 text-xs font-medium cursor-not-allowed';

  return (
    <div
      className={
        pinnedLayout
          ? 'flex-1 min-h-0 flex flex-col gap-3 w-full font-sans'
          : 'w-full font-sans pb-16 space-y-5'
      }
    >
      {/* 1. Profile Hero Card */}
      <div
        className={`shrink-0 relative overflow-hidden bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          pinnedLayout ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.10)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(59,130,246,0.12)_0%,transparent_70%)]"
        />

        <div className="relative flex items-center gap-4 sm:gap-5 min-w-0">
          {/* Avatar with Hover Edit Trigger */}
          <div className="relative group shrink-0">
            {avatarPreview ? (
              <img
                src={resolveMediaUrl(avatarPreview) || avatarPreview}
                alt={user?.name || translateText('Profile')}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover shadow-md shadow-brand/15 border-2 border-white dark:border-slate-800 ring-2 ring-slate-100 dark:ring-slate-800/80"
              />
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-brand to-indigo-600 text-white font-black text-xl sm:text-2xl flex items-center justify-center shadow-md shadow-brand/20">
                {userInitials}
              </div>
            )}

            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              title={translateText('Change Profile Photo')}
              className="absolute inset-0 rounded-2xl bg-slate-950/55 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer backdrop-blur-[2px]"
            >
              <Camera className="w-4 h-4 mb-0.5" />
              <span className="text-[10px] font-bold">{translateText('Edit Photo')}</span>
            </button>
          </div>

          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight truncate">
                {user?.name || translateText('User Profile')}
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-brand/10 dark:bg-brand/20 text-brand dark:text-blue-400 border border-brand/20 dark:border-brand/30">
                <ShieldCheck className="w-3 h-3" />
                {roleName}
              </span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
              {user?.email || translateText('No email associated')}
            </p>

            <div className="flex items-center gap-2.5 pt-0.5 flex-wrap text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-slate-100/90 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold text-[11px] border border-slate-200/80 dark:border-slate-700/80">
                <Building2 className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                {orgName ? orgName : translateText('Platform Workspace')}
              </span>

              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-extrabold text-[11px]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {translateText('Active Account')}
              </span>
            </div>
          </div>
        </div>

        {/* Unverified Email Action */}
        {isEmailUnverified && (
          <div className="relative flex items-center gap-2 shrink-0 self-start sm:self-center">
            <button
              type="button"
              onClick={() => setShowEmailOtpModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-200/90 dark:border-amber-500/30 text-xs font-bold transition-colors cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{translateText('Verify Email')}</span>
            </button>
          </div>
        )}
      </div>

      {/* 2. Main 2-Column Layout: Sub-Sidebar + Active Tab Content */}
      <div
        className={
          pinnedLayout
            ? 'flex-1 min-h-0 flex flex-col md:flex-row items-stretch gap-4'
            : 'flex flex-col md:flex-row items-start gap-6'
        }
      >
        <ProfileSubSidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          className={pinnedLayout ? 'md:h-full md:overflow-y-auto custom-scrollbar' : ''}
        />

        <main
          className={
            pinnedLayout
              ? 'flex-1 min-w-0 min-h-0 md:overflow-y-auto custom-scrollbar pr-0.5 space-y-4'
              : 'flex-1 w-full min-w-0 space-y-4'
          }
        >
          {/* TAB 1: Personal Details */}
          {activeTab === 'general' && (
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className={`${cardSurfaceClass} space-y-6`}>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <User className="w-4 h-4 text-brand dark:text-blue-400" />
                    <span>{translateText('Personal Information')}</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    {translateText(
                      'Update your full name, contact phone, and avatar photo across all workspaces.'
                    )}
                  </p>
                </div>

                <AnimatePresence>
                  {profileSuccess && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>{translateText('Personal profile details successfully updated!')}</span>
                    </motion.div>
                  )}

                  {profileError && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-300 text-xs font-bold flex items-center gap-2"
                    >
                      <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      <span>{profileError}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Profile Photo CRUD Section */}
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    {avatarPreview ? (
                      <img
                        src={resolveMediaUrl(avatarPreview) || avatarPreview}
                        alt={translateText('Profile Avatar')}
                        className="w-14 h-14 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shadow-2xs"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand to-indigo-600 text-white font-black text-lg flex items-center justify-center shadow-2xs">
                        {userInitials}
                      </div>
                    )}
                    <div className="space-y-0.5">
                      <p className="text-xs font-black text-slate-800 dark:text-slate-100">
                        {translateText('Profile Photo')}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {translateText('Accepts JPG, PNG, WebP or GIF up to 10MB.')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleAvatarFileSelect}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold border border-slate-200 dark:border-slate-700 shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <UploadCloud className="w-3.5 h-3.5 text-brand dark:text-blue-400" />
                      <span>
                        {translateText(avatarPreview ? 'Change Photo' : 'Upload Photo')}
                      </span>
                    </button>

                    {avatarPreview && (
                      <button
                        type="button"
                        onClick={handleRemoveAvatar}
                        disabled={savingProfile}
                        className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 text-xs font-bold border border-rose-200 dark:border-rose-500/30 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        title={translateText('Remove Profile Photo')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{translateText('Remove')}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {translateText('Full Display Name *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={translateText('e.g. Sokha Chan')}
                      className={inputClass}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {translateText('Email Address (Primary Login ID)')}
                    </label>
                    <input
                      type="email"
                      disabled
                      value={user?.email || ''}
                      className={disabledInputClass}
                    />
                    <p className="text-[10px] text-slate-400 dark:text-slate-500">
                      {translateText('Bound to platform identity and security authentications.')}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {translateText('Contact Phone Number')}
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+855 12 345 678"
                      className={inputClass}
                    />
                    <p className="text-[10px] text-slate-400 dark:text-slate-500">
                      {translateText('Used for payment alerts and system notifications.')}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {translateText('Assigned Platform Role')}
                    </label>
                    <div className="px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 font-bold flex items-center justify-between gap-2">
                      <span className="truncate">{roleName}</span>
                      <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 text-brand dark:text-blue-400 border border-slate-200 dark:border-slate-700 shadow-2xs shrink-0">
                        {effectiveRole}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-6 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-black shadow-sm shadow-brand/20 transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                  >
                    {savingProfile ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{translateText('Saving Profile...')}</span>
                      </>
                    ) : profileSuccess ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-300" />
                        <span>{translateText('Profile Saved!')}</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>{translateText('Save Profile Changes')}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* TAB 2: Password & Security */}
          {activeTab === 'security' && (
            <div className="space-y-4">
              {/* 2FA Card */}
              <div className={`${cardSurfaceClass} space-y-5`}>
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center border shadow-xs shrink-0 ${
                        twoFactorEnabled
                          ? 'bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 dark:border-emerald-500/30'
                          : 'bg-brand/10 dark:bg-brand/15 text-brand dark:text-blue-400 border-brand/20 dark:border-brand/30'
                      }`}
                    >
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                          {translateText('Two-Factor Authentication (TOTP 2FA)')}
                        </h2>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase border ${
                            twoFactorEnabled
                              ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {translateText(twoFactorEnabled ? 'Active' : 'Disabled')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                        {translateText(
                          'Require authenticator app codes (Google Authenticator, Authy) upon login.'
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    {twoFactorEnabled && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setNewRecoveryCodes([]);
                            setShowRecoveryCodesModal(true);
                          }}
                          className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer flex items-center gap-1.5"
                        >
                          <ShieldAlert className="w-3.5 h-3.5 text-brand dark:text-blue-400" />
                          <span>{translateText('Recovery Codes')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowReconfig2fa((prev) => !prev);
                            setReconfigError(null);
                          }}
                          className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer"
                        >
                          {translateText('Reconfigure')}
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={handleToggle2FA}
                      disabled={toggling2fa}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95 disabled:opacity-50 shrink-0 ${
                        twoFactorEnabled
                          ? 'bg-rose-500/10 dark:bg-rose-500/15 hover:bg-rose-600 text-rose-600 dark:text-rose-400 hover:text-white border border-rose-200/80 dark:border-rose-500/30'
                          : 'bg-brand hover:bg-brand-hover text-white shadow-brand/20'
                      }`}
                    >
                      {toggling2fa
                        ? translateText('Processing...')
                        : twoFactorEnabled
                        ? translateText('Disable 2FA')
                        : translateText('Enable 2FA Protection')}
                    </button>
                  </div>
                </div>

                {/* 2FA Secret Reveal Box */}
                <AnimatePresence>
                  {twoFactorSecret && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="p-4 bg-emerald-50/80 dark:bg-emerald-500/10 rounded-2xl border border-emerald-200/80 dark:border-emerald-500/30 text-xs text-emerald-900 dark:text-emerald-200 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          {translateText('Two-Factor Authentication Provisioned Successfully')}
                        </span>
                        <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 shrink-0">
                          {translateText('Store Securely')}
                        </span>
                      </div>
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-300/90 font-medium">
                        {translateText(
                          'Scan the QR code or manually enter the secret string into your authenticator app:'
                        )}
                      </p>
                      <div className="flex items-center gap-2 p-2.5 bg-white dark:bg-slate-900/80 rounded-xl border border-emerald-300 dark:border-emerald-500/40 font-mono text-xs">
                        <span className="font-black text-slate-900 dark:text-slate-100 tracking-wider flex-1 truncate">
                          {twoFactorSecret}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopySecret(twoFactorSecret)}
                          className="px-2.5 py-1 bg-emerald-100 dark:bg-emerald-500/20 hover:bg-emerald-200 dark:hover:bg-emerald-500/30 text-emerald-800 dark:text-emerald-300 font-sans font-bold text-[10px] rounded-lg transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          {copiedSecret ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-700 dark:text-emerald-300" />
                              <span>{translateText('Copied')}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>{translateText('Copy Secret')}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Active 2FA Reconfiguration Guard (Requires Current Password) */}
                {showReconfig2fa && twoFactorEnabled && (
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                    <p className="font-extrabold text-slate-900 dark:text-slate-100">
                      {translateText('Reconfigure Authenticator App')}
                    </p>
                    {reconfigError && (
                      <p className="text-rose-600 dark:text-rose-400 font-semibold">
                        {reconfigError}
                      </p>
                    )}
                    {!reconfigQrUrl ? (
                      <form onSubmit={handleReconfigSetup} className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="password"
                          required
                          value={reconfigPassword}
                          onChange={(e) => setReconfigPassword(e.target.value)}
                          placeholder={translateText('Confirm current password')}
                          className="flex-1 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs focus:ring-2 focus:ring-brand/20 focus:border-brand outline-none"
                        />
                        <button
                          type="submit"
                          disabled={toggling2fa || !reconfigPassword}
                          className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold cursor-pointer disabled:opacity-50 transition-colors"
                        >
                          {translateText('Generate New Secret')}
                        </button>
                      </form>
                    ) : (
                      <form onSubmit={handleReconfigConfirm} className="space-y-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={reconfigQrUrl}
                            alt={translateText('2FA QR Code')}
                            className="w-24 h-24 rounded-xl border border-slate-200 dark:border-slate-700 bg-white p-1 shrink-0"
                          />
                          <p className="text-slate-600 dark:text-slate-300">
                            {translateText(
                              'Scan the new QR code, then enter the 6-digit code to activate it.'
                            )}
                          </p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            required
                            value={reconfigCode}
                            onChange={(e) => setReconfigCode(e.target.value)}
                            placeholder={translateText('6-digit TOTP code')}
                            className="flex-1 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs font-mono focus:ring-2 focus:ring-brand/20 focus:border-brand outline-none"
                          />
                          <button
                            type="submit"
                            disabled={toggling2fa || !reconfigCode}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-50 transition-colors"
                          >
                            {translateText('Confirm & Activate')}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>

              {/* Passkeys & Biometric Login Card */}
              <PasskeyManagerCard />

              {/* Session Inactivity Timeout & Heartbeat Card */}
              <SessionInactivityCard />

              {/* Password Form */}
              <form onSubmit={handleUpdatePassword} className={`${cardSurfaceClass} space-y-5`}>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-brand dark:text-blue-400" />
                    <span>{translateText('Change Account Password')}</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    {translateText(
                      'Ensure your account is using a secure password to protect organization access.'
                    )}
                  </p>
                </div>

                <AnimatePresence>
                  {passwordSuccess && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>{translateText('Account password updated successfully!')}</span>
                    </motion.div>
                  )}

                  {passwordError && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-300 text-xs font-bold flex items-center gap-2"
                    >
                      <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      <span>{passwordError}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {translateText('Current Password *')}
                    </label>
                    <div className="relative">
                      <input
                        type={showCurrentPassword ? 'text' : 'password'}
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full pl-4 pr-10 py-2.5 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs font-semibold focus:ring-2 focus:ring-brand/20 focus:border-brand outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        aria-label={translateText(
                          showCurrentPassword ? 'Hide password' : 'Show password'
                        )}
                        className="absolute right-3.5 top-2.5 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                      >
                        {showCurrentPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {translateText('New Password *')}
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder={translateText('At least 8 characters')}
                        className="w-full pl-4 pr-10 py-2.5 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-xs font-semibold focus:ring-2 focus:ring-brand/20 focus:border-brand outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        aria-label={translateText(
                          showNewPassword ? 'Hide password' : 'Show password'
                        )}
                        className="absolute right-3.5 top-2.5 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {translateText('Confirm New Password *')}
                    </label>
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={translateText('Re-type new password')}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="px-6 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-black shadow-sm shadow-brand/20 transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                  >
                    {savingPassword ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{translateText('Updating Password...')}</span>
                      </>
                    ) : passwordSuccess ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-300" />
                        <span>{translateText('Password Updated!')}</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>{translateText('Update Password')}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 3: Active Sessions */}
          {activeTab === 'sessions' && (
            <div className="space-y-4">
              {sessionActionMsg && (
                <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold">
                  {sessionActionMsg}
                </div>
              )}
              <ActiveSessionsCard
                sessions={sessions}
                loadingSessions={loadingSessions}
                onRefresh={loadSessions}
                onLogoutAllOther={handleLogoutOtherDevices}
                onRevokeSession={handleRevokeSession}
              />
            </div>
          )}
        </main>
      </div>

      <TwoFactorEnrollmentModal
        open={showEnroll2faModal}
        onClose={() => setShowEnroll2faModal(false)}
        onSuccess={({ secret, recoveryCodes }) => {
          setTwoFactorEnabled(true);
          setUser((prev: any) => (prev ? { ...prev, two_factor_enabled: true } : prev));
          setTwoFactorSecret(secret);
          refreshCurrentUser();
          if (recoveryCodes.length > 0) {
            setNewRecoveryCodes(recoveryCodes);
            setShowRecoveryCodesModal(true);
          }
        }}
      />

      <TwoFactorDisableModal
        open={showDisable2faModal}
        onClose={() => setShowDisable2faModal(false)}
        onSuccess={() => {
          setTwoFactorEnabled(false);
          setUser((prev: any) => (prev ? { ...prev, two_factor_enabled: false } : prev));
          setTwoFactorSecret(null);
          refreshCurrentUser();
        }}
      />

      <TwoFactorRecoveryCodesModal
        isOpen={showRecoveryCodesModal}
        onClose={() => setShowRecoveryCodesModal(false)}
        initialCodes={newRecoveryCodes.length > 0 ? newRecoveryCodes : undefined}
      />

      <EmailVerificationOtpModal
        isOpen={showEmailOtpModal}
        onClose={() => setShowEmailOtpModal(false)}
        email={user?.email || ''}
        onSuccess={() => {
          const refreshed = getAuthUser();
          if (refreshed) {
            setUser(refreshed);
          } else {
            setUser((prev: any) =>
              prev
                ? {
                    ...prev,
                    email_verified_at: new Date().toISOString(),
                    is_email_verified: true,
                  }
                : prev
            );
          }
          toast.success(translateText('Email address verified successfully!'));
        }}
      />
    </div>
  );
}
