'use client';

import React, { Suspense } from 'react';
import { RegisterForm } from './RegisterForm';
import { AuthTechBackground } from './AuthTechBackground';
import { LanguageToggle, useTranslation } from '@/components/common';

function RegisterFallback() {
  const { translateText } = useTranslation();
  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center font-sans text-xs text-slate-500 font-bold">
      {translateText('Loading registration...')}
    </div>
  );
}

export function RegisterView() {
  return (
    <Suspense fallback={<RegisterFallback />}>
      <div className="relative min-h-screen w-full flex items-center justify-center bg-canvas text-slate-900 p-4 font-sans selection:bg-brand selection:text-white">
        {/* Cyber-Security Matrix & Interactive Spotlight */}
        <AuthTechBackground />
        <div className="fixed top-4 right-4 z-20">
          <LanguageToggle />
        </div>
        <div className="relative z-10 w-full flex items-center justify-center">
          <RegisterForm />
        </div>
      </div>
    </Suspense>
  );
}
