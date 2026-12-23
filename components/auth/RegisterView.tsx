/**
 * Author: Antigravity Team
 * Date: 2026-12-21
 * Task: UX-AUTH-REDESIGN - Zero-scroll split-screen Sign Up page with transparent illustration
 */

'use client';

import React, { Suspense } from 'react';
import { RegisterForm } from './RegisterForm';
import { AuthSplitShell } from './AuthSplitShell';
import { useTranslation } from '@/components/common';

function RegisterFallback() {
  const { t } = useTranslation();
  return (
    <div className="h-screen w-screen overflow-hidden bg-white dark:bg-slate-950 flex items-center justify-center font-sans text-xs text-slate-500 font-bold">
      {t('common.loading')}
    </div>
  );
}

export function RegisterView() {
  return (
    <Suspense fallback={<RegisterFallback />}>
      <AuthSplitShell
        illustrationSrc="/illustration/signup-account.webp"
        illustrationAlt="Create Account Security Illustration"
        preloadIllustrationSrc="/illustration/signin-security.webp"
        heroTitleKey="auth.heroSignUpTitle"
        heroSubtitleKey="auth.heroSignUpSubtitle"
        backHref="/login"
        backLabelKey="auth.backToSignIn"
      >
        <RegisterForm />
      </AuthSplitShell>
    </Suspense>
  );
}
