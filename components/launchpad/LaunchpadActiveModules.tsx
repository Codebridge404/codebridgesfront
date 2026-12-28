/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Launchpad UI Redesign
 */

'use client';

import React from 'react';
import Link from 'next/link';
import { Layers, CheckCircle2, ArrowRight, Power, RefreshCw, ShieldCheck } from 'lucide-react';
import { CatalogModule } from './types';
import { ModuleCard } from '@/components/ui';
import { useTranslation } from '@/components/common';
import { isEmployee, canUserManageModules, UserAuthProfile } from '@/lib/rbac';

interface LaunchpadActiveModulesProps {
  activeModules: CatalogModule[];
  userRole?: string;
  user?: UserAuthProfile | null;
  hasOrganization?: boolean;
  isTogglingModule: string | null;
  onToggleModule: (moduleId: string, enable: boolean) => void;
  onOpenSubscriptionModal?: () => void;
}

export function LaunchpadActiveModules({
  activeModules,
  userRole,
  user,
  hasOrganization,
  isTogglingModule,
  onToggleModule,
  onOpenSubscriptionModal,
}: LaunchpadActiveModulesProps) {
  const { language, translateText } = useTranslation();
  const userIsEmployee = isEmployee(user);
  const canManage = canUserManageModules(user);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
          <h3 className="text-sm font-black text-slate-900 dark:text-slate-50 tracking-tight">
            {userIsEmployee
              ? language === 'km'
                ? `ម៉ូឌុលការងារដែលបានផ្តល់ជូនខ្ញុំ (សកម្ម ${activeModules.length})`
                : `My Assigned Workspace Modules (${activeModules.length} Active)`
              : userRole === 'super_admin'
              ? language === 'km'
                ? `សេវាកម្មស្នូលប្រព័ន្ធ (សកម្ម ${activeModules.length})`
                : `Platform Core Services (${activeModules.length} Active)`
              : language === 'km'
              ? `ម៉ូឌុលកំពុងដំណើរការ (បានបើក ${activeModules.length})`
              : `Active Running Modules (${activeModules.length} Enabled)`}
          </h3>
        </div>
      </div>

      {activeModules.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/80 dark:border-slate-800 p-8 text-center shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 mx-auto flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
          {userIsEmployee ? (
            <>
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-100">
                {translateText('No Modules Assigned to Your Account')}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                {language === 'km'
                  ? 'គណនីរបស់អ្នកមិនទាន់ត្រូវបានផ្តល់សិទ្ធិប្រើប្រាស់ម៉ូឌុលណាមួយនៅឡើយទេ។ សូមទាក់ទងអ្នកគ្រប់គ្រងអង្គភាពរបស់អ្នក។'
                  : 'You have not been assigned access to any operational suites in this workspace yet. Please contact your organization administrator.'}
              </p>
            </>
          ) : !hasOrganization && user && userRole !== 'super_admin' ? (
            <>
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-100">
                {translateText('No Organization Workspace Created Yet')}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                {language === 'km'
                  ? 'សូមបង្កើតអង្គភាពការងាររបស់អ្នកនៅខាងលើ ដើម្បីបើកដំណើរការម៉ូឌុល គ្រប់គ្រងការជាវ និងអញ្ជើញបុគ្គលិក។'
                  : 'Create your organization workspace above to activate software suites, manage subscriptions, and assign team members.'}
              </p>
            </>
          ) : (
            <>
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-100">
                {translateText('No Running Modules Active for this Workspace')}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                {language === 'km'
                  ? 'សូមបើកដំណើរការសេវាកម្មពីបញ្ជីខាងក្រោម ដើម្បីប្រើប្រាស់នៅតាមសាខារបស់អ្នក។'
                  : 'Enable services from the platform catalog below to launch and run them across your organization workspace.'}
              </p>
            </>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeModules.map((mod) => {
            const isCoreModule =
              mod.id === 'bill-subscription' ||
              (Boolean(mod.isCore) && mod.id !== 'pos-management' && mod.id !== 'inventory-suite');
            const isProcessing = isTogglingModule === mod.id;
            const isSubscription = mod.id === 'bill-subscription';
            const isTenantUser = userRole !== 'super_admin';
            const launchHref =
              mod.id === 'pos-management' && (userRole === 'cashier' || userIsEmployee)
                ? '/cashier/pos-terminal'
                : mod.href;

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
                statusDot={true}
                isSelected={true}
                footerSlot={
                  <>
                    {isCoreModule ? (
                      <span className="text-[10px] font-black text-brand dark:text-blue-400 bg-brand-subtle dark:bg-brand/15 px-2.5 py-1 rounded-full border border-brand/20 dark:border-brand/30 flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3 text-brand dark:text-blue-400" />
                        <span>{translateText('Built-in Core')}</span>
                      </span>
                    ) : (
                      <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        <span>{translateText('Active Running')}</span>
                      </span>
                    )}

                    <div className="flex items-center gap-1.5">
                      {!isCoreModule && canManage && (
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
                      )}

                      {isSubscription && isTenantUser && !userIsEmployee ? (
                        <button
                          type="button"
                          onClick={onOpenSubscriptionModal}
                          className="px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover active:scale-[0.95] text-white font-extrabold text-xs transition-all flex items-center gap-1 cursor-pointer shadow-xs"
                        >
                          <span>{translateText('Manage Plan')}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      ) : (
                        <Link
                          href={launchHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover active:scale-[0.95] text-white font-extrabold text-xs transition-all flex items-center gap-1 cursor-pointer shadow-xs"
                        >
                          <span>{translateText('Launch')}</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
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
