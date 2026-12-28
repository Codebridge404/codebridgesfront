/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Launchpad UI Redesign
 */

'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { cardHoverMotion, appleSpring, pressSpring } from '@/lib/animations';

export interface ModuleCardProps {
  name: string;
  category: string;
  icon?: LucideIcon;
  logoUrl?: string;
  color?: string;
  bgColor?: string;
  cardBg?: string;
  description?: string;
  actionSlot?: React.ReactNode;
  footerSlot?: React.ReactNode;
  statusDot?: boolean;
  isSelected?: boolean;
  onClick?: () => void;
  className?: string;
  size?: 'compact' | 'standard';
  layoutId?: string;
}

export function ModuleCard({
  name,
  category,
  icon: IconComponent,
  logoUrl,
  color = 'text-brand',
  bgColor = 'bg-brand-subtle',
  cardBg,
  description,
  actionSlot,
  footerSlot,
  statusDot = false,
  isSelected = false,
  onClick,
  className,
  size = 'compact',
  layoutId,
}: ModuleCardProps) {
  const isClickable = Boolean(onClick);

  const handleKeyDown = isClickable
    ? (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }
    : undefined;

  if (size === 'compact') {
    return (
      <motion.div
        layout
        layoutId={layoutId}
        whileHover={isClickable ? { y: -2, transition: appleSpring } : undefined}
        whileTap={isClickable ? { scale: 0.98, transition: pressSpring } : undefined}
        onClick={onClick}
        role={isClickable ? 'button' : undefined}
        tabIndex={isClickable ? 0 : undefined}
        onKeyDown={handleKeyDown}
        className={cn(
          'relative overflow-hidden group rounded-xl select-none',
          'p-3.5 gap-3 min-h-[105px] flex flex-col justify-between',
          cardBg ? cn(cardBg, 'dark:bg-[#111827]') : 'bg-white dark:bg-[#111827]',
          'border shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none hover:shadow-lg dark:hover:shadow-[0_12px_28px_rgba(0,0,0,0.35)] transition-all',
          isSelected
            ? 'border-emerald-300/90 dark:border-emerald-500/35'
            : 'border-slate-200/80 dark:border-slate-800',
          isClickable && 'cursor-pointer active:scale-[0.98]',
          className
        )}
      >
        <div
          className="pointer-events-none absolute -top-12 -right-12 w-32 h-32 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.08)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(59,130,246,0.12)_0%,transparent_70%)] opacity-0 group-hover:opacity-100 transition-opacity"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <div
            className={cn(
              'w-8 h-8 rounded-xl flex items-center justify-center font-bold shadow-2xs shrink-0 overflow-hidden',
              logoUrl
                ? 'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 p-1'
                : cn(bgColor, color, 'dark:bg-brand/15 dark:text-blue-400')
            )}
          >
            {logoUrl ? (
              <img src={logoUrl} alt={name} className="w-full h-full object-contain" />
            ) : IconComponent ? (
              React.createElement(IconComponent, { className: 'w-4 h-4' })
            ) : null}
          </div>
          {actionSlot && <div className="shrink-0">{actionSlot}</div>}
        </div>

        <div className="relative z-10 min-w-0">
          <h4
            className="font-extrabold text-xs text-slate-900 dark:text-slate-50 tracking-tight truncate"
            title={name}
          >
            {name}
          </h4>
          <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider block truncate">
            {category}
          </span>
        </div>
      </motion.div>
    );
  }

  // Standard size: Used in Launchpad grids & ecosystem views
  return (
    <motion.div
      layout
      layoutId={layoutId}
      {...cardHoverMotion}
      whileTap={isClickable ? { scale: 0.98, transition: pressSpring } : undefined}
      onClick={onClick}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onKeyDown={handleKeyDown}
      className={cn(
        'relative overflow-hidden group rounded-2xl select-none',
        'p-5 flex flex-col justify-between h-[195px]',
        cardBg ? cn(cardBg, 'dark:bg-[#111827]') : 'bg-white dark:bg-[#111827]',
        'border shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none hover:shadow-lg dark:hover:shadow-[0_12px_28px_rgba(0,0,0,0.35)] transition-all',
        isSelected
          ? 'border-emerald-300/90 dark:border-emerald-500/35'
          : 'border-slate-200/80 dark:border-slate-800',
        isClickable && 'cursor-pointer',
        className
      )}
    >
      <div
        className="pointer-events-none absolute -top-12 -right-12 w-32 h-32 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.08)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(59,130,246,0.12)_0%,transparent_70%)] opacity-0 group-hover:opacity-100 transition-opacity"
        aria-hidden="true"
      />

      <div className="relative z-10">
        {/* Top: Icon Badge, Title & Status Dot */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={cn(
                'w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 shadow-2xs overflow-hidden',
                logoUrl
                  ? 'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 p-1.5'
                  : cn(bgColor, color, 'dark:bg-brand/15 dark:text-blue-400')
              )}
            >
              {logoUrl ? (
                <img src={logoUrl} alt={name} className="w-full h-full object-contain" />
              ) : IconComponent ? (
                React.createElement(IconComponent, { className: 'w-4 h-4' })
              ) : null}
            </div>
            <div className="min-w-0">
              <h4 className="font-extrabold text-xs text-slate-900 dark:text-slate-50 tracking-tight truncate">
                {name}
              </h4>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium truncate">
                {category}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 ml-2">
            {statusDot && (
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Active" />
            )}
            {actionSlot && <div className="shrink-0">{actionSlot}</div>}
          </div>
        </div>

        {/* Description */}
        {description && (
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium line-clamp-2 leading-relaxed mt-2">
            {description}
          </p>
        )}
      </div>

      {/* Footer: Live State & Dynamic Actions */}
      {footerSlot && (
        <div className="relative z-10 pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
          {footerSlot}
        </div>
      )}
    </motion.div>
  );
}
