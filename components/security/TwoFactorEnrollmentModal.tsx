/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Super Admin Profile UI Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, KeyRound, Copy, Check, X, Loader2 } from 'lucide-react';
import { setup2faApi, confirm2faApi } from '@/lib/api/auth';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common/LanguageContext';

interface TwoFactorEnrollmentModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (payload: { secret: string | null; recoveryCodes: string[] }) => void;
}

export default function TwoFactorEnrollmentModal({
  open,
  onClose,
  onSuccess,
}: TwoFactorEnrollmentModalProps) {
  const { translateText } = useTranslation();
  const [step, setStep] = useState<'password' | 'confirm'>('password');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [secret, setSecret] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetAndClose = useCallback(() => {
    setStep('password');
    setPassword('');
    setCode('');
    setSecret(null);
    setQrUrl(null);
    setError(null);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        resetAndClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, resetAndClose]);

  if (!open) return null;

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await setup2faApi(password);
      setSecret(res.secret || res.data?.secret || null);
      setQrUrl(res.qr_code_url || res.data?.qr_code_url || null);
      setStep('confirm');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '';
      setError(message || translateText('Password verification failed.'));
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await confirm2faApi(code.trim());
      const recoveryCodes = Array.isArray(res.recovery_codes)
        ? res.recovery_codes
        : Array.isArray(res.data?.recovery_codes)
          ? res.data.recovery_codes
          : [];
      const enrolledSecret = secret;
      setStep('password');
      setPassword('');
      setCode('');
      setSecret(null);
      setQrUrl(null);
      onSuccess({ secret: enrolledSecret, recoveryCodes });
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '';
      setError(message || translateText('Invalid 6-digit verification code.'));
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!secret) return;
    navigator.clipboard.writeText(secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Portal>
      <div
        onClick={resetAndClose}
        className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 shadow-2xl p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-brand/10 dark:bg-brand/15 text-brand">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  {translateText('Enable Two-Factor Authentication')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {step === 'password'
                    ? translateText('Confirm your password to generate a TOTP secret.')
                    : translateText('Scan the QR code and enter the 6-digit code to activate.')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={resetAndClose}
              title={translateText('Close')}
              className="p-1.5 rounded-xl text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {step === 'password' ? (
            <form onSubmit={handleSetup} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {translateText('Current Password')}
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={translateText('Enter your account password')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-300 dark:border-slate-700/80 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {translateText('Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={loading || !password}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-brand text-white hover:bg-brand-hover transition-colors cursor-pointer disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {translateText('Continue')}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleConfirm} className="space-y-4">
              {qrUrl && (
                <div className="flex justify-center p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
                  <div className="p-2 rounded-xl bg-white">
                    <img src={qrUrl} alt={translateText('2FA QR Code')} className="w-40 h-40 rounded-lg" />
                  </div>
                </div>
              )}
              {secret && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 space-y-1">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <KeyRound className="w-3 h-3" /> {translateText('Manual Setup Key')}
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <code className="text-xs font-mono font-bold text-slate-800 dark:text-slate-100 break-all">
                      {secret}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopy}
                      title={translateText('Copy')}
                      className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer shrink-0"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {translateText('6-Digit Authenticator Code')}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  autoFocus
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-300 dark:border-slate-700/80 text-sm font-mono tracking-widest text-center text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {translateText('Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={loading || code.length !== 6}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-brand text-white hover:bg-brand-hover transition-colors cursor-pointer disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {translateText('Verify & Enable 2FA')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </Portal>
  );
}
