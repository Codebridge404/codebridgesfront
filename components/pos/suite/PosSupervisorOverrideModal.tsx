/**
 * Author: Antigravity Team
 * Date: 2026-12-19
 * Task: POS Frontend Part A - FE #32 Supervisor Override & Void Modal
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  ShieldAlert,
  X,
  Delete,
  Lock,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation, useToast } from '@/components/common';
import { appleSpring } from '@/lib/animations';
import { posAudio } from '@/hooks/usePosAudio';
import {
  createSupervisorOverrideApi,
  voidPosSaleApi,
} from '@/lib/api/posSuite';

export type SupervisorOverrideAction =
  | 'void_line'
  | 'void_sale'
  | 'manual_drawer'
  | 'price_override';

export interface PosSupervisorOverrideModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultAction?: SupervisorOverrideAction;
  defaultSaleId?: number | null;
  outletId?: number | null;
  onAuthorized?: (result: {
    action: SupervisorOverrideAction;
    saleId?: number | null;
    reason: string;
  }) => void;
}

const ACTION_OPTIONS: Array<{
  value: SupervisorOverrideAction;
  label: string;
}> = [
  { value: 'void_line', label: 'Void Line Item' },
  { value: 'void_sale', label: 'Void Entire Sale' },
  { value: 'manual_drawer', label: 'Manual Drawer Open' },
  { value: 'price_override', label: 'Price Override' },
];

export function PosSupervisorOverrideModal({
  isOpen,
  onClose,
  defaultAction = 'void_line',
  defaultSaleId = null,
  outletId = null,
  onAuthorized,
}: PosSupervisorOverrideModalProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [pin, setPin] = useState('');
  const [action, setAction] = useState<SupervisorOverrideAction>(defaultAction);
  const [reason, setReason] = useState('');
  const [saleIdInput, setSaleIdInput] = useState(
    defaultSaleId ? String(defaultSaleId) : ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setAction(defaultAction);
      setReason('');
      setSaleIdInput(defaultSaleId ? String(defaultSaleId) : '');
      setErrorMsg(null);
    }
  }, [isOpen, defaultAction, defaultSaleId]);

  const handleDigit = useCallback((digit: string) => {
    setErrorMsg(null);
    setPin((prev) => (prev.length < 8 ? prev + digit : prev));
  }, []);

  const handleClear = useCallback(() => {
    setPin('');
    setErrorMsg(null);
  }, []);

  const handleBackspace = useCallback(() => {
    setPin((prev) => prev.slice(0, -1));
    setErrorMsg(null);
  }, []);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setErrorMsg(null);

    if (pin.length < 4 || pin.length > 8) {
      setErrorMsg(translateText('Manager PIN must be 4–8 digits.'));
      return;
    }

    if (!reason.trim()) {
      setErrorMsg(translateText('A reason is required for supervisor overrides.'));
      return;
    }

    const parsedSaleId = saleIdInput.trim() ? Number(saleIdInput.trim()) : null;
    if (saleIdInput.trim() && (!parsedSaleId || Number.isNaN(parsedSaleId))) {
      setErrorMsg(translateText('Sale ID must be a valid numeric ID.'));
      return;
    }

    try {
      setSubmitting(true);
      if (action === 'void_sale' && parsedSaleId) {
        await voidPosSaleApi(parsedSaleId, {
          pin,
          reason: reason.trim(),
        });
      } else {
        await createSupervisorOverrideApi({
          pin,
          action,
          reason: reason.trim(),
          sale_id: parsedSaleId,
          outlet_id: outletId,
        });
      }

      posAudio.playSuccessBeep();
      toast.success(
        action === 'void_sale' && parsedSaleId
          ? `${translateText('Sale voided')}: #${parsedSaleId}`
          : translateText('Supervisor override authorized')
      );
      onAuthorized?.({
        action,
        saleId: parsedSaleId,
        reason: reason.trim(),
      });
      onClose();
    } catch (err: unknown) {
      posAudio.playErrorBeep();
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Invalid supervisor PIN or authorization failed.');
      setErrorMsg(msg);
      setPin('');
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
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 12 }}
          transition={appleSpring}
          className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-200/90 space-y-4 max-h-[92vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  {translateText('Supervisor Override')}
                </h3>
                <p className="text-[11px] font-medium text-slate-500">
                  {translateText('Manager PIN required (4–8 digits)')}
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

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Action Selector */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                {translateText('Override Action')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {ACTION_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setAction(opt.value)}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold text-left transition-all cursor-pointer ${
                      action === opt.value
                        ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {translateText(opt.label)}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Sale ID */}
            <div className="space-y-1">
              <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                {action === 'void_sale'
                  ? translateText('Sale ID (For Full Void)')
                  : translateText('Sale ID (Optional)')}
              </label>
              <input
                type="number"
                min="1"
                value={saleIdInput}
                onChange={(e) => setSaleIdInput(e.target.value)}
                placeholder={translateText('Enter numeric Sale ID')}
                className="w-full px-3.5 py-2 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-rose-500 focus:outline-none text-xs font-mono font-bold text-slate-900"
              />
            </div>

            {/* Mandatory Reason */}
            <div className="space-y-1">
              <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                {translateText('Mandatory Reason')}
              </label>
              <textarea
                rows={2}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={translateText('Explain why this override is needed')}
                className="w-full px-3.5 py-2 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-rose-500 focus:outline-none text-xs font-semibold text-slate-900 resize-none"
              />
            </div>

            {/* PIN Indicator */}
            <div className="py-2 text-center space-y-1.5">
              <div className="flex items-center justify-center gap-2">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
                  <div
                    key={idx}
                    className={`w-3.5 h-3.5 rounded-full border-2 transition-all ${
                      idx < pin.length
                        ? 'bg-rose-600 border-rose-600 scale-110'
                        : idx < 4
                        ? 'bg-slate-100 border-slate-300'
                        : 'bg-slate-50 border-slate-200 border-dashed'
                    }`}
                  />
                ))}
              </div>
              <p className="text-[10px] font-semibold text-slate-400">
                {pin.length} / 8 {translateText('digits entered')}
              </p>
            </div>

            {/* Numeric Keypad */}
            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-[0.95] border border-slate-200 text-slate-900 text-base font-black transition-all cursor-pointer"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={handleClear}
                className="h-11 rounded-2xl bg-rose-50 hover:bg-rose-100 active:scale-[0.95] border border-rose-200 text-rose-700 text-xs font-black transition-all cursor-pointer"
              >
                {translateText('Clear')}
              </button>
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-[0.95] border border-slate-200 text-slate-900 text-base font-black transition-all cursor-pointer"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                aria-label={translateText('Backspace')}
                className="h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-[0.95] border border-slate-200 text-slate-700 flex items-center justify-center transition-all cursor-pointer"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting || pin.length < 4 || !reason.trim()}
              className="w-full py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 transition-all"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
              <span>
                {action === 'void_sale' && saleIdInput.trim()
                  ? translateText('Authorize & Void Sale')
                  : translateText('Authorize Override')}
              </span>
            </button>
          </form>
        </motion.div>
      </div>
    </Portal>
  );
}

export default PosSupervisorOverrideModal;
