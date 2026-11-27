/**
 * Author: Antigravity Team
 * Date: 2026-11-26
 * Task: BD-0171 - Bilingual Formatting & Tenant Content Localization Helpers
 */

import type { AppLanguage } from '@/components/common/LanguageContext';

export function formatCurrency(
  amount: number | string,
  currency: 'USD' | 'KHR' = 'USD',
  language: AppLanguage = 'en'
): string {
  const num = Number(amount || 0);
  if (currency === 'KHR') {
    const formatted = Math.round(num).toLocaleString(language === 'km' ? 'km-KH' : 'en-US');
    return `${formatted} ៛`;
  }
  return `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDate(
  date: string | Date | null | undefined,
  language: AppLanguage = 'en'
): string {
  if (!date) return '—';
  const parsed = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString(language === 'km' ? 'km-KH' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function getLocalizedName<T extends { name?: string | null; name_km?: string | null }>(
  item: T | null | undefined,
  language: AppLanguage = 'en'
): string {
  if (!item) return '';
  if (language === 'km' && item.name_km && item.name_km.trim().length > 0) {
    return item.name_km;
  }
  return item.name || '';
}
