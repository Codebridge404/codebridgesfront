/**
 * Author: Antigravity Team
 * Date: 2026-12-19
 * Task: POS Frontend Part A - FE #42 Variable-Weight Scale Barcode & Manual Weight Modal
 */

'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Scale,
  X,
  ScanBarcode,
  Delete,
  Loader2,
  AlertCircle,
  CheckCircle2,
  PlusCircle,
} from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation, useToast } from '@/components/common';
import { appleSpring } from '@/lib/animations';
import {
  PosScaleBarcodeResult,
  parseScaleBarcodeApi,
} from '@/lib/api/posSuite';

export interface PosScaleWeightModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddWeighedItem?: (item: {
    productId?: number;
    name: string;
    sku?: string;
    weightKg: number;
    unitPrice: number;
    totalPrice: number;
  }) => void;
}

type ScaleTab = 'barcode' | 'manual';

export function PosScaleWeightModal({
  isOpen,
  onClose,
  onAddWeighedItem,
}: PosScaleWeightModalProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [tab, setTab] = useState<ScaleTab>('barcode');
  const [barcode, setBarcode] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parsedResult, setParsedResult] = useState<PosScaleBarcodeResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Manual keypad state
  const [weightStr, setWeightStr] = useState('');
  const [unitPriceStr, setUnitPriceStr] = useState('');
  const [manualLabel, setManualLabel] = useState('');

  const numericWeight = Math.max(0, parseFloat(weightStr) || 0);
  const numericUnitPrice = Math.max(0, parseFloat(unitPriceStr) || 0);
  const manualTotal = Number((numericWeight * numericUnitPrice).toFixed(2));

  const handleParseBarcode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleaned = barcode.trim();
    if (!cleaned) {
      setErrorMsg(translateText('Scan or enter a variable-weight scale barcode.'));
      return;
    }

    try {
      setParsing(true);
      const res = await parseScaleBarcodeApi(cleaned);
      if (res?.data) {
        setParsedResult(res.data);
        toast.success(translateText('Scale barcode decoded'));
      } else {
        setParsedResult(null);
        setErrorMsg(translateText('Unable to decode barcode.'));
      }
    } catch (err: unknown) {
      setParsedResult(null);
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to parse scale barcode.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setParsing(false);
    }
  };

  const handleKeypadPress = (key: string) => {
    setErrorMsg(null);
    if (key === '.' && weightStr.includes('.')) return;
    if (weightStr.length >= 8) return;
    setWeightStr((prev) => prev + key);
  };

  const handleAddDecoded = () => {
    if (!parsedResult) return;
    const weight = Number(parsedResult.weight_kg || 0);
    const unitPrice = Number(parsedResult.product?.selling_price || 0);
    const computedTotal =
      parsedResult.embedded_price !== undefined && parsedResult.embedded_price > 0
        ? Number(parsedResult.embedded_price)
        : Number((weight * unitPrice).toFixed(2));

    onAddWeighedItem?.({
      productId: parsedResult.product?.id,
      name:
        parsedResult.product?.name ||
        `${translateText('Scale Item')} (${parsedResult.sku_prefix || parsedResult.barcode})`,
      sku: parsedResult.product?.sku || parsedResult.sku_prefix,
      weightKg: weight > 0 ? weight : 1,
      unitPrice,
      totalPrice: computedTotal,
    });
    toast.success(translateText('Weighed item added to cart'));
    onClose();
  };

  const handleAddManual = () => {
    if (numericWeight <= 0 || numericUnitPrice <= 0) {
      setErrorMsg(translateText('Weight (kg) and unit price must be greater than 0.'));
      return;
    }
    onAddWeighedItem?.({
      name: manualLabel.trim() || `${translateText('Weighed Item')} (${numericWeight.toFixed(3)} kg)`,
      weightKg: numericWeight,
      unitPrice: numericUnitPrice,
      totalPrice: manualTotal,
    });
    toast.success(translateText('Manual weighed item added to cart'));
    onClose();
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
          className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-200/90 space-y-4 max-h-[92vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-cyan-50 text-cyan-600 border border-cyan-200 flex items-center justify-center">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  {translateText('Scale & Weight Entry')}
                </h3>
                <p className="text-[11px] font-medium text-slate-500">
                  {translateText('Parse scale barcode or enter manual kg')}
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

          {/* Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 border border-slate-200/80">
            <button
              type="button"
              onClick={() => {
                setTab('barcode');
                setErrorMsg(null);
              }}
              className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                tab === 'barcode'
                  ? 'bg-white text-cyan-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ScanBarcode className="w-3.5 h-3.5" />
              <span>{translateText('Scale Barcode')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('manual');
                setErrorMsg(null);
              }}
              className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                tab === 'manual'
                  ? 'bg-white text-cyan-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>{translateText('Manual Weight')}</span>
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {tab === 'barcode' ? (
            <div className="space-y-4">
              <form onSubmit={handleParseBarcode} className="space-y-2.5">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  {translateText('Variable-Weight Barcode (EAN-13 / Scale)')}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder={translateText('Scan or type barcode...')}
                    className="flex-1 px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-cyan-500 focus:outline-none text-sm font-mono font-bold text-slate-900"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={parsing}
                    className="px-4 py-2.5 rounded-2xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {parsing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ScanBarcode className="w-4 h-4" />
                    )}
                    <span>{translateText('Parse')}</span>
                  </button>
                </div>
              </form>

              {parsedResult && (
                <div className="p-4 rounded-2xl bg-cyan-50/70 border border-cyan-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-black text-cyan-900">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      {translateText('Decoded Result')}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-cyan-200 text-[10px] font-black text-cyan-800">
                      {parsedResult.is_variable_weight
                        ? translateText('Variable Weight')
                        : translateText('Standard SKU')}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-xl bg-white border border-cyan-100">
                      <div className="text-[9px] font-bold uppercase text-slate-400">
                        {translateText('SKU Prefix')}
                      </div>
                      <div className="text-xs font-mono font-black text-slate-900 mt-0.5">
                        {parsedResult.sku_prefix || '—'}
                      </div>
                    </div>
                    <div className="p-2 rounded-xl bg-white border border-cyan-100">
                      <div className="text-[9px] font-bold uppercase text-slate-400">
                        {translateText('Weight (kg)')}
                      </div>
                      <div className="text-xs font-mono font-black text-cyan-700 mt-0.5">
                        {parsedResult.weight_kg !== undefined
                          ? `${Number(parsedResult.weight_kg).toFixed(3)} kg`
                          : '—'}
                      </div>
                    </div>
                    <div className="p-2 rounded-xl bg-white border border-cyan-100">
                      <div className="text-[9px] font-bold uppercase text-slate-400">
                        {translateText('Price')}
                      </div>
                      <div className="text-xs font-mono font-black text-emerald-700 mt-0.5">
                        {parsedResult.embedded_price !== undefined
                          ? `$${Number(parsedResult.embedded_price).toFixed(2)}`
                          : '—'}
                      </div>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white border border-cyan-100 text-xs">
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      {translateText('Matched Product')}
                    </div>
                    {parsedResult.product ? (
                      <div className="flex items-center justify-between mt-0.5">
                        <span className="font-black text-slate-900 truncate">
                          {parsedResult.product.name}
                        </span>
                        <span className="font-mono font-bold text-slate-600 shrink-0 ml-2">
                          ${Number(parsedResult.product.selling_price).toFixed(2)}/kg
                        </span>
                      </div>
                    ) : (
                      <span className="text-slate-500 font-semibold">
                        {translateText('No matching catalog product found.')}
                      </span>
                    )}
                  </div>

                  {onAddWeighedItem && (
                    <button
                      type="button"
                      onClick={handleAddDecoded}
                      className="w-full py-2.5 rounded-2xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-black shadow-md flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>{translateText('Add Weighed Item to Cart')}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    {translateText('Item Label')}
                  </label>
                  <input
                    type="text"
                    value={manualLabel}
                    onChange={(e) => setManualLabel(e.target.value)}
                    placeholder={translateText('e.g. Fresh Produce')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 focus:bg-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    {translateText('Unit Price ($/kg)')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={unitPriceStr}
                    onChange={(e) => setUnitPriceStr(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Weight & Total Display */}
              <div className="p-3.5 rounded-2xl bg-slate-900 text-white flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    {translateText('Entered Weight')}
                  </div>
                  <div className="text-2xl font-mono font-black text-cyan-300">
                    {weightStr || '0'}{' '}
                    <span className="text-sm font-bold text-slate-400">kg</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    {translateText('Calculated Total')}
                  </div>
                  <div className="text-2xl font-mono font-black text-emerald-400">
                    ${manualTotal.toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Touch Keypad */}
              <div className="grid grid-cols-3 gap-2">
                {['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0'].map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleKeypadPress(key)}
                    className="h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-[0.95] border border-slate-200 text-slate-900 text-base font-black transition-all cursor-pointer"
                  >
                    {key}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setWeightStr((prev) => prev.slice(0, -1))}
                  aria-label={translateText('Backspace')}
                  className="h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-[0.95] border border-slate-200 text-slate-700 flex items-center justify-center transition-all cursor-pointer"
                >
                  <Delete className="w-5 h-5" />
                </button>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setWeightStr('')}
                  className="px-4 py-2.5 rounded-2xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-black cursor-pointer"
                >
                  {translateText('Clear')}
                </button>
                {onAddWeighedItem && (
                  <button
                    type="button"
                    disabled={numericWeight <= 0 || numericUnitPrice <= 0}
                    onClick={handleAddManual}
                    className="flex-1 py-2.5 rounded-2xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-black shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>{translateText('Add to Cart')}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </Portal>
  );
}

export default PosScaleWeightModal;
