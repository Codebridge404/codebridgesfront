/**
 * Author: Antigravity Team
 * Date: 2026-12-02
 * Task: Dynamic Plan Create & Edit Modal (DB-driven Client Tiers & Currencies)
 */

'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';
import { ClientTierItem, SubscriptionPlan } from './types';

interface PlanEditorModalProps {
  isOpen: boolean;
  editingPlan: SubscriptionPlan | null;
  tiers: ClientTierItem[];
  currencies: string[];
  onClose: () => void;
  onSave: (payload: Record<string, any>, editingPlan: SubscriptionPlan | null) => Promise<void>;
  saving: boolean;
}

export function PlanEditorModal({
  isOpen,
  editingPlan,
  tiers,
  currencies,
  onClose,
  onSave,
  saving,
}: PlanEditorModalProps) {
  const { translateText } = useTranslation();
  const [name, setName] = useState('');
  const [tierCode, setTierCode] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [priceMonthly, setPriceMonthly] = useState('0');
  const [priceAnnual, setPriceAnnual] = useState('0');
  const [maxOutlets, setMaxOutlets] = useState('1');
  const [maxRegisters, setMaxRegisters] = useState('2');
  const [maxStaff, setMaxStaff] = useState('5');
  const [modulesText, setModulesText] = useState('');
  const [popular, setPopular] = useState(false);
  const [isActive, setIsActive] = useState(true);

  const activeTiers = tiers.filter((t) => t.is_active || t.code === editingPlan?.tier_code);
  const currencyList = currencies.length > 0 ? currencies : ['USD'];

  useEffect(() => {
    if (!isOpen) return;
    if (editingPlan) {
      setName(editingPlan.name);
      setTierCode(editingPlan.tier_code || activeTiers[0]?.code || '');
      setCurrency(editingPlan.currency || currencyList[0] || 'USD');
      setPriceMonthly(String(editingPlan.priceMonthly));
      setPriceAnnual(String(editingPlan.priceAnnual));
      setMaxOutlets(String(editingPlan.maxOutlets));
      setMaxRegisters(String(editingPlan.maxRegisters));
      setMaxStaff(String(editingPlan.maxStaff));
      setModulesText((editingPlan.modulesIncluded || []).join(', '));
      setPopular(Boolean(editingPlan.popular));
      setIsActive(editingPlan.is_active !== false);
    } else {
      const firstTier = activeTiers[0];
      setName('');
      setTierCode(firstTier?.code || '');
      setCurrency(currencyList[0] || 'USD');
      setPriceMonthly('0');
      setPriceAnnual('0');
      setMaxOutlets(String(firstTier?.default_max_outlets ?? 1));
      setMaxRegisters(String(firstTier?.default_max_registers ?? 2));
      setMaxStaff(String(firstTier?.default_max_users ?? 5));
      setModulesText('');
      setPopular(false);
      setIsActive(true);
    }
  }, [isOpen, editingPlan, tiers, currencies]);

  if (!isOpen) return null;

  const handleTierChange = (nextCode: string) => {
    setTierCode(nextCode);
    if (!editingPlan) {
      const found = tiers.find((t) => t.code === nextCode);
      if (found) {
        setMaxOutlets(String(found.default_max_outlets));
        setMaxRegisters(String(found.default_max_registers));
        setMaxStaff(String(found.default_max_users));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const modulesIncluded = modulesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    await onSave(
      {
        name: name.trim(),
        tier_code: tierCode,
        currency,
        priceMonthly: parseFloat(priceMonthly) || 0,
        priceAnnual: parseFloat(priceAnnual) || 0,
        maxOutlets: Math.max(1, parseInt(maxOutlets, 10) || 1),
        maxRegisters: Math.max(1, parseInt(maxRegisters, 10) || 1),
        maxStaff: Math.max(1, parseInt(maxStaff, 10) || 1),
        modulesIncluded,
        popular,
        is_active: isActive,
      },
      editingPlan
    );
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs font-sans">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-black text-slate-900">
              {editingPlan ? translateText('Edit Subscription Plan') : translateText('Create Subscription Plan')}
            </h3>
            <button type="button" onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Plan Name *')}</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Client Tier Mapping')}</label>
                <select
                  value={tierCode}
                  required
                  onChange={(e) => handleTierChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                >
                  {activeTiers.map((t) => (
                    <option key={t.code} value={t.code}>
                      {t.name} ({t.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Currency')}</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                >
                  {currencyList.map((cur) => (
                    <option key={cur} value={cur}>{cur}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Monthly Price')}</label>
                <input type="number" step="0.01" min="0" required value={priceMonthly} onChange={(e) => setPriceMonthly(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Annual Price')}</label>
                <input type="number" step="0.01" min="0" required value={priceAnnual} onChange={(e) => setPriceAnnual(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Max Outlets')}</label>
                <input type="number" min="1" required value={maxOutlets} onChange={(e) => setMaxOutlets(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Max Registers')}</label>
                <input type="number" min="1" required value={maxRegisters} onChange={(e) => setMaxRegisters(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Max Staff')}</label>
                <input type="number" min="1" required value={maxStaff} onChange={(e) => setMaxStaff(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">{translateText('Included Features (comma-separated)')}</label>
              <textarea rows={2} value={modulesText} onChange={(e) => setModulesText(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>

            <div className="flex items-center gap-5 pt-1">
              <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={popular} onChange={(e) => setPopular(e.target.checked)} />
                <span>{translateText('Mark as Most Popular')}</span>
              </label>
              <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                <span>{translateText('Active Plan')}</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer">
                {translateText('Cancel')}
              </button>
              <button type="submit" disabled={saving || activeTiers.length === 0} className="px-5 py-2 rounded-xl bg-brand text-white font-extrabold cursor-pointer disabled:opacity-50">
                {saving ? translateText('Saving...') : editingPlan ? translateText('Save Plan') : translateText('Create Plan')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
}
