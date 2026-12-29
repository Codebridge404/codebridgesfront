/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Package,
  Barcode,
  Tag,
  DollarSign,
  TrendingUp,
  Layers,
  Calendar,
  Edit3,
  SlidersHorizontal,
  History,
  Trash2,
  Camera,
  Loader2,
  Check,
  Copy,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { uploadProductImageApi } from '@/lib/api';
import { useToast, useTranslation } from '@/components/common';
import { Portal } from '@/components/ui/Portal';

export interface ProductDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  product: any | null;
  onEdit?: (product: any) => void;
  onDelete?: (product: any) => void;
  onAdjustStock?: (product: any) => void;
  onViewMovements?: (product: any) => void;
  onProductUpdated?: () => void;
}

export function ProductDetailDrawer({
  isOpen,
  onClose,
  product,
  onEdit,
  onDelete,
  onAdjustStock,
  onViewMovements,
  onProductUpdated,
}: ProductDetailDrawerProps) {
  const { translateText } = useTranslation();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [copiedSku, setCopiedSku] = useState(false);
  const [currentImageUrl, setCurrentImageUrl] = useState<string | null>(null);

  // Sync image URL when product changes
  React.useEffect(() => {
    if (product) {
      setCurrentImageUrl(product.image_url || null);
    }
  }, [product]);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !product) return null;

  const stock = parseFloat(product.stock_on_hand ?? product.quantity ?? '0');
  const cost = parseFloat(product.cost_price ?? '0');
  const selling = parseFloat(product.selling_price ?? product.price ?? '0');
  const minBuffer = Number(product.min_reorder_point ?? 0);

  const isOutOfStock = stock <= 0;
  const isLowStock = !isOutOfStock && minBuffer > 0 && stock <= minBuffer;

  const marginDollar = selling - cost;
  const marginPercent = selling > 0 ? (marginDollar / selling) * 100 : 0;
  const totalValuation = stock * cost;
  const isActive = product.is_active !== false;

  const handleCopySku = () => {
    if (!product.sku) return;
    navigator.clipboard.writeText(product.sku);
    setCopiedSku(true);
    setTimeout(() => setCopiedSku(false), 2000);
    toast.success(translateText('SKU copied to clipboard'));
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error(translateText('Please select a valid image file (PNG, JPG, WebP).'));
      return;
    }

    try {
      setUploadingImage(true);
      const res = await uploadProductImageApi(product.id, file);
      const newUrl = res?.data?.image_url || res?.image_url;
      if (newUrl) {
        setCurrentImageUrl(newUrl);
        product.image_url = newUrl;
      }
      toast.success(translateText('Product image uploaded successfully to MinIO S3!'));
      onProductUpdated?.();
    } catch (err: any) {
      console.error('Failed to upload image:', err);
      toast.error(err?.message || translateText('Failed to upload product image.'));
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <Portal><AnimatePresence>
      <div className="fixed inset-0 z-[9999] overflow-hidden font-sans select-none">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] transition-opacity"
        />

        <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="w-screen max-w-xl bg-white dark:bg-slate-900 shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800"
          >
            {/* 1. Header */}
            <div className="px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-brand flex items-center justify-center font-bold shrink-0 border border-blue-200/80 dark:border-blue-800/60">
                  <Package className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                    {product.name}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      {product.sku || 'SKU-N/A'}
                    </span>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                        isActive
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {isActive ? translateText('Active SKU') : translateText('Inactive')}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 2. Scrollable Body Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Product Hero Image / Photo Uploader */}
              <div className="relative rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-gradient-to-b from-slate-50 to-slate-100/60 dark:from-slate-800/60 dark:to-slate-900/80 p-4 flex flex-col items-center justify-center min-h-[200px] overflow-hidden group">
                {currentImageUrl ? (
                  <div className="relative w-full h-48 max-w-sm rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-xs bg-white dark:bg-slate-900">
                    <img
                      src={currentImageUrl}
                      alt={product.name}
                      className="w-full h-full object-contain p-2"
                    />
                    <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadingImage}
                        className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-extrabold text-xs shadow-md hover:bg-slate-100 dark:hover:bg-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        {uploadingImage ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-brand" />
                        ) : (
                          <Camera className="w-3.5 h-3.5 text-brand" />
                        )}
                        <span>{translateText('Change Photo')}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6 space-y-3">
                    <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-800 shadow-xs border border-slate-200/80 dark:border-slate-700 flex items-center justify-center mx-auto text-slate-400 dark:text-slate-500">
                      <Package className="w-8 h-8" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {translateText('No Image Uploaded')}
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                        {translateText('Add a product photo for the POS register and catalog')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingImage}
                      className="px-3.5 py-1.5 rounded-xl bg-brand text-white font-bold text-xs hover:bg-brand-hover transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      {uploadingImage ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Camera className="w-3.5 h-3.5" />
                      )}
                      <span>{translateText('Upload Product Image')}</span>
                    </button>
                  </div>
                )}

                {/* Hidden File Input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleImageFileChange}
                />
              </div>

              {/* Pricing & Gross Margin Cards */}
              <div>
                <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2.5 flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-brand" />
                  <span>{translateText('Pricing & Profit Margins')}</span>
                </h4>
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 shadow-2xs">
                    <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                      {translateText('Selling Price')}
                    </span>
                    <span className="text-lg font-black text-slate-900 dark:text-slate-100 font-mono">
                      ${selling.toFixed(2)}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 block mt-0.5 font-medium">
                      {translateText('Retail / POS unit')}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 shadow-2xs">
                    <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                      {translateText('Unit Cost')}
                    </span>
                    <span className="text-lg font-black text-slate-600 dark:text-slate-300 font-mono">
                      ${cost.toFixed(2)}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 block mt-0.5 font-medium">
                      {translateText('Wholesale cost')}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 shadow-2xs">
                    <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                      {translateText('Gross Margin')}
                    </span>
                    <span
                      className={`text-lg font-black font-mono ${
                        marginDollar >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {marginDollar >= 0 ? '+' : ''}${marginDollar.toFixed(2)}
                    </span>
                    <span
                      className={`text-[10px] font-bold block mt-0.5 ${
                        marginDollar >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {marginPercent.toFixed(1)}% {translateText('margin')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Inventory Stock & Reorder Points */}
              <div>
                <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2.5 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-brand" />
                  <span>{translateText('Inventory Balance & Valuation')}</span>
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 shadow-2xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                        {translateText('Stock on Hand')}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black ${
                          isOutOfStock
                            ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60'
                            : isLowStock
                            ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60'
                            : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isOutOfStock
                              ? 'bg-rose-500'
                              : isLowStock
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                        />
                        {isOutOfStock
                          ? translateText('Out of Stock')
                          : isLowStock
                          ? translateText('Low Stock')
                          : translateText('Optimal')}
                      </span>
                    </div>
                    <span className="text-xl font-black text-slate-900 dark:text-slate-100 font-mono">
                      {Number.isInteger(stock) ? stock : stock.toFixed(2)}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 block mt-0.5 font-medium">
                      {translateText('Units available across outlets')}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 shadow-2xs">
                    <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                      {translateText('Inventory Asset Value')}
                    </span>
                    <span className="text-xl font-black text-slate-900 dark:text-slate-100 font-mono">
                      ${totalValuation.toFixed(2)}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 block mt-0.5 font-medium">
                      {translateText('Total stock cost valuation')}
                    </span>
                  </div>
                </div>

                {minBuffer > 0 && (
                  <div className="mt-2.5 p-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-between text-xs text-amber-800 dark:text-amber-300">
                    <span className="flex items-center gap-1.5 font-bold">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>{translateText('Reorder Threshold:')}</span>
                    </span>
                    <span className="font-mono font-black">
                      {minBuffer} {translateText('units buffer')}
                    </span>
                  </div>
                )}
              </div>

              {/* Taxonomy, Barcode & Metadata */}
              <div>
                <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2.5 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-brand" />
                  <span>{translateText('Catalog Taxonomy & Barcode')}</span>
                </h4>
                <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">{translateText('SKU Code')}</span>
                    <div className="flex items-center gap-1.5">
                      <code className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-bold text-slate-800 dark:text-slate-200 text-xs">
                        {product.sku || translateText('N/A')}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopySku}
                        className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                        title={translateText('Copy SKU')}
                      >
                        {copiedSku ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">
                      {translateText('Barcode (EAN / UPC)')}
                    </span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      {product.barcode || translateText('None assigned')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">{translateText('Category')}</span>
                    <span className="px-2.5 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-200 text-[11px]">
                      {product.category_name || product.category || translateText('General')}
                    </span>
                  </div>

                  {product.brand_name && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400 font-medium">{translateText('Brand')}</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-[11px]">
                        {product.brand_name}
                      </span>
                    </div>
                  )}

                  {product.expiry_date && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                        <span>{translateText('Expiry Date')}</span>
                      </span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200 text-[11px]">
                        {String(product.expiry_date).split('T')[0]}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Description */}
              {product.description && (
                <div>
                  <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
                    {translateText('Description & Specifications')}
                  </h4>
                  <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                    {product.description}
                  </div>
                </div>
              )}
            </div>

            {/* 3. Footer Action Controls */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {onAdjustStock && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onAdjustStock(product);
                    }}
                    className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>{translateText('Adjust Stock')}</span>
                  </button>
                )}

                {onViewMovements && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onViewMovements(product);
                    }}
                    className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <History className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>{translateText('History')}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {onDelete && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onDelete(product);
                    }}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-transparent transition-colors cursor-pointer"
                    title={translateText('Delete Product SKU')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}

                {onEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEdit(product);
                    }}
                    className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{translateText('Edit SKU')}</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </AnimatePresence></Portal>
  );
}
