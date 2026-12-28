/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 1 — Super Admin Frontend Enhancements (#46-#48)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wand2,
  Building2,
  UserCheck,
  Layers,
  CheckCircle2,
  X,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Eye,
  EyeOff,
  Globe,
  Store,
  CreditCard,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation, useToast } from '@/components/common';
import { StepUpReauthModal } from '@/components/security/StepUpReauthModal';
import {
  getSubscriptionPlansApi,
  getPlatformModulesApi,
  provisionTenantWizardApi,
  PlatformModuleRecord,
  ProvisionWizardPayload,
} from '@/lib/api';

interface SubscriptionPlanOption {
  id: number;
  name: string;
  slug?: string;
  price?: number | string;
  monthly_price?: number | string;
  currency?: string;
  billing_cycle?: string;
  client_tier?: string;
  description?: string | null;
  is_active?: boolean;
}

interface TenantProvisionWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProvisioned: () => Promise<void> | void;
}

const CURRENCIES = ['USD', 'KHR', 'EUR', 'SGD'] as const;

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40';

const LABEL_CLASS = 'block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5';

export function TenantProvisionWizardModal({
  isOpen,
  onClose,
  onProvisioned,
}: TenantProvisionWizardModalProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [tenantName, setTenantName] = useState('');
  const [currency, setCurrency] = useState<string>('USD');
  const [customDomain, setCustomDomain] = useState('');

  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [outletName, setOutletName] = useState('');
  const [outletCode, setOutletCode] = useState('');

  const [plans, setPlans] = useState<SubscriptionPlanOption[]>([]);
  const [modules, setModules] = useState<PlatformModuleRecord[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<number | undefined>(undefined);
  const [selectedModuleKeys, setSelectedModuleKeys] = useState<string[]>([]);

  const [stepError, setStepError] = useState<string | null>(null);
  const [stepUpOpen, setStepUpOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const resetForm = useCallback(() => {
    setStep(1);
    setTenantName('');
    setCurrency('USD');
    setCustomDomain('');
    setOwnerName('');
    setOwnerEmail('');
    setOwnerPassword('');
    setShowPassword(false);
    setOutletName('');
    setOutletCode('');
    setSelectedPlanId(undefined);
    setSelectedModuleKeys([]);
    setStepError(null);
    setStepUpOpen(false);
    setSubmitting(false);
  }, []);

  const handleClose = useCallback(() => {
    if (submitting) return;
    resetForm();
    onClose();
  }, [submitting, resetForm, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    const loadCatalog = async () => {
      setLoadingCatalog(true);
      setCatalogError(null);
      try {
        const [plansRes, modulesRes] = await Promise.all([
          getSubscriptionPlansApi(),
          getPlatformModulesApi(),
        ]);

        if (!active) return;

        const rawPlans = Array.isArray(plansRes?.data)
          ? plansRes.data
          : Array.isArray(plansRes)
            ? plansRes
            : [];
        setPlans(rawPlans);
        if (rawPlans.length > 0 && selectedPlanId === undefined) {
          setSelectedPlanId(rawPlans[0].id);
        }

        const rawModules = Array.isArray(modulesRes) ? modulesRes : [];
        setModules(rawModules);
        const coreKeys = rawModules.filter((m) => m.is_core && m.is_active).map((m) => m.id);
        if (coreKeys.length > 0) {
          setSelectedModuleKeys(coreKeys);
        }
      } catch {
        if (active) {
          setCatalogError(translateText('Failed to load subscription plans and platform modules.'));
        }
      } finally {
        if (active) setLoadingCatalog(false);
      }
    };

    loadCatalog();
    return () => {
      active = false;
    };
     
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || stepUpOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, stepUpOpen, submitting, handleClose]);

  const toggleModuleKey = (key: string) => {
    setSelectedModuleKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const validateAndNext = () => {
    setStepError(null);
    if (step === 1) {
      if (!tenantName.trim()) {
        setStepError(translateText('Organization name is required.'));
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!ownerName.trim()) {
        setStepError(translateText('Workspace owner name is required.'));
        return;
      }
      if (!ownerEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail.trim())) {
        setStepError(translateText('A valid workspace owner email is required.'));
        return;
      }
      if (ownerPassword.length < 8) {
        setStepError(translateText('Owner password must be at least 8 characters.'));
        return;
      }
      if (!outletName.trim()) {
        setStepError(translateText('First branch / outlet name is required.'));
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      setStep(4);
    }
  };

  const handleVerifiedProvision = async (grantToken: string) => {
    setStepUpOpen(false);
    setSubmitting(true);
    setStepError(null);

    const payload: ProvisionWizardPayload = {
      tenant_name: tenantName.trim(),
      currency,
      owner_name: ownerName.trim(),
      owner_email: ownerEmail.trim(),
      owner_password: ownerPassword,
      outlet_name: outletName.trim(),
    };

    if (customDomain.trim()) {
      payload.custom_domain = customDomain.trim();
    }
    if (outletCode.trim()) {
      payload.outlet_code = outletCode.trim();
    }
    if (selectedPlanId !== undefined) {
      payload.plan_id = selectedPlanId;
    }
    if (selectedModuleKeys.length > 0) {
      payload.module_keys = selectedModuleKeys;
    }

    try {
      const res = await provisionTenantWizardApi(payload, grantToken);
      if (res?.success) {
        toast.success(
          res.message ||
            `${translateText('Organization provisioned successfully:')} "${payload.tenant_name}"`
        );
        await onProvisioned();
        resetForm();
        onClose();
      } else {
        const msg = res?.message || translateText('Failed to provision organization.');
        setStepError(msg);
        toast.error(msg);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : translateText('Error provisioning organization.');
      setStepError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedPlan = plans.find((p) => p.id === selectedPlanId);

  const steps = [
    { id: 1 as const, label: translateText('Organization & Domain'), icon: Building2 },
    { id: 2 as const, label: translateText('Owner & Branch'), icon: UserCheck },
    { id: 3 as const, label: translateText('Plan & Modules'), icon: Layers },
    { id: 4 as const, label: translateText('Review & Provision'), icon: CheckCircle2 },
  ];

  return (
    <>
      <Portal>
        <AnimatePresence>
          {isOpen && (
            <div
              onClick={handleClose}
              className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] font-sans"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 10 }}
                transition={{ type: 'spring', damping: 26, stiffness: 320 }}
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="provision-wizard-title"
                className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden"
              >
                {/* Header */}
                <div className="relative overflow-hidden px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-center justify-between gap-3 shrink-0">
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.08),transparent_60%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.14),transparent_65%)]" />
                  <div className="relative flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm shadow-blue-600/25 shrink-0">
                      <Wand2 className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h2
                        id="provision-wizard-title"
                        className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-50 tracking-tight truncate"
                      >
                        {translateText('White-Label Tenant Provisioning Wizard')}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
                        {translateText(
                          'Configure organization, owner account, first branch, plan, and active modules in one guided flow.'
                        )}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={submitting}
                    aria-label={translateText('Close modal')}
                    className="relative p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Stepper */}
                <div className="px-5 py-3 bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {steps.map((s) => {
                      const Icon = s.icon;
                      const isCurrent = step === s.id;
                      const isDone = step > s.id;
                      return (
                        <div
                          key={s.id}
                          className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                            isCurrent
                              ? 'bg-blue-50 dark:bg-blue-500/15 border-blue-200 dark:border-blue-500/40 text-blue-700 dark:text-blue-300'
                              : isDone
                                ? 'bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-200/70 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                                : 'bg-white dark:bg-[#111827] border-slate-200/70 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 text-[10px] font-black ${
                              isCurrent
                                ? 'bg-blue-600 text-white'
                                : isDone
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {isDone ? <CheckCircle2 className="w-3 h-3" /> : <Icon className="w-3 h-3" />}
                          </span>
                          <span className="truncate text-[11px]">{s.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Body */}
                <div className="p-5 overflow-y-auto flex-1 space-y-4">
                  {stepError && (
                    <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200/80 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{stepError}</span>
                    </div>
                  )}

                  {/* Step 1: Organization & Domain */}
                  {step === 1 && (
                    <div className="space-y-4">
                      <div>
                        <label htmlFor="wizard-tenant-name" className={LABEL_CLASS}>
                          {translateText('Organization Name')} *
                        </label>
                        <input
                          id="wizard-tenant-name"
                          type="text"
                          value={tenantName}
                          onChange={(e) => setTenantName(e.target.value)}
                          placeholder={translateText('e.g. Acme Retail Group')}
                          className={INPUT_CLASS}
                          autoFocus
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="wizard-currency" className={LABEL_CLASS}>
                            {translateText('Default Currency')}
                          </label>
                          <select
                            id="wizard-currency"
                            value={currency}
                            onChange={(e) => setCurrency(e.target.value)}
                            className={`${INPUT_CLASS} cursor-pointer`}
                          >
                            {CURRENCIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label htmlFor="wizard-custom-domain" className={LABEL_CLASS}>
                            <span className="inline-flex items-center gap-1.5">
                              <Globe className="w-3.5 h-3.5 text-slate-400" />
                              {translateText('Custom Domain (Optional)')}
                            </span>
                          </label>
                          <input
                            id="wizard-custom-domain"
                            type="text"
                            value={customDomain}
                            onChange={(e) => setCustomDomain(e.target.value)}
                            placeholder="erp.acme.com"
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 2: Workspace Owner & First Branch */}
                  {step === 2 && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="wizard-owner-name" className={LABEL_CLASS}>
                            {translateText('Workspace Owner Name')} *
                          </label>
                          <input
                            id="wizard-owner-name"
                            type="text"
                            value={ownerName}
                            onChange={(e) => setOwnerName(e.target.value)}
                            placeholder={translateText('e.g. Jane Doe')}
                            className={INPUT_CLASS}
                            autoFocus
                          />
                        </div>

                        <div>
                          <label htmlFor="wizard-owner-email" className={LABEL_CLASS}>
                            {translateText('Workspace Owner Email')} *
                          </label>
                          <input
                            id="wizard-owner-email"
                            type="email"
                            value={ownerEmail}
                            onChange={(e) => setOwnerEmail(e.target.value)}
                            placeholder="owner@acme.com"
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="wizard-owner-password" className={LABEL_CLASS}>
                          {translateText('Initial Password (Min 8 Characters)')} *
                        </label>
                        <div className="relative">
                          <input
                            id="wizard-owner-password"
                            type={showPassword ? 'text' : 'password'}
                            value={ownerPassword}
                            onChange={(e) => setOwnerPassword(e.target.value)}
                            placeholder={translateText('Enter a strong initial password')}
                            className={`${INPUT_CLASS} pr-10`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={
                              showPassword
                                ? translateText('Hide password')
                                : translateText('Show password')
                            }
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                          >
                            {showPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="wizard-outlet-name" className={LABEL_CLASS}>
                            <span className="inline-flex items-center gap-1.5">
                              <Store className="w-3.5 h-3.5 text-slate-400" />
                              {translateText('First Branch / Outlet Name')} *
                            </span>
                          </label>
                          <input
                            id="wizard-outlet-name"
                            type="text"
                            value={outletName}
                            onChange={(e) => setOutletName(e.target.value)}
                            placeholder={translateText('e.g. Headquarters Branch')}
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label htmlFor="wizard-outlet-code" className={LABEL_CLASS}>
                            {translateText('Branch Code (Optional)')}
                          </label>
                          <input
                            id="wizard-outlet-code"
                            type="text"
                            value={outletCode}
                            onChange={(e) => setOutletCode(e.target.value)}
                            placeholder="HQ-01"
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 3: Plan & Modules */}
                  {step === 3 && (
                    <div className="space-y-5">
                      {loadingCatalog ? (
                        <div className="py-10 flex items-center justify-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                          <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
                          <span>{translateText('Loading plans and platform modules...')}</span>
                        </div>
                      ) : catalogError ? (
                        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200/80 dark:border-rose-500/30 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{catalogError}</span>
                        </div>
                      ) : (
                        <>
                          {/* Subscription Plans */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                                <CreditCard className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                                {translateText('Subscription Plan')}
                              </span>
                              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                {plans.length} {translateText('available')}
                              </span>
                            </div>

                            {plans.length === 0 ? (
                              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 font-medium">
                                {translateText('No subscription plans found. Default tier will be applied.')}
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {plans.map((plan) => {
                                  const selected = selectedPlanId === plan.id;
                                  const priceVal = plan.price ?? plan.monthly_price;
                                  return (
                                    <button
                                      key={plan.id}
                                      type="button"
                                      onClick={() => setSelectedPlanId(plan.id)}
                                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                                        selected
                                          ? 'bg-blue-50 dark:bg-blue-500/15 border-blue-600 dark:border-blue-500 ring-1 ring-blue-600/25'
                                          : 'bg-slate-50/70 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100/80 dark:hover:bg-slate-800/70'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-extrabold text-slate-900 dark:text-slate-50 truncate">
                                          {plan.name}
                                        </span>
                                        {priceVal !== undefined && priceVal !== null && (
                                          <span className="text-xs font-mono font-black text-blue-700 dark:text-blue-300 shrink-0">
                                            {plan.currency || currency} {priceVal}
                                          </span>
                                        )}
                                      </div>
                                      {plan.description && (
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                                          {plan.description}
                                        </p>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {/* Platform Modules */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                                <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                                {translateText('Enabled Modules')}
                              </span>
                              <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                                {selectedModuleKeys.length} {translateText('selected')}
                              </span>
                            </div>

                            {modules.length === 0 ? (
                              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 font-medium">
                                {translateText('No modules returned from catalog.')}
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
                                {modules.map((mod) => {
                                  const checked = selectedModuleKeys.includes(mod.id);
                                  return (
                                    <label
                                      key={mod.id}
                                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                                        checked
                                          ? 'bg-blue-50/80 dark:bg-blue-500/15 border-blue-200 dark:border-blue-500/40'
                                          : 'bg-slate-50/70 dark:bg-slate-900/60 border-slate-200/70 dark:border-slate-800 hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
                                      }`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => toggleModuleKey(mod.id)}
                                        className="mt-0.5 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500/40"
                                      />
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                            {mod.name}
                                          </span>
                                          {mod.is_core && (
                                            <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                              {translateText('Core')}
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                          {mod.category}
                                        </p>
                                      </div>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* Step 4: Review & Provision */}
                  {step === 4 && (
                    <div className="space-y-3">
                      <div className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 space-y-2">
                        <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {translateText('Organization & Domain')}
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                          <div>
                            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">
                              {translateText('Organization Name')}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-slate-100">
                              {tenantName}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">
                              {translateText('Currency')}
                            </span>
                            <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                              {currency}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">
                              {translateText('Custom Domain')}
                            </span>
                            <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                              {customDomain.trim() || translateText('None')}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 space-y-2">
                        <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {translateText('Workspace Owner & First Branch')}
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                          <div>
                            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">
                              {translateText('Owner')}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-slate-100">
                              {ownerName}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">
                              {translateText('Email')}
                            </span>
                            <span className="font-mono font-bold text-slate-900 dark:text-slate-100 break-all">
                              {ownerEmail}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 dark:text-slate-400 block text-[11px]">
                              {translateText('First Branch')}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-slate-100">
                              {outletName}
                              {outletCode.trim() ? ` (${outletCode.trim()})` : ''}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 space-y-2">
                        <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {translateText('Plan & Modules')}
                        </h3>
                        <div className="text-xs space-y-2">
                          <div>
                            <span className="text-slate-500 dark:text-slate-400 text-[11px] block">
                              {translateText('Selected Plan')}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-slate-100">
                              {selectedPlan ? selectedPlan.name : translateText('Default Plan')}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 dark:text-slate-400 text-[11px] block mb-1">
                              {translateText('Enabled Modules')} ({selectedModuleKeys.length})
                            </span>
                            {selectedModuleKeys.length === 0 ? (
                              <span className="text-slate-500 dark:text-slate-400">
                                {translateText('Default core modules')}
                              </span>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {selectedModuleKeys.map((key) => {
                                  const mod = modules.find((m) => m.id === key);
                                  return (
                                    <span
                                      key={key}
                                      className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300"
                                    >
                                      {mod?.name || key}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="px-3.5 py-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200/70 dark:border-blue-500/25 text-xs text-blue-800 dark:text-blue-300 font-medium flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        <span>
                          {translateText(
                            'Step-up authentication will be requested before provisioning this organization.'
                          )}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50 flex items-center justify-between gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setStepError(null);
                      if (step === 1) {
                        handleClose();
                      } else {
                        setStep((prev) => (prev - 1) as 1 | 2 | 3 | 4);
                      }
                    }}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {step > 1 && <ChevronLeft className="w-3.5 h-3.5" />}
                    <span>{step === 1 ? translateText('Cancel') : translateText('Back')}</span>
                  </button>

                  {step < 4 ? (
                    <button
                      type="button"
                      onClick={validateAndNext}
                      disabled={submitting}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs font-bold shadow-sm shadow-blue-600/25 transition-all cursor-pointer disabled:opacity-60"
                    >
                      <span>{translateText('Continue')}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setStepUpOpen(true)}
                      disabled={submitting}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs font-bold shadow-sm shadow-blue-600/25 transition-all cursor-pointer disabled:opacity-60"
                    >
                      {submitting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Wand2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {submitting
                          ? translateText('Provisioning...')
                          : translateText('Provision Organization')}
                      </span>
                    </button>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </Portal>

      <StepUpReauthModal
        open={stepUpOpen}
        purpose="platform_admin"
        title={translateText('Authorize Organization Provisioning')}
        description={translateText(
          'Confirm your super admin credentials to provision this new white-label organization.'
        )}
        onClose={() => setStepUpOpen(false)}
        onVerified={handleVerifiedProvision}
      />
    </>
  );
}
