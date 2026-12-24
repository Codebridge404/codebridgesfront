/**
 * Author: Antigravity Team
 * Date: 2026-12-23
 * Task: UX-PROFILE-DRAWER-REDESIGN - Polished slide-over Profile & Display Preferences drawer with Light/Dark mode, EN/KM i18n & Framer Motion
 */

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  User,
  LogOut,
  Sun,
  Moon,
  Monitor,
  Type,
  Palette,
  Layout,
  Volume2,
  VolumeX,
  Eye,
  RotateCcw,
  Check,
  X,
  ArrowUpRight,
  Languages,
  Sparkles,
} from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common/LanguageContext';
import { updateLanguagePreferenceApi } from '@/lib/api/auth';
import {
  UserThemePreferences,
  DEFAULT_PREFERENCES,
  LIGHT_BG_COLORS,
  ACCENT_COLORS,
  applyUserThemePreferences,
} from './UserSettingsModal';

export interface ProfileSettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  side?: 'left' | 'right';
  user: any;
  avatarUrl: string | null;
  userInitials: string;
  roleTitle: string;
  profileRoute: string;
  onLogout: () => void;
}

export function ProfileSettingsDrawer({
  isOpen,
  onClose,
  side = 'right',
  user,
  avatarUrl,
  userInitials,
  roleTitle,
  profileRoute,
  onLogout,
}: ProfileSettingsDrawerProps) {
  const { t, translateText } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [prefs, setPrefs] = useState<UserThemePreferences>(DEFAULT_PREFERENCES);
  const [savedBadge, setSavedBadge] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem('cb_user_preferences');
      if (raw) {
        setPrefs({ ...DEFAULT_PREFERENCES, ...JSON.parse(raw) });
      }
    } catch {
      // ignore storage errors
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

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
    setSavedBadge(true);
    setTimeout(() => setSavedBadge(false), 1400);
  };

  const handleResetDefaults = () => {
    setPrefs(DEFAULT_PREFERENCES);
    if (typeof window !== 'undefined') {
      localStorage.setItem('cb_user_preferences', JSON.stringify(DEFAULT_PREFERENCES));
      applyUserThemePreferences(DEFAULT_PREFERENCES);
      window.dispatchEvent(new CustomEvent('cb_theme_updated', { detail: DEFAULT_PREFERENCES }));
    }
    setSavedBadge(true);
    setTimeout(() => setSavedBadge(false), 1400);
  };

  const isDarkPreview =
    prefs.theme === 'dark' ||
    (prefs.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches);

  const previewSurfaceBg = isDarkPreview ? '#090d16' : prefs.lightBgColor || '#FFFFFF';
  const slideOffset = side === 'left' ? '-100%' : '100%';

  return (
    <Portal>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="profile-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className={`fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[3px] flex ${
              side === 'left' ? 'justify-start' : 'justify-end'
            }`}
            onClick={(e) => {
              if (e.target === e.currentTarget) onClose();
            }}
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              initial={prefersReducedMotion ? { opacity: 0 } : { x: slideOffset }}
              animate={{ x: 0, opacity: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: slideOffset }}
              transition={{ type: 'spring', damping: 32, stiffness: 340 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-[360px] sm:max-w-[400px] h-full bg-white dark:bg-slate-900 shadow-2xl flex flex-col font-sans text-slate-800 dark:text-slate-100 overflow-hidden ${
                side === 'left'
                  ? 'sm:rounded-r-3xl border-r border-slate-200/80 dark:border-slate-800'
                  : 'sm:rounded-l-3xl border-l border-slate-200/80 dark:border-slate-800'
              }`}
            >
              {/* 1. Elevated Profile Identity Header */}
              <div className="relative px-5 pt-5 pb-4 bg-gradient-to-br from-brand/[0.07] via-indigo-50/50 to-white dark:from-brand/20 dark:via-slate-900 dark:to-slate-900 border-b border-slate-200/70 dark:border-slate-800 shrink-0">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-brand via-blue-400 to-indigo-500"
                />

                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="relative shrink-0">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={user?.name || 'User'}
                          className="w-12 h-12 rounded-2xl object-cover ring-2 ring-white dark:ring-slate-800 shadow-sm"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand to-indigo-600 text-white font-black flex items-center justify-center text-sm ring-2 ring-white dark:ring-slate-800 shadow-sm">
                          {userInitials}
                        </div>
                      )}
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900"
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-black text-slate-900 dark:text-white truncate leading-tight">
                        {user?.name || 'User'}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {user?.email || ''}
                      </p>
                      <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-subtle dark:bg-brand/20 text-brand dark:text-blue-300 border border-brand-border/60 dark:border-brand/30">
                        <Sparkles className="w-2.5 h-2.5" />
                        {roleTitle}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                    title={translateText('Close')}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Quick Link to Full Profile Page */}
                <Link
                  href={profileRoute}
                  onClick={onClose}
                  className="mt-4 w-full px-3.5 py-2.5 rounded-xl bg-white/90 dark:bg-slate-800/80 hover:bg-brand-subtle/70 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:shadow-sm hover:-translate-y-[1px] text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-brand flex items-center justify-between transition-all group"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-brand-subtle dark:bg-brand/20 text-brand flex items-center justify-center">
                      <User className="w-3.5 h-3.5" />
                    </span>
                    <span>{t('nav.profile')}</span>
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-brand group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </Link>
              </div>

              {/* 2. Scrollable Bento Preferences Content */}
              <div className="px-4 py-4 overflow-y-auto flex-1 space-y-3.5 bg-slate-50/50 dark:bg-slate-950/40">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {translateText('Display Preferences')}
                  </span>
                  <AnimatePresence>
                    {savedBadge && (
                      <motion.span
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-800/60 inline-flex items-center gap-1"
                      >
                        <Check className="w-2.5 h-2.5" />
                        {translateText('Saved')}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>

                {/* Card A: Appearance (Theme + Accent + Canvas Surface) */}
                <div className="bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] space-y-4">
                  {/* Theme Mode */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                      <Sun className="w-3.5 h-3.5 text-brand" />
                      <span>{translateText('Theme')}</span>
                    </label>
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/80">
                      {[
                        { id: 'light', label: 'Light', icon: Sun },
                        { id: 'dark', label: 'Dark', icon: Moon },
                        { id: 'system', label: 'System', icon: Monitor },
                      ].map((item) => {
                        const Icon = item.icon;
                        const active = prefs.theme === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => updatePreference('theme', item.id as any)}
                            className={`relative py-1.5 px-2 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5 text-[11px] font-bold ${
                              active
                                ? 'text-white'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="profileDrawerThemePill"
                                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                className="absolute inset-0 bg-brand rounded-lg shadow-xs"
                              />
                            )}
                            <Icon className="w-3.5 h-3.5 relative z-10" />
                            <span className="relative z-10">{translateText(item.label)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Accent Color Swatches */}
                  <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                    <label className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 text-brand" />
                      <span>{t('settings.accentColor')}</span>
                    </label>
                    <div className="flex items-center gap-2.5 flex-wrap pt-0.5">
                      {ACCENT_COLORS.map((c) => {
                        const active = prefs.accentColor.toLowerCase() === c.hex.toLowerCase();
                        return (
                          <button
                            key={c.hex}
                            type="button"
                            title={c.name}
                            onClick={() => updatePreference('accentColor', c.hex)}
                            className={`w-6 h-6 rounded-full transition-all cursor-pointer flex items-center justify-center shadow-2xs ${
                              active
                                ? 'ring-2 ring-offset-2 ring-brand dark:ring-offset-slate-900 scale-110'
                                : 'hover:scale-110 opacity-90 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: c.hex }}
                          >
                            {active && <Check className="w-3 h-3 text-white stroke-[3]" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Canvas Surface & Light Tint */}
                  <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                        <Layout className="w-3.5 h-3.5 text-brand" />
                        <span>{translateText('Canvas Surface')}</span>
                      </label>
                      {prefs.theme !== 'dark' && (
                        <div className="flex items-center gap-1.5">
                          {LIGHT_BG_COLORS.map((bg) => {
                            const active =
                              (prefs.lightBgColor || '#FFFFFF').toLowerCase() ===
                              bg.hex.toLowerCase();
                            return (
                              <button
                                key={bg.hex}
                                type="button"
                                onClick={() => updatePreference('lightBgColor', bg.hex)}
                                title={bg.name}
                                className={`w-4 h-4 rounded-full border transition-all cursor-pointer flex items-center justify-center ${
                                  active
                                    ? 'border-brand ring-2 ring-brand/40 scale-110'
                                    : 'border-slate-300 dark:border-slate-600 hover:scale-105'
                                }`}
                                style={{ backgroundColor: bg.hex }}
                              >
                                {active && <Check className="w-2.5 h-2.5 text-brand" />}
                              </button>
                            );
                          })}
                          <input
                            type="color"
                            title={translateText('Custom Background Tint')}
                            value={prefs.lightBgColor || '#FFFFFF'}
                            onChange={(e) =>
                              updatePreference('lightBgColor', e.target.value.toUpperCase())
                            }
                            className="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-600 cursor-pointer p-0 bg-transparent"
                          />
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'flat', label: 'Flat' },
                        { id: 'mesh', label: 'Mesh' },
                        { id: 'grid', label: 'Grid' },
                      ].map((item) => {
                        const active = prefs.canvasStyle === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              updatePreference(
                                'canvasStyle',
                                item.id as UserThemePreferences['canvasStyle']
                              )
                            }
                            className={`p-1.5 rounded-xl text-center transition-all cursor-pointer border ${
                              active
                                ? 'border-brand bg-brand-subtle/40 dark:bg-brand/15 shadow-2xs'
                                : 'border-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800/70 hover:-translate-y-[1px]'
                            }`}
                          >
                            <div
                              className="relative h-9 w-full rounded-lg mb-1.5 border border-slate-200/80 dark:border-slate-700/80 overflow-hidden"
                              style={{ backgroundColor: previewSurfaceBg }}
                            >
                              {item.id === 'mesh' && (
                                <div
                                  className="absolute inset-0"
                                  style={{
                                    background: `radial-gradient(circle at 18% 22%, ${prefs.accentColor}40, transparent 58%), radial-gradient(circle at 82% 80%, rgba(139,92,246,0.28), transparent 55%)`,
                                  }}
                                />
                              )}
                              {item.id === 'grid' && (
                                <div
                                  className="absolute inset-0"
                                  style={{
                                    backgroundImage: `linear-gradient(to right, ${prefs.accentColor}30 1px, transparent 1px), linear-gradient(to bottom, ${prefs.accentColor}30 1px, transparent 1px)`,
                                    backgroundSize: '8px 8px',
                                  }}
                                />
                              )}
                              {/* Subtle miniature UI bar preview */}
                              <div className="absolute top-1.5 left-1.5 flex gap-0.5">
                                <span className="w-1 h-1 rounded-full bg-slate-400/60" />
                                <span className="w-1 h-1 rounded-full bg-slate-400/60" />
                              </div>
                            </div>
                            <span
                              className={`text-[10px] font-extrabold ${
                                active ? 'text-brand' : 'text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {translateText(item.label)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Card B: Typography & Accessibility */}
                <div className="bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] space-y-3">
                  {/* Text Size */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                      <Type className="w-3.5 h-3.5 text-brand" />
                      <span>{t('settings.textSize')}</span>
                    </label>
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/80">
                      {[
                        { id: 'compact', label: 'Small', scale: '15px', previewClass: 'text-[10px]' },
                        { id: 'standard', label: 'Default', scale: '17px', previewClass: 'text-[11px]' },
                        { id: 'large', label: 'Large', scale: '19px', previewClass: 'text-xs' },
                      ].map((item) => {
                        const active = prefs.fontSize === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            title={item.scale}
                            onClick={() => updatePreference('fontSize', item.id as any)}
                            className={`relative py-1.5 px-2 rounded-lg font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 ${item.previewClass} ${
                              active
                                ? 'text-white'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="profileDrawerFontPill"
                                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                className="absolute inset-0 bg-brand rounded-lg shadow-xs"
                              />
                            )}
                            <span className="relative z-10">{translateText(item.label)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Sound & High Contrast Toggles */}
                  <div className="space-y-1 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => updatePreference('soundEnabled', !prefs.soundEnabled)}
                      className="w-full flex items-center justify-between px-2 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                        <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                          {prefs.soundEnabled ? (
                            <Volume2 className="w-3.5 h-3.5 text-brand" />
                          ) : (
                            <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                          )}
                        </span>
                        <span>{t('settings.soundChimes')}</span>
                      </span>
                      <span
                        className={`w-9 h-5 rounded-full transition-colors p-0.5 flex items-center ${
                          prefs.soundEnabled
                            ? 'bg-brand justify-end'
                            : 'bg-slate-300 dark:bg-slate-700 justify-start'
                        }`}
                      >
                        <motion.span
                          layout
                          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                          className="w-4 h-4 rounded-full bg-white shadow-xs block"
                        />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => updatePreference('highContrast', !prefs.highContrast)}
                      className="w-full flex items-center justify-between px-2 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                        <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                          <Eye
                            className={`w-3.5 h-3.5 ${
                              prefs.highContrast ? 'text-brand' : 'text-slate-400'
                            }`}
                          />
                        </span>
                        <span>{t('settings.highContrast')}</span>
                      </span>
                      <span
                        className={`w-9 h-5 rounded-full transition-colors p-0.5 flex items-center ${
                          prefs.highContrast
                            ? 'bg-brand justify-end'
                            : 'bg-slate-300 dark:bg-slate-700 justify-start'
                        }`}
                      >
                        <motion.span
                          layout
                          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                          className="w-4 h-4 rounded-full bg-white shadow-xs block"
                        />
                      </span>
                    </button>
                  </div>
                </div>

                {/* Card C: Language Switcher */}
                <div className="bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] space-y-2">
                  <label className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Languages className="w-3.5 h-3.5 text-brand" />
                    <span>Language / ភាសា</span>
                  </label>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/80">
                    {[
                      { id: 'en', code: 'EN', label: 'English' },
                      { id: 'km', code: 'KM', label: 'ភាសាខ្មែរ' },
                    ].map((item) => {
                      const active = (prefs.language || 'en') === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => updatePreference('language', item.id as 'en' | 'km')}
                          className={`relative py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                            active
                              ? 'text-white'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="profileDrawerLangPill"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="absolute inset-0 bg-brand rounded-lg shadow-xs"
                            />
                          )}
                          <span
                            className={`relative z-10 text-[9px] font-black px-1 py-0.5 rounded ${
                              active
                                ? 'bg-white/20 text-white'
                                : 'bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {item.code}
                          </span>
                          <span className="relative z-10">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 3. Sticky Footer: Reset + Sign Out */}
              <div className="px-4 py-3 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="px-2.5 py-2 rounded-xl text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{translateText('Reset')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLogout();
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 border border-rose-200/70 dark:border-rose-800/60 text-rose-600 dark:text-rose-400 text-[11px] font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{translateText('Sign Out')}</span>
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
