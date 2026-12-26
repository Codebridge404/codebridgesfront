/**
 * Author: Antigravity Team
 * Date: 2026-12-23
 * Task: UX-AUTH-REDESIGN - Shared zero-scroll split-screen auth shell with Framer Motion transitions, fast WebP illustration loading & EN/KM support
 */

'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { LanguageToggle, useTranslation } from '@/components/common';

interface AuthSplitShellProps {
  illustrationSrc: string;
  illustrationAlt: string;
  preloadIllustrationSrc?: string;
  heroTitleKey: string;
  heroSubtitleKey: string;
  backHref: string;
  backLabelKey: string;
  children: React.ReactNode;
}

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function AuthSplitShell({
  illustrationSrc,
  illustrationAlt,
  preloadIllustrationSrc,
  heroTitleKey,
  heroSubtitleKey,
  backHref,
  backLabelKey,
  children,
}: AuthSplitShellProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);

  // Sync loaded state immediately if image is already in browser cache
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setImageLoaded(true);
    } else {
      setImageLoaded(false);
    }
  }, [illustrationSrc]);

  // Warm the sibling auth illustration in the background so Sign In <-> Sign Up feels instant
  useEffect(() => {
    if (!preloadIllustrationSrc) return;
    const preloader = new window.Image();
    preloader.decoding = 'async';
    preloader.src = preloadIllustrationSrc;
  }, [preloadIllustrationSrc]);

  return (
    <div className="h-screen w-screen overflow-hidden grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-brand selection:text-white">
      {/* Left Showcase Panel (Desktop) */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative h-full flex-col justify-between p-8 xl:p-10 bg-gradient-to-br from-blue-50 via-indigo-50/70 to-sky-50 dark:from-slate-900 dark:via-blue-950/40 dark:to-slate-900 border-r border-slate-200/70 dark:border-slate-800 overflow-hidden">
        {/* Subtle ambient accent shapes */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-brand/10 blur-3xl"
          animate={
            prefersReducedMotion
              ? undefined
              : { scale: [1, 1.08, 1], opacity: [0.75, 1, 0.75] }
          }
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-indigo-500/10 blur-3xl"
          animate={
            prefersReducedMotion
              ? undefined
              : { scale: [1, 1.1, 1], opacity: [0.7, 1, 0.7] }
          }
          transition={{ duration: 9.5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
        />

        {/* Top Brand Row */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: SMOOTH_EASE }}
          className="relative z-10 flex items-center justify-between shrink-0"
        >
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
        </motion.div>

        {/* Center Transparent Illustration (Height-constrained so it never overflows 100vh) */}
        <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center py-4">
          {/* Lightweight shimmer placeholder while decoding */}
          {!imageLoaded && (
            <div
              aria-hidden="true"
              className="absolute w-full max-w-[440px] aspect-[1120/936] rounded-3xl bg-gradient-to-br from-blue-100/70 via-white/60 to-indigo-100/70 dark:from-slate-800/60 dark:via-slate-800/30 dark:to-slate-900/60 animate-pulse"
            />
          )}

          <motion.div
            key={illustrationSrc}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 18, scale: 0.96 }
            }
            animate={{
              opacity: imageLoaded ? 1 : 0,
              y: 0,
              scale: 1,
            }}
            transition={{ duration: 0.45, ease: SMOOTH_EASE }}
            className="w-full flex items-center justify-center"
          >
            <motion.img
              ref={imgRef}
              src={illustrationSrc}
              alt={illustrationAlt}
              width={1120}
              height={939}
              loading="eager"
              decoding="async"
              fetchPriority="high"
              onLoad={() => setImageLoaded(true)}
              animate={prefersReducedMotion ? undefined : { y: [0, -7, 0] }}
              transition={
                prefersReducedMotion
                  ? undefined
                  : { duration: 5.5, repeat: Infinity, ease: 'easeInOut' }
              }
              className="w-full max-w-[500px] xl:max-w-[560px] max-h-[54vh] object-contain drop-shadow-[0_14px_28px_rgba(37,99,235,0.12)] select-none will-change-transform"
            />
          </motion.div>
        </div>

        {/* Bottom Plain-Language Caption */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1, ease: SMOOTH_EASE }}
          className="relative z-10 max-w-lg space-y-1.5 shrink-0"
        >
          <h2 className="text-xl xl:text-2xl font-black tracking-tight text-slate-900 dark:text-white leading-snug">
            {t(heroTitleKey)}
          </h2>
          <p className="text-xs xl:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
            {t(heroSubtitleKey)}
          </p>
        </motion.div>
      </div>

      {/* Right Form Panel */}
      <div className="col-span-1 lg:col-span-6 xl:col-span-5 h-full flex flex-col justify-between px-5 sm:px-8 lg:px-10 xl:px-12 py-4 sm:py-5 overflow-hidden">
        {/* Top Utility Row: Mobile Brand/Back + Language Switcher */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: SMOOTH_EASE }}
          className="flex items-center justify-between gap-2 shrink-0"
        >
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
        </motion.div>

        {/* Centered Form Area */}
        <div className="flex-1 min-h-0 flex items-center justify-center py-2">
          <motion.div
            initial={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 16, y: 6 }
            }
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ duration: 0.38, ease: SMOOTH_EASE }}
            className="w-full max-w-md"
          >
            {children}
          </motion.div>
        </div>

        {/* Minimal Footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35, delay: 0.15 }}
          className="shrink-0 flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-medium pt-1"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-brand/80" />
          <span>{t('auth.secureFooter')}</span>
        </motion.div>
      </div>
    </div>
  );
}
