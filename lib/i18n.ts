/**
 * Author: Antigravity Team
 * Date: 2026-11-26
 * Task: BD-0171 - Unified POS & Global Bilingual Translation Helper
 */
'use client';

import enMessages from '@/messages/en.json';
import kmMessages from '@/messages/km.json';
import { useLanguage, type AppLanguage } from '@/components/common/LanguageContext';

export type PosLanguage = AppLanguage;

export const POS_TRANSLATIONS: Record<string, { en: string; km: string }> = Object.keys(
  enMessages.pos
).reduce(
  (acc, key) => {
    const enVal = (enMessages.pos as Record<string, string>)[key] || key;
    const kmVal = (kmMessages.pos as Record<string, string>)[key] || enVal;
    acc[key] = { en: enVal, km: kmVal };
    return acc;
  },
  {} as Record<string, { en: string; km: string }>
);

export function getTranslation(key: string, lang: PosLanguage = 'en'): string {
  if (POS_TRANSLATIONS[key]) {
    return POS_TRANSLATIONS[key][lang] || POS_TRANSLATIONS[key].en;
  }
  return key;
}

export function usePosLanguage() {
  const { language, setLanguage, toggleLanguage } = useLanguage();

  return {
    lang: language,
    setLang: setLanguage,
    toggleLanguage,
    t: (key: string) => getTranslation(key, language),
  };
}
