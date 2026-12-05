/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Super Admin Assign / Renew Tenant Subscription Modal
 */

'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';
import { AvailableModuleItem, SubscriptionPlan } from './types';

interface AssignTenantPlanModalProps {
  tenant: any | null;
  plans: SubscriptionPlan[];
  availableModules: AvailableModuleItem[];
  onClose: () => void;
  onAssign: (
    tenantId: string | number,
    payload: {
      plan_name: string;
      billing_cycle: 'monthly' | 'quarterly' | 'annual';
      price: number;
      currency?: string;
      client_tier: string;
      max_outlets: number;
      max_registers: number;
      max_users: number;
      expires_at: string;
      module_keys?: string[];
      sync_modules?: boolean;
      notes?: string;
    }
  ) => Promise<void>;
  saving: boolean;
}

export function AssignTenantPlanModal({
  tenant,
  plans,
  availableModules,
  onClose,
  onAssign,
  saving,
}: AssignTenantPlanModalProps) {
  const { translateText } = useTranslation();
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'quarterly' | 'annual'>('monthly');
  const [price, setPrice] = useState('0');
  const [expiresAt, setExpiresAt] = useState('');
  const [notes, setNotes] = useState('');
  const [syncModules, setSyncModules] = useState(true);
  const [selectedModuleKeys, setSelectedModuleKeys] = useState<string[]>([]);

  useEffect(() => {
    if (!tenant) return;
    const matched = plans.find((p) => p.tier_code === tenant.client_tier) ?? plans[0];
    if (matched) {
      setSelectedPlanId(String(matched.id));
      setPrice(String(matched.priceMonthly));
      const initialModules =
        matched.module_keys && matched.module_keys.length > 0
          ? matched.module_keys
          : Array.isArray(tenant.enabled_modules)
            ? tenant.enabled_modules
            : [];
      setSelectedModuleKeys(initialModules);
    }
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    setExpiresAt(d.toISOString().slice(0, 10));
    setNotes('');
    setSyncModules(true);
  }, [tenant, plans]);

  if (!tenant) return null;

  const selectedPlan = plans.find((p) => String(p.id) === selectedPlanId) ?? plans[0];

  const handlePlanChange = (planId: string) => {
    setSelectedPlanId(planId);
    const found = plans.find((p) => String(p.id) === planId);
    if (found) {
      setPrice(String(billingCycle === 'monthly' ? found.priceMonthly : found.priceAnnual));
      if (found.module_keys && found.module_keys.length > 0) {
        setSelectedModuleKeys(found.module_keys);
      }
    }
  };

  const handleCycleChange = (cycle: 'monthly' | 'quarterly' | 'annual') => {
    setBillingCycle(cycle);
    if (selectedPlan) {
      if (cycle === 'annual') setPrice(String(selectedPlan.priceAnnual));
      else if (cycle === 'quarterly') setPrice(String(Math.round(selectedPlan.priceMonthly * 3 * 100) / 100));
      else setPrice(String(selectedPlan.priceMonthly));
    }
    const d = new Date();
    if (cycle === 'annual') d.setFullYear(d.getFullYear() + 1);
    else if (cycle === 'quarterly') d.setMonth(d.getMonth() + 3);
    else d.setMonth(d.getMonth() + 1);
    setExpiresAt(d.toISOString().slice(0, 10));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    await onAssign(tenant.id, {
      plan_name: selectedPlan.name,
      billing_cycle: billingCycle,
      price: parseFloat(price) || 0,
      currency: selectedPlan.currency || 'USD',
      client_tier: selectedPlan.tier_code,
      max_outlets: selectedPlan.maxOutlets,
      max_registers: selectedPlan.maxRegisters,
      max_users: selectedPlan.maxStaff,
      expires_at: expiresAt,
      sync_modules: syncModules,
      module_keys: syncModules ? selectedModuleKeys : undefined,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs font-sans">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-black text-slate-900">{translateText('Assign / Renew Plan')}</h3>
              <p className="text-xs text-slate-500 font-semibold">{tenant.name}</p>
            </div>
            <button type="button" onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          {plans.length === 0 ? (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 font-bold">
                {translateText('No active subscription plans available. Create a plan first.')}
              </div>
              <div className="flex justify-end">
                <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer">
                  {translateText('Close')}
                </button>
              </div>
            </div>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">{translateText('Subscription Plan')}</label>
              <select value={selectedPlanId} onChange={(e) => handlePlanChange(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold">
                {plans.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {translateText(p.name)} (${p.priceMonthly}/{translateText('mo')})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Billing Cycle')}</label>
                <select value={billingCycle} onChange={(e) => handleCycleChange(e.target.value as 'monthly' | 'quarterly' | 'annual')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold">
                  <option value="monthly">{translateText('Monthly')}</option>
                  <option value="quarterly">{translateText('Quarterly')}</option>
                  <option value="annual">{translateText('Annual')}</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Price ($)')}</label>
                <input type="number" step="0.01" min="0" required value={price} onChange={(e) => setPrice(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">{translateText('Expires At')}</label>
              <input type="date" required value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">{translateText('Notes')}</label>
              <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={translateText('Invoice ref / upgrade note')} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>

            {availableModules.length > 0 && (
              <div className="space-y-2 pt-1">
                <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncModules}
                    onChange={(e) => setSyncModules(e.target.checked)}
                  />
                  <span>{translateText('Sync plan modules to organization')}</span>
                </label>
                {syncModules && (
                  <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto p-2 rounded-xl border border-slate-200 bg-slate-50/50">
                    {availableModules.map((mod) => {
                      const checked = selectedModuleKeys.includes(mod.module_key) || mod.is_core;
                      return (
                        <label
                          key={mod.module_key}
                          className="flex items-center gap-2 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-700 cursor-pointer hover:bg-white"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={mod.is_core}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedModuleKeys((prev) => Array.from(new Set([...prev, mod.module_key])));
                              } else {
                                setSelectedModuleKeys((prev) => prev.filter((k) => k !== mod.module_key));
                              }
                            }}
                          />
                          <span className="truncate">{translateText(mod.name)}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer">
                {translateText('Cancel')}
              </button>
              <button type="submit" disabled={saving || !selectedPlan} className="px-5 py-2 rounded-xl bg-brand text-white font-extrabold cursor-pointer disabled:opacity-50">
                {saving ? translateText('Applying...') : translateText('Apply Plan')}
              </button>
            </div>
          </form>
          )}
        </div>
      </div>
    </Portal>
  );
}
