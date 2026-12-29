/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Truck, Plus, Trash2, X, AlertCircle, Loader2 } from 'lucide-react';
import { createTransferApi } from '@/lib/api';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';

interface CreateTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  outlets: any[];
  products: any[];
  onTransferCreated: () => void;
}

export function CreateTransferModal({
  isOpen,
  onClose,
  outlets,
  products,
  onTransferCreated,
}: CreateTransferModalProps) {
  const { translateText } = useTranslation();
  const [fromOutletId, setFromOutletId] = useState(outlets[0]?.id ? String(outlets[0].id) : '');
  const [toOutletId, setToOutletId] = useState(outlets[1]?.id ? String(outlets[1].id) : (outlets[0]?.id ? String(outlets[0].id) : ''));
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<{ product_id: string; quantity: string }[]>([
    { product_id: products[0]?.id ? String(products[0].id) : '', quantity: '10' },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      { product_id: products[0]?.id ? String(products[0].id) : '', quantity: '5' },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: 'product_id' | 'quantity', value: string) => {
    setItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromOutletId || !toOutletId) {
      setError(translateText('Please select both source and destination locations.'));
      return;
    }
    if (fromOutletId === toOutletId) {
      setError(translateText('Source and destination cannot be the same warehouse hub.'));
      return;
    }
    if (items.some((it) => !it.product_id || parseInt(it.quantity, 10) <= 0)) {
      setError(translateText('Please specify valid product items and quantities greater than 0.'));
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      const payload = {
        from_outlet_id: Number(fromOutletId),
        to_outlet_id: Number(toOutletId),
        notes: notes.trim() || undefined,
        items: items.map((it) => ({
          product_id: Number(it.product_id),
          quantity: Number(it.quantity),
        })),
      };

      await createTransferApi(payload);
      onTransferCreated();
      onClose();
    } catch (err: any) {
      console.error('Failed to create transfer:', err);
      setError(
        err?.message ||
          translateText('Failed to dispatch transfer shipment. Please verify stock availability.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Portal>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
      >
        <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5 animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-base">
                  {translateText('New Inter-Warehouse Transfer')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  {translateText('Dispatch stock between storage zones and outlets')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs font-medium">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  {translateText('Source Hub (From) *')}
                </label>
                <select
                  value={fromOutletId}
                  onChange={(e) => setFromOutletId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                >
                  {outlets.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  {translateText('Destination Hub (To) *')}
                </label>
                <select
                  value={toOutletId}
                  onChange={(e) => setToOutletId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                >
                  {outlets.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-slate-700 dark:text-slate-300 font-bold">
                  {translateText('Transfer Items & Quantities *')}
                </label>
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="text-[11px] font-bold text-brand hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>{translateText('Add Item')}</span>
                </button>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {items.map((it, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700"
                  >
                    <select
                      value={it.product_id}
                      onChange={(e) => handleItemChange(idx, 'product_id', e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand/30"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (SKU: {p.sku || p.id})
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      min="1"
                      value={it.quantity}
                      onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                      className="w-20 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono text-xs font-bold focus:outline-none focus:ring-2 focus:ring-brand/30 text-center"
                      placeholder={translateText('Qty')}
                    />

                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                {translateText('Dispatch Notes / Route Manifest')}
              </label>
              <input
                type="text"
                placeholder={translateText('e.g. Driver Sokchea, delivery van #02, urgent restock')}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors cursor-pointer"
              >
                {translateText('Cancel')}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-black text-xs shadow-md shadow-brand/20 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Truck className="w-4 h-4" />}
                <span>
                  {submitting ? translateText('Dispatching...') : translateText('Confirm Dispatch')}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
}
