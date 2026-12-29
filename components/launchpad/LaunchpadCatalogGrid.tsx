/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Launchpad UI Redesign
 */

'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, CheckCircle2, ArrowRight, Power, Plus, RefreshCw, X, ShieldCheck, Lock } from 'lucide-react';
import { CatalogModule } from './types';
import { ModuleAccessItem } from '@/lib/api';
import { ModuleCard } from '@/components/ui';
import { useTranslation } from '@/components/common';

interface LaunchpadCatalogGridProps {
  catalogModules: CatalogModule[];
  moduleAccess?: ModuleAccessItem[];
  hasPendingPayment?: boolean;
  loading?: boolean;
  searchTerm: string;
  onSearchChange: (val: string) => void;
  isModuleEnabled: (id: string) => boolean;
  isTogglingModule: string | null;
  userRole?: string;
  onToggleModule: (moduleId: string, enable: boolean) => void;
  onOpenSubscriptionModal?: (moduleId?: string) => void;
}

export function LaunchpadCatalogGrid({
  catalogModules,
  moduleAccess = [],
  hasPendingPayment = false,
  loading = false,
  searchTerm,
  onSearchChange,
  isModuleEnabled,
  isTogglingModule,
  userRole,
  onToggleModule,
  onOpenSubscriptionModal,
}: LaunchpadCatalogGridProps) {
  const { language, translateText } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(catalogModules.map((m) => m.category?.trim()).filter((c): c is string => Boolean(c)))
    );
    return unique.sort((a, b) => a.localeCompare(b));
  }, [catalogModules]);

  const activeCategory =
    selectedCategory === 'ALL' || categories.includes(selectedCategory) ? selectedCategory : 'ALL';

  const filteredCatalog = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return catalogModules.filter((m) => {
      const matchesCategory = activeCategory === 'ALL' || m.category?.trim() === activeCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      return (
        m.name.toLowerCase().includes(query) ||
        m.description.toLowerCase().includes(query) ||
        m.category.toLowerCase().includes(query)
      );
    });
  }, [catalogModules, activeCategory, searchTerm]);

  return (
    <div className="space-y-4 pt-2">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-slate-900 dark:text-slate-50 tracking-tight">
            {translateText('Available Platform Modules & Integrated Services')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText('Live ecosystem services synced directly with your organization database')}
          </p>
        </div>

        {/* Search Input */}
        <div className="flex items-center gap-2">
          <div className="relative group w-full sm:w-64">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 focus-within:border-brand dark:focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20 shadow-2xs dark:shadow-none transition-all duration-200">
              <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 group-focus-within:text-brand transition-colors shrink-0" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={translateText('Search modules & services...')}
                className="w-full bg-transparent border-0 border-none outline-none focus:outline-none ring-0 focus:ring-0 shadow-none p-0 text-xs font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="p-0.5 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                  title={translateText('Clear search')}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Dynamic Category Filter Pills (shown when 2+ categories exist) */}
      {!loading && categories.length >= 2 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              activeCategory === 'ALL'
                ? 'bg-brand text-white border-brand shadow-xs'
                : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80'
            }`}
          >
            {translateText('All')}
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                activeCategory === cat
                  ? 'bg-brand text-white border-brand shadow-xs'
                  : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80'
              }`}
            >
              {translateText(cat)}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-400 dark:text-slate-500 bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none">
          <RefreshCw className="w-6 h-6 animate-spin text-brand" />
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
            {translateText('Loading ecosystem modules from cloud database...')}
          </span>
        </div>
      ) : filteredCatalog.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/80 dark:border-slate-800 p-8 text-center shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-2">
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {searchTerm.trim()
              ? language === 'km'
                ? `រកមិនឃើញសេវាកម្មដែលត្រូវនឹង "${searchTerm}" ទេ។`
                : `No services found matching "${searchTerm}".`
              : language === 'km'
              ? 'មិនទាន់មានសេវាកម្មប្រព័ន្ធនៅក្នុងបញ្ជីរបស់អ្នកទេ។'
              : 'No integrated platform services currently available in your catalog.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCatalog.map((mod) => {
            const isCoreModule = Boolean(mod.isCore);
            const accessItem = moduleAccess.find((a) => a.module_id === mod.id);
            const isTenantUser = userRole !== 'super_admin';
            // Fail closed: paid modules stay locked until backend confirms a verified paid/family grant
            const isLockedByBilling =
              isTenantUser && !isCoreModule && accessItem?.unlocked !== true;
            const isEnabled = isCoreModule || (!isLockedByBilling && isModuleEnabled(mod.id));
            const isProcessing = isTogglingModule === mod.id;
            const launchHref =
              mod.id === 'pos-management' && userRole === 'cashier' ? '/cashier/pos-terminal' : mod.href;

            return (
              <ModuleCard
                key={mod.id}
                name={mod.name}
                category={mod.category}
                icon={mod.icon}
                logoUrl={mod.logoUrl}
                description={mod.description}
                cardBg={mod.cardBg}
                size="standard"
                statusDot={isEnabled}
                isSelected={isEnabled}
                footerSlot={
                  <>
                    {isCoreModule ? (
                      <span className="text-[10px] font-black text-brand dark:text-blue-400 bg-brand-subtle dark:bg-brand/15 px-2.5 py-1 rounded-full border border-brand/20 dark:border-brand/30 flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3 text-brand dark:text-blue-400" />
                        <span>{translateText('Built-in Core')}</span>
                      </span>
                    ) : isEnabled ? (
                      <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        <span>{translateText('Active')}</span>
                      </span>
                    ) : isLockedByBilling ? (
                      <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/15 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-500/30 flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        <span>
                          {hasPendingPayment ? translateText('Pending Payment') : translateText('Subscribe')}
                        </span>
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 px-2.5 py-0.5 rounded-full border border-slate-200 dark:border-slate-700/80">
                        {translateText('Not Activated')}
                      </span>
                    )}

                    <div className="flex items-center gap-1.5">
                      {isCoreModule ? (
                        <Link
                          href={launchHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover active:scale-[0.95] text-white font-extrabold text-xs transition-all flex items-center gap-1 cursor-pointer shadow-xs"
                        >
                          <span>{translateText('Launch')}</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      ) : isEnabled ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onToggleModule(mod.id, false)}
                            disabled={isProcessing}
                            title={translateText('Deactivate Module')}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:bg-slate-800/80 dark:border-slate-700/80 dark:text-slate-400 dark:hover:text-rose-400 dark:hover:bg-rose-500/15 border border-slate-200/80 active:scale-[0.93] transition-all cursor-pointer disabled:opacity-50"
                          >
                            {isProcessing ? (
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Power className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <Link
                            href={launchHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover active:scale-[0.95] text-white font-extrabold text-xs transition-all flex items-center gap-1 cursor-pointer shadow-xs"
                          >
                            <span>{translateText('Launch')}</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        </>
                      ) : isLockedByBilling ? (
                        <button
                          type="button"
                          onClick={() => onOpenSubscriptionModal?.(mod.id)}
                          className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-500 text-amber-800 dark:text-amber-300 hover:text-white border border-amber-200 dark:border-amber-500/30 font-extrabold text-xs active:scale-[0.95] transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <Lock className="w-3 h-3" />
                          <span>
                            {hasPendingPayment ? translateText('Complete Payment') : translateText('Subscribe')}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onToggleModule(mod.id, true)}
                          disabled={isProcessing}
                          className="px-3 py-1.5 rounded-xl bg-brand-subtle dark:bg-brand/15 hover:bg-brand dark:hover:bg-brand text-brand dark:text-blue-400 hover:text-white dark:hover:text-white border border-brand/20 dark:border-brand/30 font-extrabold text-xs active:scale-[0.95] transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {isProcessing ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <Plus className="w-3 h-3" />
                          )}
                          <span>{translateText('Enable Service')}</span>
                        </button>
                      )}
                    </div>
                  </>
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
