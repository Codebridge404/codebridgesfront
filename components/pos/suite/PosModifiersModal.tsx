/**
 * Author: Antigravity Team
 * Date: 2026-12-19
 * Task: POS Frontend Part A - FE #37 Product Modifiers Modal
 */

'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  SlidersHorizontal,
  X,
  Plus,
  Loader2,
  AlertCircle,
  Check,
  Package,
} from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation, useToast } from '@/components/common';
import { appleSpring } from '@/lib/animations';
import type { Product } from '@/components/pos/types';
import {
  PosModifierRow,
  getPosProductModifiersApi,
  createPosProductModifierApi,
} from '@/lib/api/posSuite';

export interface PosModifiersModalProps {
  isOpen: boolean;
  onClose: () => void;
  productId?: number | string | null;
  products?: Product[];
  onApplyModifiers?: (payload: {
    productId: number;
    selectedModifiers: PosModifierRow[];
    totalDelta: number;
  }) => void;
}

export function PosModifiersModal({
  isOpen,
  onClose,
  productId = null,
  products = [],
  onApplyModifiers,
}: PosModifiersModalProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [activeProductId, setActiveProductId] = useState<string>(
    productId ? String(productId) : ''
  );
  const [modifiers, setModifiers] = useState<PosModifierRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Quick-add modifier form
  const [showAddForm, setShowAddForm] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [optionName, setOptionName] = useState('');
  const [priceDelta, setPriceDelta] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (productId) {
        setActiveProductId(String(productId));
      } else if (!activeProductId && products.length > 0) {
        setActiveProductId(String(products[0].id));
      }
      setSelectedIds([]);
      setErrorMsg(null);
    }
  }, [isOpen, productId, products, activeProductId]);

  const loadModifiers = useCallback(
    async (pid: string) => {
      const numericId = Number(pid);
      if (!pid || Number.isNaN(numericId) || numericId <= 0) {
        setModifiers([]);
        return;
      }

      try {
        setLoading(true);
        setErrorMsg(null);
        const res = await getPosProductModifiersApi(numericId);
        setModifiers(Array.isArray(res?.data) ? res.data : []);
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : translateText('Failed to load product modifiers.');
        setErrorMsg(msg);
        setModifiers([]);
      } finally {
        setLoading(false);
      }
    },
    [translateText]
  );

  useEffect(() => {
    if (isOpen && activeProductId) {
      loadModifiers(activeProductId);
    }
  }, [isOpen, activeProductId, loadModifiers]);

  const groupedModifiers = useMemo(() => {
    const groups: Record<string, PosModifierRow[]> = {};
    for (const mod of modifiers) {
      const key = mod.group_name || 'Options';
      if (!groups[key]) groups[key] = [];
      groups[key].push(mod);
    }
    return Object.entries(groups);
  }, [modifiers]);

  const selectedModifiers = useMemo(
    () => modifiers.filter((m) => selectedIds.includes(m.id)),
    [modifiers, selectedIds]
  );

  const totalDelta = useMemo(
    () =>
      selectedModifiers.reduce((sum, m) => sum + (Number(m.price_delta) || 0), 0),
    [selectedModifiers]
  );

  const toggleModifier = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreateModifier = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericId = Number(activeProductId);
    if (!activeProductId || Number.isNaN(numericId) || numericId <= 0) {
      setErrorMsg(translateText('Select a valid numeric product first.'));
      return;
    }
    if (!groupName.trim() || !optionName.trim()) {
      setErrorMsg(translateText('Group name and option name are required.'));
      return;
    }

    const delta = parseFloat(priceDelta || '0');
    if (!Number.isFinite(delta)) {
      setErrorMsg(translateText('Enter a valid numeric price adjustment.'));
      return;
    }

    try {
      setCreating(true);
      setErrorMsg(null);
      await createPosProductModifierApi(numericId, {
        group_name: groupName.trim(),
        option_name: optionName.trim(),
        price_delta: delta,
      });
      toast.success(translateText('Modifier added successfully'));
      setOptionName('');
      setPriceDelta('');
      setShowAddForm(false);
      await loadModifiers(activeProductId);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to create modifier.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setCreating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Portal>
      <div className="fixed inset-0 z-[9999] cb-modal-backdrop flex items-center justify-center p-4 font-sans select-none">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={appleSpring}
          className="bg-white w-full max-w-lg rounded-3xl p-6 shadow-2xl border border-slate-200/90 space-y-4 max-h-[92vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  {translateText('Product Modifiers')}
                </h3>
                <p className="text-[11px] font-medium text-slate-500">
                  {translateText('Size, sugar, ice, and add-on price adjustments')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={translateText('Close')}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Product Selector */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5" />
              <span>{translateText('Product')}</span>
            </label>
            <div className="flex items-center gap-2">
              {products.length > 0 ? (
                <select
                  value={activeProductId}
                  onChange={(e) => {
                    setActiveProductId(e.target.value);
                    setSelectedIds([]);
                  }}
                  className="flex-1 px-3 py-2 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 focus:outline-none text-xs font-bold text-slate-900"
                >
                  <option value="">{translateText('Select a product...')}</option>
                  {products.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.name} (#{p.id})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="number"
                  min="1"
                  value={activeProductId}
                  onChange={(e) => {
                    setActiveProductId(e.target.value);
                    setSelectedIds([]);
                  }}
                  placeholder={translateText('Enter numeric Product ID')}
                  className="flex-1 px-3 py-2 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 focus:outline-none text-xs font-mono font-bold text-slate-900"
                />
              )}
              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="px-3 py-2 rounded-2xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{translateText('Add')}</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Quick-Add Modifier Form */}
          {showAddForm && (
            <form
              onSubmit={handleCreateModifier}
              className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-200 space-y-2.5"
            >
              <div className="text-[11px] font-black text-indigo-900 uppercase tracking-wider">
                {translateText('New Modifier Option')}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder={translateText('Group (e.g. Size)')}
                  className="px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
                />
                <input
                  type="text"
                  required
                  value={optionName}
                  onChange={(e) => setOptionName(e.target.value)}
                  placeholder={translateText('Option (e.g. Large)')}
                  className="px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
                />
                <input
                  type="number"
                  step="0.01"
                  value={priceDelta}
                  onChange={(e) => setPriceDelta(e.target.value)}
                  placeholder={translateText('+$ delta')}
                  className="px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 text-[11px] font-bold cursor-pointer"
                >
                  {translateText('Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  {creating && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>{translateText('Save Option')}</span>
                </button>
              </div>
            </form>
          )}

          {/* Modifiers List Grouped by group_name */}
          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs font-semibold text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
              <span>{translateText('Loading modifiers...')}</span>
            </div>
          ) : groupedModifiers.length === 0 ? (
            <div className="p-6 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-xs font-semibold text-slate-500">
              {translateText('No modifiers configured for this product yet.')}
            </div>
          ) : (
            <div className="space-y-3.5 max-h-64 overflow-y-auto pr-1">
              {groupedModifiers.map(([group, items]) => (
                <div key={group} className="space-y-1.5">
                  <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    {translateText(group)}
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {items.map((mod) => {
                      const isSelected = selectedIds.includes(mod.id);
                      const delta = Number(mod.price_delta) || 0;
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => toggleModifier(mod.id)}
                          className={`p-2.5 rounded-2xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                              : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <span className="text-xs font-bold truncate flex items-center gap-1.5">
                            {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                            <span className="truncate">{mod.option_name}</span>
                          </span>
                          <span
                            className={`text-[11px] font-mono font-black shrink-0 ${
                              isSelected ? 'text-indigo-100' : 'text-indigo-600'
                            }`}
                          >
                            {delta >= 0 ? `+$${delta.toFixed(2)}` : `-$${Math.abs(delta).toFixed(2)}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Footer Summary */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase text-slate-400">
                {translateText('Selected Price Delta')}
              </div>
              <div className="text-base font-mono font-black text-indigo-700">
                {totalDelta >= 0
                  ? `+$${totalDelta.toFixed(2)}`
                  : `-$${Math.abs(totalDelta).toFixed(2)}`}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
              >
                {translateText('Close')}
              </button>
              {onApplyModifiers && (
                <button
                  type="button"
                  disabled={!activeProductId}
                  onClick={() => {
                    onApplyModifiers({
                      productId: Number(activeProductId),
                      selectedModifiers,
                      totalDelta,
                    });
                    toast.success(
                      `${translateText('Modifiers applied')} (+$${totalDelta.toFixed(2)})`
                    );
                    onClose();
                  }}
                  className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-md cursor-pointer disabled:opacity-40"
                >
                  {translateText('Apply Selection')}
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </Portal>
  );
}

export default PosModifiersModal;
