/**
 * Author: Antigravity Team
 * Date: 2026-11-19
 * Task: Full-Screen Popup Backdrop Audit
 */

'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingProduct: any;
  formData: any;
  setFormData: (val: any) => void;
  categories: any[];
  onSave: (e: React.FormEvent) => void;
  saving: boolean;
}

export function ProductModal({
  isOpen,
  onClose,
  editingProduct,
  formData,
  setFormData,
  categories,
  onSave,
  saving,
}: ProductModalProps) {
  const { translateText } = useTranslation();
  if (!isOpen) return null;

  return (
    <Portal><div className="fixed inset-0 z-[9999] cb-modal-backdrop flex items-center justify-center p-4 font-sans">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200"
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <h3 className="font-bold text-sm text-slate-900">
            {editingProduct ? translateText('Edit Product') : translateText('Create New Product')}
          </h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSave} className="p-6 space-y-4 text-xs font-medium">
          <div>
            <label className="block text-slate-600 mb-1 font-semibold">
              {translateText('Product Name *')}
            </label>
            <input
              type="text"
              required
              placeholder={translateText('e.g. Iced Americano')}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 mb-1 font-semibold">
                {translateText('SKU Code *')}
              </label>
              <input
                type="text"
                required
                disabled={Boolean(editingProduct)}
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand disabled:opacity-60 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-semibold">
                {translateText('Category')}
              </label>
              <select
                value={formData.category_id}
                onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand cursor-pointer"
              >
                <option value="">{translateText('Select Category')}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-600 mb-1 font-semibold">
                {translateText('Selling Price ($) *')}
              </label>
              <input
                type="number"
                step="0.01"
                required
                placeholder="2.50"
                value={formData.selling_price}
                onChange={(e) => setFormData({ ...formData, selling_price: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-semibold">
                {translateText('Cost Price ($)')}
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="1.20"
                value={formData.cost_price}
                onChange={(e) => setFormData({ ...formData, cost_price: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-semibold">
                {translateText('Initial Stock')}
              </label>
              <input
                type="number"
                disabled={Boolean(editingProduct)}
                placeholder="100"
                value={formData.initial_stock}
                onChange={(e) => setFormData({ ...formData, initial_stock: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 mb-1 font-semibold">
              {translateText('Description')}
            </label>
            <textarea
              rows={3}
              placeholder={translateText('Optional product description...')}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {translateText('Cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold shadow-md shadow-brand/20 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {saving
                ? translateText('Saving...')
                : editingProduct
                ? translateText('Update Product')
                : translateText('Create Product')}
            </button>
          </div>
        </form>
      </motion.div>
    </div></Portal>
  );
}
