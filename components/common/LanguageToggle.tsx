/**
 * Author: Antigravity Team
 * Date: 2026-11-26
 * Task: BD-0171 - Quick Bilingual Language Toggle Pill (EN / KH)
 */
'use client';

import React from 'react';
import { Languages } from 'lucide-react';
import { useLanguage } from './LanguageContext';

interface LanguageToggleProps {
  className?: string;
  compact?: boolean;
}

export function LanguageToggle({ className = '', compact = false }: LanguageToggleProps) {
  const { language, setLanguage } = useLanguage();

  return (
    <div
      className={`inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 ${className}`}
      role="group"
      aria-label="Language switcher"
    >
      {!compact && (
        <span className="pl-1.5 pr-1 text-slate-400 dark:text-slate-500 flex items-center">
          <Languages className="w-3.5 h-3.5" />
        </span>
      )}
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
          language === 'en'
            ? 'bg-brand text-white shadow-2xs'
            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('km')}
        className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
          language === 'km'
            ? 'bg-brand text-white shadow-2xs'
            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        ខ្មែរ
      </button>
    </div>
  );
}
