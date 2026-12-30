/**
 * Author: Antigravity Team
 * Date: 2026-11-17
 * Task: BD-0170 - Global Theme & System Preference Synchronization Provider
 */
'use client';

import React, { useEffect, useState } from 'react';
import { ToastProvider } from './ToastContext';
import { ConfirmProvider } from './ConfirmContext';
import { LoadingProvider } from './LoadingContext';
import { LanguageProvider } from './LanguageContext';
import { GlobalMaintenanceBanner } from './GlobalMaintenanceBanner';
import { syncBrowserSessionLocation } from '@/lib/sessionLocation';
import { bootstrapAuthSession, getAuthToken, getAuthUser } from '@/lib/api/client';
import {
  applyUserThemePreferences,
  getUserThemePreferences,
} from '@/components/settings/UserSettingsModal';

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    let active = true;
    const initSession = async () => {
      if (getAuthUser() && !getAuthToken()) {
        await bootstrapAuthSession();
      }
      if (active) setSessionReady(true);
    };
    void initSession();

    const syncTheme = () => {
      applyUserThemePreferences(getUserThemePreferences());
    };

    syncTheme();

    const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      const prefs = getUserThemePreferences();
      if (prefs.theme === 'system') {
        applyUserThemePreferences(prefs);
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (!e.key || e.key === 'cb_user_preferences') {
        syncTheme();
      }
    };

    mediaQuery?.addEventListener?.('change', handleSystemChange);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('cb_theme_updated', syncTheme);

    syncBrowserSessionLocation();
    const handleUserSync = () => syncBrowserSessionLocation(true);
    window.addEventListener('cb_user_updated', handleUserSync);

    return () => {
      active = false;
      mediaQuery?.removeEventListener?.('change', handleSystemChange);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('cb_theme_updated', syncTheme);
      window.removeEventListener('cb_user_updated', handleUserSync);
    };
  }, []);

  return (
    <LanguageProvider>
      <ToastProvider>
        <ConfirmProvider>
          <LoadingProvider>
            <GlobalMaintenanceBanner />
            {sessionReady ? (
              children
            ) : (
              <div className="min-h-screen w-full flex items-center justify-center bg-canvas text-xs font-bold text-slate-500">
                Restoring secure session...
              </div>
            )}
          </LoadingProvider>
        </ConfirmProvider>
      </ToastProvider>
    </LanguageProvider>
  );
}
