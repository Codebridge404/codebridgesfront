/**
 * Author: Antigravity Team
 * Date: 2026-11-19
 * Task: Full-Screen Popup Backdrop Audit
 */

'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { BrandItem, BrandFormData } from './types';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';

interface BrandModalProps {
  isModalOpen: boolean;
  onClose: () => void;
  editingBrand: BrandItem | null;
  formData: BrandFormData;
  setFormData: React.Dispatch<React.SetStateAction<BrandFormData>>;
  onSave: (e: React.FormEvent) => void;
  saving: boolean;
}

export function BrandModal({
  isModalOpen,
  onClose,
  editingBrand,
  formData,
  setFormData,
  onSave,
  saving,
}: BrandModalProps) {
  const { translateText } = useTranslation();
  if (!isModalOpen) return null;

  return (
    <Portal><div className="fixed inset-0 z-[9999] cb-modal-backdrop flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-5 border border-slate-100"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-extrabold text-slate-900 text-lg">
            {editingBrand ? translateText('Edit Brand') : translateText('Add New Brand')}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSave} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {translateText('Brand Name *')}
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder={translateText('e.g. Coca Cola, Nestle, Apple...')}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {translateText('Description')}
            </label>
            <textarea
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder={translateText('Brief description of the manufacturer/brand...')}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs cursor-pointer"
            >
              {translateText('Cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-brand hover:bg-brand-hover active:bg-brand-active text-white font-bold text-xs shadow-md shadow-brand/20 cursor-pointer disabled:opacity-50"
            >
              {saving
                ? translateText('Saving...')
                : editingBrand
                ? translateText('Update Brand')
                : translateText('Create Brand')}
            </button>
          </div>
        </form>
      </motion.div>
    </div></Portal>
  );
}
