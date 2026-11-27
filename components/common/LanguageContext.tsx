/**
 * Author: Antigravity Team
 * Date: 2026-11-26
 * Task: BD-0171 - Global Bilingual Language Provider (English / Khmer)
 */
'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import enMessages from '@/messages/en.json';
import kmMessages from '@/messages/km.json';
import { updateLanguagePreferenceApi } from '@/lib/api/auth';

export type AppLanguage = 'en' | 'km';

const DICTIONARIES: Record<AppLanguage, Record<string, any>> = {
  en: enMessages,
  km: kmMessages,
};

const PREFS_STORAGE_KEY = 'cb_user_preferences';
const POS_LANG_STORAGE_KEY = 'cb_pos_lang';

function resolveNestedKey(obj: Record<string, any>, path: string): string | undefined {
  const parts = path.split('.');
  let current: any = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    params[key] !== undefined ? String(params[key]) : `{${key}}`
  );
}

export function getStoredLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.language === 'km' || parsed?.language === 'en') {
        return parsed.language;
      }
    }
    const posLang = localStorage.getItem(POS_LANG_STORAGE_KEY);
    if (posLang === 'km' || posLang === 'en') {
      return posLang;
    }
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function applyDocumentLanguage(lang: AppLanguage) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.documentElement.setAttribute('data-lang', lang);
}

export function persistLanguagePreference(lang: AppLanguage) {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const next = { ...parsed, language: lang };
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
    localStorage.setItem(POS_LANG_STORAGE_KEY, lang);
    applyDocumentLanguage(lang);
    window.dispatchEvent(new CustomEvent('cb_language_updated', { detail: lang }));
    window.dispatchEvent(new CustomEvent('cb_pos_lang_changed', { detail: lang }));
    window.dispatchEvent(new CustomEvent('cb_theme_updated', { detail: next }));
  } catch {
    // ignore storage errors
  }
}

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  translateText: (text: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: () => {},
  toggleLanguage: () => {},
  t: (key: string) => key,
  translateText: (text: string) => text,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>('en');

  useEffect(() => {
    const initial = getStoredLanguage();
    setLanguageState(initial);
    applyDocumentLanguage(initial);

    const syncFromStorage = () => {
      const latest = getStoredLanguage();
      setLanguageState(latest);
      applyDocumentLanguage(latest);
    };

    const handleStorage = (e: StorageEvent) => {
      if (!e.key || e.key === PREFS_STORAGE_KEY || e.key === POS_LANG_STORAGE_KEY) {
        syncFromStorage();
      }
    };

    const handleLanguageEvent = (e: Event) => {
      const detail = (e as CustomEvent<AppLanguage>).detail;
      if (detail === 'en' || detail === 'km') {
        setLanguageState(detail);
        applyDocumentLanguage(detail);
      } else {
        syncFromStorage();
      }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('cb_language_updated', handleLanguageEvent);
    window.addEventListener('cb_theme_updated', syncFromStorage);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('cb_language_updated', handleLanguageEvent);
      window.removeEventListener('cb_theme_updated', syncFromStorage);
    };
  }, []);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
    persistLanguagePreference(lang);
    void updateLanguagePreferenceApi(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next: AppLanguage = prev === 'en' ? 'km' : 'en';
      persistLanguagePreference(next);
      void updateLanguagePreferenceApi(next);
      return next;
    });
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      const activeDict = DICTIONARIES[language] || DICTIONARIES.en;
      const value =
        resolveNestedKey(activeDict, key) ??
        resolveNestedKey(DICTIONARIES.en, key) ??
        key;
      return interpolate(value, params);
    },
    [language]
  );

  const translateText = useCallback(
    (text: string): string => {
      if (!text || language === 'en') return text;
      const uiMap = (DICTIONARIES[language] as Record<string, any>)?.ui;
      if (uiMap && typeof uiMap[text] === 'string') {
        return uiMap[text];
      }
      return text;
    },
    [language]
  );

  const contextValue = useMemo(
    () => ({ language, setLanguage, toggleLanguage, t, translateText }),
    [language, setLanguage, toggleLanguage, t, translateText]
  );

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function useTranslation() {
  return useContext(LanguageContext);
}
