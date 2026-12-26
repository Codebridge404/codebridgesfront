/**
 * Author: Antigravity Team
 * Date: 2026-12-21
 * Task: UX-AUTH-REDESIGN - Zero-scroll split-screen Sign In page with transparent illustration
 */

'use client';

import React, { Suspense } from 'react';
import { LoginForm } from './LoginForm';
import { AuthSplitShell } from './AuthSplitShell';
import { useTranslation } from '@/components/common';

function LoginFallback() {
  const { t } = useTranslation();
  return (
    <div className="h-screen w-screen overflow-hidden bg-white dark:bg-slate-950 flex items-center justify-center font-sans text-xs text-slate-500 font-bold">
      {t('common.loading')}
    </div>
  );
}

export function LoginView() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <AuthSplitShell
        illustrationSrc="/illustration/signin-security.webp"
        illustrationAlt="Secure Sign In Illustration"
        preloadIllustrationSrc="/illustration/signup-account.webp"
        heroTitleKey="auth.heroSignInTitle"
        heroSubtitleKey="auth.heroSignInSubtitle"
        backHref="/launchpad"
        backLabelKey="auth.backToLaunchpad"
      >
        <LoginForm />
      </AuthSplitShell>
    </Suspense>
  );
}
