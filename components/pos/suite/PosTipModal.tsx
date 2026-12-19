/**
 * Author: Antigravity Team
 * Date: 2026-12-19
 * Task: POS Frontend Part A - FE #26 Tips & Service Charge Modal
 */

'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  HandCoins,
  X,
  Percent,
  DollarSign,
  Eraser,
  User,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation, useToast } from '@/components/common';
import { appleSpring } from '@/lib/animations';
import { recordPosTipApi } from '@/lib/api/posSuite';

export interface PosTipModalProps {
  isOpen: boolean;
  onClose: () => void;
  billAmount: number;
  outletId?: number | null;
  shiftId?: number | null;
  saleId?: number | null;
  defaultWaitstaffName?: string;
  onSuccess?: (result: {
    tipAmount: number;
    serviceChargeRate: number;
    serviceChargeAmount: number;
  }) => void;
}

const TIP_PRESETS = [5, 10, 15] as const;

export function PosTipModal({
  isOpen,
  onClose,
  billAmount,
  outletId = null,
  shiftId = null,
  saleId = null,
  defaultWaitstaffName = '',
  onSuccess,
}: PosTipModalProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [selectedPreset, setSelectedPreset] = useState<number | 'custom'>(10);
  const [customTip, setCustomTip] = useState('');
  const [serviceChargeEnabled, setServiceChargeEnabled] = useState(false);
  const [serviceChargeRate, setServiceChargeRate] = useState('10');
  const [waitstaffName, setWaitstaffName] = useState(defaultWaitstaffName);
  const [hasSignature, setHasSignature] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  const safeBill = Number.isFinite(billAmount) && billAmount > 0 ? billAmount : 0;

  const computedTipAmount =
    selectedPreset === 'custom'
      ? Math.max(0, parseFloat(customTip) || 0)
      : Number(((safeBill * selectedPreset) / 100).toFixed(2));

  const numericServiceRate = serviceChargeEnabled
    ? Math.max(0, Math.min(100, parseFloat(serviceChargeRate) || 0))
    : 0;

  const computedServiceCharge = Number(
    ((safeBill * numericServiceRate) / 100).toFixed(2)
  );

  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#0f172a';
  }, []);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setWaitstaffName(defaultWaitstaffName);
      setHasSignature(false);
      const timer = setTimeout(initCanvas, 60);
      return () => clearTimeout(timer);
    }
  }, [isOpen, defaultWaitstaffName, initCanvas]);

  const getPointerPos = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if ('touches' in e && e.touches.length > 0) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    }
    const me = e as React.MouseEvent<HTMLCanvasElement>;
    return {
      x: me.clientX - rect.left,
      y: me.clientY - rect.top,
    };
  };

  const handleStartDraw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const pos = getPointerPos(e);
    isDrawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const handleDraw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawingRef.current) return;
    if ('touches' in e) {
      e.preventDefault();
    }
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const pos = getPointerPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    setHasSignature(true);
  };

  const handleEndDraw = () => {
    isDrawingRef.current = false;
  };

  const handleClearSignature = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (computedTipAmount <= 0 && computedServiceCharge <= 0) {
      setErrorMsg(
        translateText('Enter a positive tip amount or enable a service charge.')
      );
      return;
    }

    const signatureData =
      hasSignature && canvasRef.current
        ? canvasRef.current.toDataURL('image/png')
        : null;

    try {
      setSubmitting(true);
      await recordPosTipApi({
        outlet_id: outletId,
        shift_id: shiftId,
        sale_id: saleId,
        waitstaff_name: waitstaffName.trim() || null,
        tip_amount: computedTipAmount,
        service_charge_rate: numericServiceRate,
        service_charge_amount: computedServiceCharge,
        signature_data: signatureData,
      });

      toast.success(
        `${translateText('Tip recorded')}: $${computedTipAmount.toFixed(2)}${
          computedServiceCharge > 0
            ? ` + ${translateText('Service Charge')}: $${computedServiceCharge.toFixed(2)}`
            : ''
        }`
      );
      onSuccess?.({
        tipAmount: computedTipAmount,
        serviceChargeRate: numericServiceRate,
        serviceChargeAmount: computedServiceCharge,
      });
      onClose();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to record tip.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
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
          className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-200/90 space-y-4 max-h-[92vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center">
                <HandCoins className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  {translateText('Tips & Service Charge')}
                </h3>
                <p className="text-[11px] font-medium text-slate-500">
                  {translateText('Base Order Amount')}:{' '}
                  <span className="font-mono font-bold text-slate-800">
                    ${safeBill.toFixed(2)}
                  </span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={translateText('Close')}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Tip Presets */}
            <div className="space-y-2">
              <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                {translateText('Select Tip Amount')}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {TIP_PRESETS.map((pct) => {
                  const active = selectedPreset === pct;
                  const amt = (safeBill * pct) / 100;
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => {
                        setSelectedPreset(pct);
                        setErrorMsg(null);
                      }}
                      className={`py-2.5 px-2 rounded-2xl border text-center transition-all cursor-pointer ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div className="text-sm font-black">{pct}%</div>
                      <div
                        className={`text-[10px] font-mono ${
                          active ? 'text-emerald-100' : 'text-slate-500'
                        }`}
                      >
                        ${amt.toFixed(2)}
                      </div>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPreset('custom');
                    setErrorMsg(null);
                  }}
                  className={`py-2.5 px-2 rounded-2xl border text-center transition-all cursor-pointer ${
                    selectedPreset === 'custom'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-xs font-black">
                    {translateText('Custom')}
                  </div>
                  <div
                    className={`text-[10px] font-mono ${
                      selectedPreset === 'custom'
                        ? 'text-emerald-100'
                        : 'text-slate-500'
                    }`}
                  >
                    $
                  </div>
                </button>
              </div>

              {selectedPreset === 'custom' && (
                <div className="relative pt-1">
                  <DollarSign className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 mt-0.5" />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={customTip}
                    onChange={(e) => setCustomTip(e.target.value)}
                    placeholder={translateText('Enter custom tip amount')}
                    className="w-full pl-9 pr-3 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 focus:outline-none text-sm font-mono font-bold text-slate-900"
                    autoFocus
                  />
                </div>
              )}
            </div>

            {/* Service Charge Toggle & Input */}
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Percent className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-bold text-slate-800">
                    {translateText('Service Charge (%)')}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={serviceChargeEnabled}
                  onClick={() => setServiceChargeEnabled((prev) => !prev)}
                  className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                    serviceChargeEnabled ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      serviceChargeEnabled ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {serviceChargeEnabled && (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    value={serviceChargeRate}
                    onChange={(e) => setServiceChargeRate(e.target.value)}
                    className="w-24 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-sm font-mono font-bold text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                  <span className="text-xs font-semibold text-slate-500">%</span>
                  <span className="ml-auto text-xs font-mono font-black text-emerald-700">
                    +${computedServiceCharge.toFixed(2)}
                  </span>
                </div>
              )}
            </div>

            {/* Waitstaff Name */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                {translateText('Waitstaff / Server Name')}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={waitstaffName}
                  onChange={(e) => setWaitstaffName(e.target.value)}
                  placeholder={translateText('Optional server name')}
                  className="w-full pl-9 pr-3 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 focus:outline-none text-xs font-semibold text-slate-900"
                />
              </div>
            </div>

            {/* Signature Canvas */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  {translateText('Customer Signature')}
                </label>
                <button
                  type="button"
                  onClick={handleClearSignature}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>{translateText('Clear')}</span>
                </button>
              </div>
              <div className="relative rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 overflow-hidden touch-none">
                <canvas
                  ref={canvasRef}
                  onMouseDown={handleStartDraw}
                  onMouseMove={handleDraw}
                  onMouseUp={handleEndDraw}
                  onMouseLeave={handleEndDraw}
                  onTouchStart={handleStartDraw}
                  onTouchMove={handleDraw}
                  onTouchEnd={handleEndDraw}
                  className="w-full h-28 cursor-crosshair block"
                />
                {!hasSignature && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] font-semibold text-slate-400">
                    {translateText('Sign here with mouse or touch')}
                  </div>
                )}
              </div>
            </div>

            {/* Totals Preview */}
            <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between text-xs">
              <span className="font-bold text-emerald-900">
                {translateText('Total Gratuity & Charge')}
              </span>
              <span className="text-base font-mono font-black text-emerald-700">
                ${(computedTipAmount + computedServiceCharge).toFixed(2)}
              </span>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
              >
                {translateText('Cancel')}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-[1.5] py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-all"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>{translateText('Record Tip')}</span>
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </Portal>
  );
}

export default PosTipModal;
