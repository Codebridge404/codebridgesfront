/**
 * Author: Antigravity Team
 * Date: 2026-12-21
 * Task: UX-AUTH-REDESIGN - Shared zero-scroll split-screen auth shell with transparent illustration & EN/KM support
 */

'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { LanguageToggle, useTranslation } from '@/components/common';

interface AuthSplitShellProps {
  illustrationSrc: string;
  illustrationAlt: string;
  heroTitleKey: string;
  heroSubtitleKey: string;
  backHref: string;
  backLabelKey: string;
  children: React.ReactNode;
}

export function AuthSplitShell({
  illustrationSrc,
  illustrationAlt,
  heroTitleKey,
  heroSubtitleKey,
  backHref,
  backLabelKey,
  children,
}: AuthSplitShellProps) {
  const { t } = useTranslation();

  return (
    <div className="h-screen w-screen overflow-hidden grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-brand selection:text-white">
      {/* Left Showcase Panel (Desktop) */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative h-full flex-col justify-between p-8 xl:p-10 bg-gradient-to-br from-blue-50 via-indigo-50/70 to-sky-50 dark:from-slate-900 dark:via-blue-950/40 dark:to-slate-900 border-r border-slate-200/70 dark:border-slate-800 overflow-hidden">
        {/* Subtle ambient accent shapes */}
        <div className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-brand/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-indigo-500/10 blur-3xl" />

        {/* Top Brand Row */}
        <div className="relative z-10 flex items-center justify-between shrink-0">
          <Link href="/launchpad" className="inline-flex items-center gap-2.5 group">
            <img
              src="/logo/Codebridge.png"
              alt="CodeBridges Logo"
              className="w-9 h-9 object-contain group-hover:scale-105 transition-transform"
            />
            <span className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
              Code<span className="text-brand">Bridges</span>
            </span>
          </Link>

          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-brand transition-colors px-3 py-1.5 rounded-full bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t(backLabelKey)}</span>
          </Link>
        </div>

        {/* Center Transparent Illustration (Height-constrained so it never overflows 100vh) */}
        <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center py-4">
          <img
            src={illustrationSrc}
            alt={illustrationAlt}
            className="w-full max-w-[500px] xl:max-w-[560px] max-h-[54vh] object-contain drop-shadow-[0_18px_36px_rgba(37,99,235,0.14)] select-none"
          />
        </div>

        {/* Bottom Plain-Language Caption */}
        <div className="relative z-10 max-w-lg space-y-1.5 shrink-0">
          <h2 className="text-xl xl:text-2xl font-black tracking-tight text-slate-900 dark:text-white leading-snug">
            {t(heroTitleKey)}
          </h2>
          <p className="text-xs xl:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
            {t(heroSubtitleKey)}
          </p>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="col-span-1 lg:col-span-6 xl:col-span-5 h-full flex flex-col justify-between px-5 sm:px-8 lg:px-10 xl:px-12 py-4 sm:py-5 overflow-hidden">
        {/* Top Utility Row: Mobile Brand/Back + Language Switcher */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 lg:hidden">
            <Link href="/launchpad" className="inline-flex items-center gap-2">
              <img
                src="/logo/Codebridge.png"
                alt="CodeBridges Logo"
                className="w-8 h-8 object-contain"
              />
              <span className="text-sm font-black tracking-tight text-slate-900 dark:text-white">
                Code<span className="text-brand">Bridges</span>
              </span>
            </Link>
          </div>

          <div className="hidden lg:block" />

          <div className="flex items-center gap-2">
            <Link
              href={backHref}
              className="lg:hidden inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-brand px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t(backLabelKey)}</span>
            </Link>
            <LanguageToggle compact />
          </div>
        </div>

        {/* Centered Form Area */}
        <div className="flex-1 min-h-0 flex items-center justify-center py-2">
          <div className="w-full max-w-md">{children}</div>
        </div>

        {/* Minimal Footer */}
        <div className="shrink-0 flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-medium pt-1">
          <ShieldCheck className="w-3.5 h-3.5 text-brand/80" />
          <span>{t('auth.secureFooter')}</span>
        </div>
      </div>
    </div>
  );
}
