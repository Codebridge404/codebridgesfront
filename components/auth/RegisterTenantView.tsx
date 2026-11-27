'use client';

import React, { Suspense } from 'react';
import { RegisterTenantForm } from './RegisterTenantForm';
import { AuthTechBackground } from './AuthTechBackground';
import { useTranslation } from '@/components/common';

function RegisterTenantFallback() {
  const { translateText } = useTranslation();
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center font-sans text-xs text-slate-500 font-bold">
      {translateText('Loading workspace setup...')}
    </div>
  );
}

export function RegisterTenantView() {
  return (
    <Suspense fallback={<RegisterTenantFallback />}>
      <div className="relative min-h-screen bg-canvas font-sans text-slate-900 selection:bg-brand selection:text-white">
        {/* Cyber-Security Matrix & Interactive Spotlight */}
        <AuthTechBackground />
        <div className="relative z-10">
          <RegisterTenantForm />
        </div>
      </div>
    </Suspense>
  );
}
