/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { SlidersHorizontal, Plus, Minus, X, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';
import { adjustStockApi } from '@/lib/api';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';

interface ProductStockAdjustModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: any;
  onAdjustSuccess: (productName: string, newQty: number) => void;
}

export function ProductStockAdjustModal({
  isOpen,
  onClose,
  product,
  onAdjustSuccess,
}: ProductStockAdjustModalProps) {
  const { translateText } = useTranslation();
  const [type, setType] = useState<'decrement' | 'increment'>('decrement');
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState<'damaged' | 'spoilage' | 'count_variance' | 'found' | 'other'>('damaged');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !product) return null;

  const currentStock = Math.floor(parseFloat(product.stock_on_hand || '0'));
  const qtyNum = parseInt(quantity, 10) || 0;
  const projectedStock = type === 'increment' ? currentStock + qtyNum : Math.max(0, currentStock - qtyNum);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (qtyNum <= 0) {
      setError(translateText('Please enter a valid quantity greater than 0.'));
      return;
    }

    try {
      setSaving(true);
      setError(null);

      await adjustStockApi({
        outlet_id: product.outlet_id || 1,
        product_id: product.id,
        quantity: qtyNum,
        type,
        reason,
        notes: notes.trim() || undefined,
      });

      onAdjustSuccess(product.name, projectedStock);
      onClose();
    } catch (err: any) {
      setError(err?.message || translateText('Failed to adjust stock. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Portal>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 font-sans"
      >
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-100/80 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center">
                <SlidersHorizontal className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                  {translateText('Adjust Stock Count')}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate max-w-[240px]">
                  {product.name} ({product.sku})
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-300 font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            {/* Current vs Projected Counter */}
            <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 text-center">
              <div>
                <span className="text-[10px] uppercase font-extrabold text-slate-400 dark:text-slate-500 block">
                  {translateText('Current On Hand')}
                </span>
                <span className="font-mono text-base font-black text-slate-800 dark:text-slate-100">
                  {currentStock} {translateText('units')}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-extrabold text-slate-400 dark:text-slate-500 block">
                  {translateText('New Projected')}
                </span>
                <span
                  className={`font-mono text-base font-black ${
                    type === 'increment'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {projectedStock} {translateText('units')}
                </span>
              </div>
            </div>

            {/* Adjustment Direction Toggle */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 dark:text-slate-300 block">
                {translateText('Adjustment Direction')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setType('decrement')}
                  className={`py-2 px-3 rounded-xl font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    type === 'decrement'
                      ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 ring-2 ring-rose-500/20'
                      : 'bg-transparent border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Minus className="w-3.5 h-3.5" />
                  <span>{translateText('Remove Stock')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setType('increment')}
                  className={`py-2 px-3 rounded-xl font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    type === 'increment'
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/20'
                      : 'bg-transparent border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{translateText('Add Stock')}</span>
                </button>
              </div>
            </div>

            {/* Quantity & Reason */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {translateText('Quantity (Units)')}
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {translateText('Reason')}
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/30"
                >
                  <option value="damaged">{translateText('Damaged Goods')}</option>
                  <option value="spoilage">{translateText('Spoilage / Expired')}</option>
                  <option value="count_variance">{translateText('Count Variance')}</option>
                  <option value="found">{translateText('Found / Recount')}</option>
                  <option value="other">{translateText('Other Reason')}</option>
                </select>
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                {translateText('Audit Ledger Notes')}
              </label>
              <input
                type="text"
                placeholder={translateText('e.g. Broken glass bottle in cooler')}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            </div>

            {/* Footer Actions */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold cursor-pointer"
              >
                {translateText('Cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold disabled:opacity-50 shadow-md shadow-brand/20 flex items-center gap-1.5 cursor-pointer"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>{saving ? translateText('Recording...') : translateText('Record Adjustment')}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
}
