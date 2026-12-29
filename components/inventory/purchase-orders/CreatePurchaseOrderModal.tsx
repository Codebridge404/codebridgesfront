/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, ShoppingCart, Loader2 } from 'lucide-react';
import { createPurchaseOrderApi, getSuppliersApi, getProductsApi } from '@/lib/api';
import { Portal } from '@/components/ui/Portal';
import { useTranslation, useToast } from '@/components/common';

interface CreatePurchaseOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface LineItem {
  product_id: string | number;
  name: string;
  quantity: number;
  unit_cost: number;
}

export function CreatePurchaseOrderModal({ isOpen, onClose, onSuccess }: CreatePurchaseOrderModalProps) {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [supplier, setSupplier] = useState('');
  const [customSupplier, setCustomSupplier] = useState('');
  const [items, setItems] = useState<LineItem[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [itemQty, setItemQty] = useState(10);
  const [itemCost, setItemCost] = useState(0);
  const [saving, setSaving] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    async function loadData() {
      try {
        setLoadingInitial(true);
        const [supRes, prodRes] = await Promise.allSettled([getSuppliersApi(), getProductsApi()]);
        const sList = supRes.status === 'fulfilled' ? (Array.isArray(supRes.value) ? supRes.value : supRes.value?.data || []) : [];
        const pList = prodRes.status === 'fulfilled' ? (Array.isArray(prodRes.value) ? prodRes.value : prodRes.value?.data || []) : [];
        setSuppliers(sList);
        setProducts(pList);
        if (sList.length > 0) setSupplier(sList[0].name);
      } catch (err) {
        console.warn('Could not load modal options:', err);
      } finally {
        setLoadingInitial(false);
      }
    }
    loadData();
  }, [isOpen]);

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
    if (!selectedProductId) return;
    const prod = products.find((p) => String(p.id) === String(selectedProductId));
    if (!prod) return;
    setItems((prev) => [
      ...prev,
      {
        product_id: prod.id,
        name: prod.name,
        quantity: Math.max(1, Number(itemQty) || 1),
        unit_cost: Number(itemCost) || Number(prod.cost_price) || 0,
      },
    ]);
    setSelectedProductId('');
    setItemQty(10);
    setItemCost(0);
  };

  const handleRemoveItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const estTotal = items.reduce((sum, item) => sum + item.quantity * item.unit_cost, 0);
  const finalSupplier = supplier === '__custom__' ? customSupplier : supplier;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!finalSupplier.trim()) {
      toast.warning(translateText('Please enter or select a supplier.'));
      return;
    }
    if (items.length === 0) {
      toast.warning(translateText('Please add at least one line item to this purchase order.'));
      return;
    }

    try {
      setSaving(true);
      await createPurchaseOrderApi({
        supplier: finalSupplier.trim(),
        items_count: items.length,
        est_total: Number(estTotal.toFixed(2)),
        status: 'ordered',
        order_date: new Date().toISOString().split('T')[0],
      });
      toast.success(translateText('Purchase order issued successfully.'));
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to create purchase order'));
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
        className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 select-none font-sans"
      >
        <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-800/50">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-brand text-white flex items-center justify-center shadow-xs">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-black text-sm text-slate-900 dark:text-slate-100">
                  {translateText('Issue Purchase Order (PO)')}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  {translateText('Create procurement order to vendor')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Content */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
            {/* Supplier Picker */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {translateText('Target Supplier *')}
              </label>
              <select
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name} ({s.contact_name || translateText('Vendor')})
                  </option>
                ))}
                <option value="__custom__">{translateText('+ Enter Custom Supplier Name')}</option>
              </select>
            </div>

            {supplier === '__custom__' && (
              <div>
                <input
                  type="text"
                  required
                  placeholder={translateText('Enter custom supplier name...')}
                  value={customSupplier}
                  onChange={(e) => setCustomSupplier(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>
            )}

            {/* Line Items Builder */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                {translateText('Add Product Line Items')}
              </label>
              <div className="grid grid-cols-12 gap-2 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-700">
                <div className="col-span-6">
                  <select
                    value={selectedProductId}
                    onChange={(e) => {
                      setSelectedProductId(e.target.value);
                      const found = products.find((p) => String(p.id) === e.target.value);
                      if (found) setItemCost(Number(found.cost_price || 0));
                    }}
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/20"
                  >
                    <option value="">{translateText('Select SKU...')}</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2">
                  <input
                    type="number"
                    min="1"
                    placeholder={translateText('Qty')}
                    value={itemQty}
                    onChange={(e) => setItemQty(parseInt(e.target.value) || 1)}
                    className="w-full px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-center bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>

                <div className="col-span-2">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder={translateText('Cost')}
                    value={itemCost}
                    onChange={(e) => setItemCost(parseFloat(e.target.value) || 0)}
                    className="w-full px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-center bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>

                <div className="col-span-2">
                  <button
                    type="button"
                    onClick={handleAddItem}
                    disabled={!selectedProductId}
                    className="w-full py-1.5 rounded-xl bg-brand text-white font-extrabold text-xs shadow-xs hover:bg-brand-hover disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{translateText('Add')}</span>
                  </button>
                </div>
              </div>

              {/* Line Items Table */}
              {items.length > 0 && (
                <div className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden mt-2">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-bold uppercase text-[10px] border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="py-2 px-3">{translateText('Item')}</th>
                        <th className="py-2 px-3 text-center">{translateText('Qty')}</th>
                        <th className="py-2 px-3 text-right">{translateText('Cost ($)')}</th>
                        <th className="py-2 px-3 text-right">{translateText('Total ($)')}</th>
                        <th className="py-2 px-3 text-center">{translateText('Action')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-semibold text-slate-800 dark:text-slate-200">
                      {items.map((it, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 text-slate-900 dark:text-slate-100 truncate max-w-[180px]">
                            {it.name}
                          </td>
                          <td className="py-2 px-3 text-center font-mono">{it.quantity}</td>
                          <td className="py-2 px-3 text-right font-mono">${it.unit_cost.toFixed(2)}</td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                            ${(it.quantity * it.unit_cost).toFixed(2)}
                          </td>
                          <td className="py-2 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(idx)}
                              className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Estimated Total Display */}
            <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/60 flex items-center justify-between">
              <span className="text-xs font-bold text-brand dark:text-blue-300">
                {translateText('Estimated Purchase Total:')}
              </span>
              <span className="text-lg font-black text-brand dark:text-blue-300 font-mono">
                ${estTotal.toFixed(2)}
              </span>
            </div>

            {/* Submit Actions */}
            <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {translateText('Cancel')}
              </button>
              <button
                type="submit"
                disabled={saving || items.length === 0}
                className="flex-1 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-black shadow-md shadow-brand/20 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShoppingCart className="w-4 h-4" />}
                <span>
                  {translateText('Issue PO')} (${estTotal.toFixed(2)})
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
}

export default CreatePurchaseOrderModal;
