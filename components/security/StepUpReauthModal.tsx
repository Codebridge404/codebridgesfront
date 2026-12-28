/**
 * Author: Antigravity Team
 * Date: 2026-12-27
 * Task: Platform Operator Control Plane & Internal Staff RBAC
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, KeyRound, Fingerprint, X, Loader2, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';
import {
  getReauthOptionsApi,
  verifyReauthPasswordApi,
  verifyReauthPasskeyApi,
} from '@/lib/api/passkeys';
import { isWebAuthnSupported, getPasskeyAssertion } from '@/lib/webauthn';

export type StepUpReauthPurpose =
  | 'passkey_enrollment'
  | 'credential_management'
  | 'security_action'
  | 'billing_admin'
  | 'platform_admin';

export interface StepUpReauthModalProps {
  open: boolean;
  onClose: () => void;
  purpose: StepUpReauthPurpose;
  title?: string;
  description?: string;
  onVerified: (grantToken: string) => void;
}

export function StepUpReauthModal({
  open,
  onClose,
  purpose,
  title,
  description,
  onVerified,
}: StepUpReauthModalProps) {
  const { translateText } = useTranslation();
  const [method, setMethod] = useState<'password' | 'passkey'>('password');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passkeySupported = isWebAuthnSupported();

  const handleClose = useCallback(() => {
    if (verifying) return;
    setPassword('');
    setShowPassword(false);
    setError(null);
    onClose();
  }, [verifying, onClose]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleClose]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError(translateText('Please enter your account password to continue.'));
      return;
    }

    try {
      setVerifying(true);
      setError(null);
      const res: any = await verifyReauthPasswordApi(password, purpose);
      const grantToken = res?.data?.grant_token || res?.grant_token;
      if (!grantToken) {
        throw new Error(translateText('Verification succeeded without a grant token.'));
      }
      setPassword('');
      setShowPassword(false);
      onVerified(grantToken);
    } catch (err: any) {
      setError(err?.message || translateText('Invalid password. Please try again.'));
    } finally {
      setVerifying(false);
    }
  };

  const handlePasskeyVerify = async () => {
    if (!passkeySupported) {
      setError(translateText('Passkeys are not supported in this browser.'));
      return;
    }

    try {
      setVerifying(true);
      setError(null);
      const optionsRes: any = await getReauthOptionsApi(purpose);
      const challengeId = optionsRes?.data?.challenge_id || optionsRes?.challenge_id;
      const publicKeyOptions = optionsRes?.data?.options || optionsRes?.options;
      if (!challengeId || !publicKeyOptions) {
        throw new Error(translateText('Unable to initialize passkey verification challenge.'));
      }

      const assertion = await getPasskeyAssertion(publicKeyOptions);
      const verifyRes: any = await verifyReauthPasskeyApi({
        challenge_id: challengeId,
        purpose,
        id: assertion.id,
        response: assertion.response,
      });

      const grantToken = verifyRes?.data?.grant_token || verifyRes?.grant_token;
      if (!grantToken) {
        throw new Error(translateText('Passkey verification succeeded without a grant token.'));
      }

      onVerified(grantToken);
    } catch (err: any) {
      setError(err?.message || translateText('Passkey verification failed. Please try again.'));
    } finally {
      setVerifying(false);
    }
  };

  if (!open) return null;

  return (
    <Portal>
      <div
        className="fixed inset-0 z-[100] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 font-sans"
        onClick={handleClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="step-up-reauth-title"
          className="w-full max-w-md bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-start justify-between gap-3 bg-slate-50/60 dark:bg-slate-900/50">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-blue-600/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2
                  id="step-up-reauth-title"
                  className="text-sm font-black text-slate-900 dark:text-slate-50 tracking-tight"
                >
                  {title || translateText('Verify Your Identity')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-relaxed">
                  {description ||
                    translateText(
                      'This sensitive platform action requires step-up authentication before proceeding.'
                    )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              disabled={verifying}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
              aria-label={translateText('Close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="p-5 space-y-4">
            {/* Method Switcher */}
            {passkeySupported && (
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setMethod('password');
                    setError(null);
                  }}
                  disabled={verifying}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    method === 'password'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{translateText('Password')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMethod('passkey');
                    setError(null);
                  }}
                  disabled={verifying}
                  className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    method === 'passkey'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Fingerprint className="w-3.5 h-3.5" />
                  <span>{translateText('Passkey')}</span>
                </button>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {method === 'password' ? (
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="step-up-password"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    {translateText('Account Password')}
                  </label>
                  <div className="relative">
                    <input
                      id="step-up-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoFocus
                      autoComplete="current-password"
                      disabled={verifying}
                      placeholder={translateText('Enter your current password')}
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      aria-label={
                        showPassword
                          ? translateText('Hide password')
                          : translateText('Show password')
                      }
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={verifying}
                    className="px-4 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {translateText('Cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={verifying || !password.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs font-bold shadow-sm shadow-blue-600/25 transition-all cursor-pointer disabled:opacity-60"
                  >
                    {verifying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{verifying ? translateText('Verifying...') : translateText('Verify & Continue')}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 text-center space-y-2">
                  <div className="w-11 h-11 mx-auto rounded-2xl bg-blue-600/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <Fingerprint className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    {translateText('Use Your Registered Passkey')}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                    {translateText(
                      'Confirm with Touch ID, Face ID, Windows Hello, or your security key to obtain a temporary verification grant.'
                    )}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={verifying}
                    className="px-4 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {translateText('Cancel')}
                  </button>
                  <button
                    type="button"
                    onClick={handlePasskeyVerify}
                    disabled={verifying}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs font-bold shadow-sm shadow-blue-600/25 transition-all cursor-pointer disabled:opacity-60"
                  >
                    {verifying ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Fingerprint className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {verifying
                        ? translateText('Waiting for Passkey...')
                        : translateText('Verify with Passkey')}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
}
