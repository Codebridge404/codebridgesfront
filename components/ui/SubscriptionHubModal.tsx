/**
 * Author: Antigravity Team
 * Date: 2026-12-27
 * Task: End-to-End Platform Subscription Checkout & Billing Flow
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, X } from 'lucide-react';
import {
  getTenantSubscriptionPlansApi,
  getPlatformBillingSubscriptionApi,
  getPlatformBillingPaymentsApi,
  getTenantBillingProvidersApi,
  ModuleAccessItem,
  PlatformSubscriptionRecord,
  PlatformPaymentRecord,
  TenantBillingUsage,
  TenantPaymentProviderOption,
} from '@/lib/api';
import { SubscriptionPlan } from '@/components/finance/billing/types';
import { AppIcons } from '@/components/ui/icons';
import { modalBackdrop, modalContent } from '@/lib/animations';
import { SubscriptionCapacityTab } from './subscription-hub/SubscriptionCapacityTab';
import { SubscriptionPlansTab } from './subscription-hub/SubscriptionPlansTab';
import { SubscriptionAddonsTab } from './subscription-hub/SubscriptionAddonsTab';
import { SubscriptionInvoicesTab } from './subscription-hub/SubscriptionInvoicesTab';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common/LanguageContext';
import { canonicalModuleId } from '@/lib/modules';

interface SubscriptionHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  activeOrgName?: string;
  initialModuleId?: string | null;
  initialTab?: 'quotas' | 'plans' | 'addons' | 'invoices';
}

export function SubscriptionHubModal({
  isOpen,
  onClose,
  user,
  activeOrgName,
  initialModuleId = null,
  initialTab = 'quotas',
}: SubscriptionHubModalProps) {
  const { translateText } = useTranslation();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [initialModulePlan, setInitialModulePlan] = useState<SubscriptionPlan | null>(null);
  const [initialModuleKey, setInitialModuleKey] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<PlatformSubscriptionRecord | null>(null);
  const [subscriptions, setSubscriptions] = useState<PlatformSubscriptionRecord[]>([]);
  const [moduleAccess, setModuleAccess] = useState<ModuleAccessItem[]>([]);
  const [usage, setUsage] = useState<TenantBillingUsage | null>(null);
  const [payments, setPayments] = useState<PlatformPaymentRecord[]>([]);
  const [providers, setProviders] = useState<TenantPaymentProviderOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'annual'>('monthly');
  const [activeTab, setActiveTab] = useState<'quotas' | 'plans' | 'addons' | 'invoices'>('quotas');

  const loadBillingData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const [plansRes, modulePlansRes, subRes, paymentsRes, providersRes] = await Promise.allSettled([
        getTenantSubscriptionPlansApi('family'),
        initialModuleId ? getTenantSubscriptionPlansApi('module') : Promise.resolve({ success: true, data: [] }),
        getPlatformBillingSubscriptionApi(),
        getPlatformBillingPaymentsApi(),
        getTenantBillingProvidersApi(),
      ]);

      if (plansRes.status === 'fulfilled') {
        const raw = plansRes.value;
        const list: SubscriptionPlan[] = Array.isArray(raw) ? raw : raw?.data || [];
        setPlans(list.filter((p) => p.plan_type === 'family'));
      }

      if (initialModuleId && modulePlansRes.status === 'fulfilled') {
        const rawMod = modulePlansRes.value;
        const modList: SubscriptionPlan[] = Array.isArray(rawMod) ? rawMod : rawMod?.data || [];
        let matchedKey: string | null = null;
        const matched =
          modList.find((p) => {
            if (p.plan_type !== 'module' || !Array.isArray(p.module_keys)) return false;
            const foundKey = p.module_keys.find(
              (k) => canonicalModuleId(k) === canonicalModuleId(initialModuleId)
            );
            if (foundKey) {
              matchedKey = foundKey;
              return true;
            }
            return false;
          }) ?? null;
        setInitialModulePlan(matched);
        setInitialModuleKey(matchedKey);
      } else {
        setInitialModulePlan(null);
        setInitialModuleKey(null);
      }

      if (subRes.status === 'fulfilled' && subRes.value?.data) {
        const d = subRes.value.data;
        setSubscription(d.subscription ?? null);
        setSubscriptions(Array.isArray(d.subscriptions) ? d.subscriptions : []);
        setModuleAccess(Array.isArray(d.module_access) ? d.module_access : []);
        setUsage(d.usage ?? null);
        if (d.subscription?.billing_cycle === 'annual') {
          setBillingPeriod('annual');
        }
        if (Array.isArray(d.payments) && paymentsRes.status !== 'fulfilled') {
          setPayments(d.payments);
        }
      }

      if (paymentsRes.status === 'fulfilled' && Array.isArray(paymentsRes.value?.data)) {
        setPayments(paymentsRes.value.data);
      }

      if (providersRes.status === 'fulfilled' && Array.isArray(providersRes.value?.data)) {
        setProviders(providersRes.value.data);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [initialModuleId]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialModuleId) {
      setActiveTab('plans');
    } else {
      setActiveTab(initialTab);
    }
    loadBillingData(false);
  }, [isOpen, initialModuleId, initialTab, loadBillingData]);

  // Escape key close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentTier = user?.tenant?.client_tier || user?.client_tier || '';
  const currentPlanName = subscription?.plan_name || user?.subscription_tier || user?.plan || '';
  const currentPlan =
    plans.find(
      (p) =>
        (subscription?.plan_id && Number(p.id) === Number(subscription.plan_id)) ||
        (currentPlanName &&
          (p.slug?.toLowerCase() === currentPlanName.toLowerCase() ||
            p.name.toLowerCase() === currentPlanName.toLowerCase())) ||
        (currentTier && p.tier_code === currentTier)
    ) || undefined;

  const pendingPayment = payments.find((p) => p.status === 'pending') || null;

  return (
    <Portal>
      <AnimatePresence>
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            variants={modalBackdrop}
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="absolute inset-0"
          />

          <motion.div
            variants={modalContent}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-2xl"
          >
            {/* Modal Header */}
            <div className="relative overflow-hidden px-6 py-5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0 bg-white dark:bg-[#111827]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.12)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(59,130,246,0.14)_0%,transparent_70%)]"
              />
              <div className="relative flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand to-indigo-600 text-white flex items-center justify-center shadow-md shadow-brand/20 shrink-0">
                  <AppIcons.Billing className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-black text-slate-900 dark:text-slate-50 tracking-tight">
                      {translateText('Subscription & Quotas')}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-brand-subtle dark:bg-brand/15 text-brand dark:text-blue-400 border border-brand/20 dark:border-brand/30 text-[10px] font-bold truncate max-w-[200px]">
                      {activeOrgName || translateText('Active Workspace')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
                    {translateText('Live workspace quotas, plan upgrades, checkout, and payment receipts')}
                  </p>
                </div>
              </div>

              <div className="relative flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => loadBillingData(true)}
                  disabled={refreshing || loading}
                  title={translateText('Refresh billing status')}
                  className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-brand' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={translateText('Close')}
                  className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Tab Navigation */}
            <div className="px-6 border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-5 text-xs font-bold text-slate-500 dark:text-slate-400 shrink-0 bg-slate-50/50 dark:bg-slate-900/40">
              <button
                type="button"
                onClick={() => setActiveTab('quotas')}
                className={`py-3.5 border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'quotas'
                    ? 'border-brand text-brand dark:text-blue-400'
                    : 'border-transparent hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {translateText('Capacity & Quotas')}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('plans')}
                className={`py-3.5 border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'plans'
                    ? 'border-brand text-brand dark:text-blue-400'
                    : 'border-transparent hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {translateText('Upgrade Plan')}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('addons')}
                className={`py-3.5 border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'addons'
                    ? 'border-brand text-brand dark:text-blue-400'
                    : 'border-transparent hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {translateText('Purchase Add-ons')}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('invoices')}
                className={`py-3.5 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'invoices'
                    ? 'border-brand text-brand dark:text-blue-400'
                    : 'border-transparent hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <span>{translateText('Invoices & Receipts')}</span>
                {payments.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-black">
                    {payments.length}
                  </span>
                )}
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 custom-scrollbar">
              {loading ? (
                <div className="py-16 flex flex-col items-center justify-center gap-3">
                  <AppIcons.Loading className="w-8 h-8 text-brand animate-spin" />
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    {translateText('Syncing subscription quotas with cloud database...')}
                  </p>
                </div>
              ) : activeTab === 'quotas' ? (
                <SubscriptionCapacityTab
                  currentPlan={currentPlan}
                  subscription={subscription}
                  subscriptions={subscriptions}
                  usage={usage}
                  pendingPayment={pendingPayment}
                  onNavigateToPlans={() => setActiveTab('plans')}
                  onNavigateToAddons={() => setActiveTab('addons')}
                  onNavigateToInvoices={() => setActiveTab('invoices')}
                  onSubscriptionUpdated={async () => {
                    await loadBillingData(true);
                  }}
                />
              ) : activeTab === 'plans' ? (
                <SubscriptionPlansTab
                  plans={plans}
                  initialSelectedPlan={initialModulePlan}
                  initialModuleKey={initialModuleKey}
                  currentPlan={currentPlan}
                  activeSubscription={subscription}
                  subscriptions={subscriptions}
                  moduleAccess={moduleAccess}
                  providers={providers}
                  billingPeriod={billingPeriod}
                  onToggleBillingPeriod={setBillingPeriod}
                  onCheckoutCompleted={async () => {
                    await loadBillingData(true);
                  }}
                  onViewInvoices={() => setActiveTab('invoices')}
                />
              ) : activeTab === 'addons' ? (
                <SubscriptionAddonsTab
                  activeSubscription={subscription}
                  providers={providers}
                  onCheckoutCompleted={async () => {
                    await loadBillingData(true);
                  }}
                  onViewInvoices={() => setActiveTab('invoices')}
                />
              ) : (
                <SubscriptionInvoicesTab
                  payments={payments}
                  activeOrgName={activeOrgName}
                  onRefresh={() => loadBillingData(true)}
                  refreshing={refreshing}
                />
              )}
            </div>
          </motion.div>
        </div>
      </AnimatePresence>
    </Portal>
  );
}
