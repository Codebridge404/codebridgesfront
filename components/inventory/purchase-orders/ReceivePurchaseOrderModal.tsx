/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, Warehouse, Loader2, PackageCheck } from 'lucide-react';
import { receivePurchaseOrderApi, getOutletsApi, getProductsApi } from '@/lib/api';
import { Portal } from '@/components/ui/Portal';
import { useTranslation, useToast } from '@/components/common';

interface ReceivePurchaseOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  po: any;
  onSuccess: () => void;
}

export function ReceivePurchaseOrderModal({ isOpen, onClose, po, onSuccess }: ReceivePurchaseOrderModalProps) {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [outlets, setOutlets] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [selectedOutlet, setSelectedOutlet] = useState('');
  const [selectedProduct, setSelectedProduct] = useState('');
  const [quantity, setQuantity] = useState(10);
  const [receiving, setReceiving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    async function loadResources() {
      try {
        const [outRes, prodRes] = await Promise.allSettled([getOutletsApi(), getProductsApi()]);
        const oList = outRes.status === 'fulfilled' ? (Array.isArray(outRes.value) ? outRes.value : outRes.value?.data || []) : [];
        const pList = prodRes.status === 'fulfilled' ? (Array.isArray(prodRes.value) ? prodRes.value : prodRes.value?.data || []) : [];
        setOutlets(oList);
        setProducts(pList);
        if (oList.length > 0) setSelectedOutlet(String(oList[0].id));
        if (pList.length > 0) setSelectedProduct(String(pList[0].id));
      } catch (err) {
        console.warn('Could not load receive modal resources:', err);
      }
    }
    loadResources();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !po) return null;

  const handleConfirmReceive = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setReceiving(true);
      const itemsToReceive = selectedProduct ? [{ product_id: selectedProduct, quantity: Number(quantity) || 1 }] : [];
      await receivePurchaseOrderApi(po.id, {
        outlet_id: selectedOutlet || undefined,
        items: itemsToReceive,
      });
      toast.success(translateText('Stock received and inventory ledger updated.'));
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to receive purchase order'));
    } finally {
      setReceiving(false);
    }
  };

  return (
    <Portal>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 font-sans select-none"
      >
        <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-800/50">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                <PackageCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-black text-sm text-slate-900 dark:text-slate-100">
                  {translateText('Receive Stock from PO')}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  {po.po_number} &bull; {po.supplier}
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

          {/* Form Body */}
          <form onSubmit={handleConfirmReceive} className="p-6 space-y-4">
            {/* PO Overview Card */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400 font-bold">
                  {translateText('Purchase Order Ref:')}
                </span>
                <span className="font-mono font-black text-slate-900 dark:text-slate-100">{po.po_number}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400 font-bold">
                  {translateText('Supplier / Vendor:')}
                </span>
                <span className="font-extrabold text-slate-800 dark:text-slate-200">{po.supplier}</span>
              </div>
              <div className="flex justify-between text-xs border-t border-slate-200/60 dark:border-slate-700 pt-1.5">
                <span className="text-slate-500 dark:text-slate-400 font-bold">
                  {translateText('Estimated Order Total:')}
                </span>
                <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">
                  ${Number(po.est_total || 0).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Receiving Destination Warehouse */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {translateText('Destination Warehouse / Outlet *')}
              </label>
              <select
                value={selectedOutlet}
                onChange={(e) => setSelectedOutlet(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                {outlets.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.code || translateText('Primary')})
                  </option>
                ))}
              </select>
            </div>

            {/* Stock Inbound SKU & Quantity */}
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {translateText('Receive Inbound SKU')}
                </label>
                <select
                  value={selectedProduct}
                  onChange={(e) => setSelectedProduct(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/20"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {translateText('Quantity')}
                </label>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-center bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </div>
            </div>

            <p className="text-[11px] italic bg-amber-50 dark:bg-amber-950/40 p-2.5 rounded-xl border border-amber-200/60 dark:border-amber-800/60 text-amber-800 dark:text-amber-300">
              {translateText(
                'Confirming receipt will automatically increment warehouse on-hand stock and record an immutable inventory movement ledger entry.'
              )}
            </p>

            {/* Buttons */}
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
                disabled={receiving}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md shadow-emerald-600/20 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5 transition-all"
              >
                {receiving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>{translateText('Confirm Stock Receiving')}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
}

export default ReceivePurchaseOrderModal;
