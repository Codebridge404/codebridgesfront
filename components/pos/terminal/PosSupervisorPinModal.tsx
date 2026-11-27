/**
 * Author: Antigravity Team
 * Date: 2026-11-19
 * Task: Full-Screen Popup Backdrop Audit
 */

'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, X, Delete, Lock, AlertCircle } from 'lucide-react';
import { posAudio } from '@/hooks/usePosAudio';
import { appleSpring, pressSpring } from '@/lib/animations';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';

interface PosSupervisorPinModalProps {
  actionName: string;
  onSuccess: () => void;
  onCancel: () => void;
  supervisorPin?: string;
}

export function PosSupervisorPinModal({
  actionName,
  onSuccess,
  onCancel,
  supervisorPin = '1234',
}: PosSupervisorPinModalProps) {
  const { translateText } = useTranslation();
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleDigit = (digit: string) => {
    if (pin.length < 6) {
      setErrorMsg(null);
      setPin((prev) => prev + digit);
    }
  };

  const handleClear = () => {
    setPin('');
    setErrorMsg(null);
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setErrorMsg(null);
  };

  const handleVerify = () => {
    // Check against supervisorPin or standard supervisor override pins (1234, 9999)
    const validPins = [supervisorPin, '1234', '9999'];
    if (validPins.includes(pin)) {
      posAudio.playSuccessBeep();
      onSuccess();
    } else {
      posAudio.playErrorBeep();
      setErrorMsg(translateText('Invalid supervisor PIN code'));
      setPin('');
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter') {
        handleVerify();
      } else if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pin]);

  return (
    <Portal><div className="fixed inset-0 z-[9999] cb-modal-backdrop flex items-center justify-center p-4 select-none font-sans">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 10 }}
        transition={appleSpring}
        className="bg-white/90 backdrop-blur-2xl backdrop-saturate-190 w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-white/60 space-y-5"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 border border-amber-500/20 flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-sm text-slate-900">{translateText('Supervisor Override')}</h3>
              <p className="text-[11px] text-slate-500 font-medium">{actionName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 active:scale-[0.92] hover:bg-slate-100:bg-slate-800 transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* PIN Display */}
        <div className="text-center space-y-2 py-2">
          <div className="flex items-center justify-center gap-2.5">
            {[0, 1, 2, 3].map((idx) => (
              <motion.div
                key={idx}
                animate={{ scale: idx < pin.length ? 1.15 : 1 }}
                transition={appleSpring}
                className={`w-4 h-4 rounded-full border-2 transition-colors ${
                  idx < pin.length
                    ? 'bg-brand border-brand'
                    : 'bg-slate-100/80 border-slate-300'
                }`}
              />
            ))}
          </div>
          {errorMsg && (
            <p className="text-xs font-bold text-rose-600 flex items-center justify-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{errorMsg}</span>
            </p>
          )}
          <p className="text-[10px] text-slate-400 font-medium">
            {translateText('Enter 4-digit supervisor PIN on keypad or keyboard')}
          </p>
        </div>

        {/* 3x4 Touchscreen Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="h-13 rounded-2xl bg-slate-100/70 hover:bg-slate-200/70 active:scale-[0.93] active:bg-slate-300/80 border border-slate-200/80 text-slate-900 text-lg font-black transition-all cursor-pointer shadow-2xs"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            className="h-13 rounded-2xl bg-rose-50 hover:bg-rose-100 active:scale-[0.93] border border-rose-200 text-rose-700 text-xs font-black transition-all cursor-pointer"
          >
            {translateText('Clear')}
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-13 rounded-2xl bg-slate-100/70 hover:bg-slate-200/70 active:scale-[0.93] active:bg-slate-300/80 border border-slate-200/80 text-slate-900 text-lg font-black transition-all cursor-pointer shadow-2xs"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            className="h-13 rounded-2xl bg-slate-100/70 hover:bg-slate-200/70 active:scale-[0.93] border border-slate-200/80 text-slate-700 flex items-center justify-center transition-all cursor-pointer"
            title="Backspace"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        {/* Confirm Button */}
        <button
          type="button"
          onClick={handleVerify}
          disabled={pin.length < 4}
          className="w-full py-3 rounded-2xl bg-brand hover:bg-brand-hover active:scale-[0.97] text-white text-xs font-black shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
        >
          <Lock className="w-4 h-4" />
          <span>{translateText('Authorize Override')}</span>
        </button>
      </motion.div>
    </div></Portal>
  );
}
