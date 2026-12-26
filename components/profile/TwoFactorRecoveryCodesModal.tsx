/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Super Admin Profile UI Redesign
 */
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  ShieldAlert,
  Copy,
  Check,
  Download,
  RefreshCw,
  X,
  Loader2,
  AlertTriangle,
  KeyRound,
  Lock,
} from 'lucide-react';
import {
  getTwoFactorRecoveryCodesApi,
  regenerateTwoFactorRecoveryCodesApi,
  TwoFactorReauthCredentials,
} from '@/lib/api/auth';
import { useTranslation } from '@/components/common';

interface TwoFactorRecoveryCodesModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCodes?: string[];
}

export function TwoFactorRecoveryCodesModal({
  isOpen,
  onClose,
  initialCodes,
}: TwoFactorRecoveryCodesModalProps) {
  const { translateText } = useTranslation();
  const [mounted, setMounted] = useState(false);
  const [codes, setCodes] = useState<string[]>(initialCodes || []);
  const [loading, setLoading] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Reauthentication state (required by GET & POST /api/v1/auth/2fa/recovery-codes)
  const [reauthMethod, setReauthMethod] = useState<'password' | 'code'>('password');
  const [reauthPassword, setReauthPassword] = useState('');
  const [reauthCode, setReauthCode] = useState('');
  const [verifiedCredentials, setVerifiedCredentials] = useState<TwoFactorReauthCredentials | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setConfirmRegenerate(false);
      // Right after 2fa/confirm, display recovery_codes directly without calling GET /2fa/recovery-codes
      if (initialCodes && initialCodes.length > 0) {
        setCodes(initialCodes);
      } else {
        setCodes([]);
      }
    } else {
      setConfirmRegenerate(false);
      setErrorMsg(null);
      setReauthPassword('');
      setReauthCode('');
      setVerifiedCredentials(null);
    }
  }, [isOpen, initialCodes]);

  const buildActiveCredentials = (): TwoFactorReauthCredentials | null => {
    if (reauthMethod === 'password' && reauthPassword.trim().length > 0) {
      return { password: reauthPassword };
    }
    if (reauthMethod === 'code' && reauthCode.trim().length === 6) {
      return { code: reauthCode.trim() };
    }
    return verifiedCredentials;
  };

  const handleLoadRecoveryCodes = async (e: React.FormEvent) => {
    e.preventDefault();
    const creds = buildActiveCredentials();
    if (!creds) {
      setErrorMsg(
        reauthMethod === 'password'
          ? translateText('Please enter your current password.')
          : translateText('Please enter a valid 6-digit authenticator code.')
      );
      return;
    }

    try {
      setLoading(true);
      setErrorMsg(null);
      const res: any = await getTwoFactorRecoveryCodesApi(creds);
      const loadedCodes = res?.recovery_codes || res?.data?.recovery_codes || [];
      if (Array.isArray(loadedCodes) && loadedCodes.length > 0) {
        setCodes(loadedCodes);
        setVerifiedCredentials(creds);
      } else {
        setErrorMsg(res?.message || translateText('Failed to retrieve recovery codes.'));
      }
    } catch (err: any) {
      setErrorMsg(err?.message || translateText('Reauthentication failed. Please check your password or 6-digit code.'));
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    if (isOpen) {
      if (initialCodes && initialCodes.length > 0) {
        setCodes(initialCodes);
      } else {
        loadRecoveryCodes();
      }
    } else {
      setConfirmRegenerate(false);
      setErrorMsg(null);
    }
  }, [isOpen, initialCodes, loadRecoveryCodes]);

  const handleRegenerateCodes = async () => {
    const creds = buildActiveCredentials();
    if (!creds) {
      setErrorMsg(
        reauthMethod === 'password'
          ? translateText('Please enter your current password to regenerate recovery codes.')
          : translateText('Please enter a valid 6-digit authenticator code to regenerate recovery codes.')
      );
      return;
    }

    try {
      setRegenerating(true);
      setErrorMsg(null);
      const res: any = await regenerateTwoFactorRecoveryCodesApi(creds);
      const newCodes = res?.recovery_codes || res?.data?.recovery_codes || [];
      if (Array.isArray(newCodes) && newCodes.length > 0) {
        setCodes(newCodes);
        setVerifiedCredentials(creds);
        setConfirmRegenerate(false);
        setReauthPassword('');
        setReauthCode('');
      } else {
        setErrorMsg(res?.message || translateText('Failed to regenerate recovery codes.'));
      }
    } catch (err: any) {
      setErrorMsg(err?.message || translateText('Reauthentication failed while regenerating recovery codes.'));
    } finally {
      setRegenerating(false);
    }
  };

  const handleCopyAll = () => {
    if (codes.length === 0) return;
    const text = [
      'CODEBRIDGES ENTERPRISE - 2FA EMERGENCY RECOVERY CODES',
      `Generated: ${new Date().toISOString()}`,
      '-------------------------------------------------------',
      'Each recovery code can be used ONCE if you lose your phone/authenticator device.',
      '',
      ...codes.map((c, i) => `${i + 1}. ${c}`),
      '-------------------------------------------------------',
      'Keep these codes strictly private and stored offline in a password manager or safe vault.',
    ].join('\n');

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadTxt = () => {
    if (codes.length === 0) return;
    const text = [
      'CODEBRIDGES ENTERPRISE - 2FA EMERGENCY RECOVERY CODES',
      `Generated: ${new Date().toISOString()}`,
      '-------------------------------------------------------',
      'Each recovery code can be used ONCE if you lose your phone/authenticator device.',
      '',
      ...codes.map((c, i) => `${i + 1}. ${c}`),
      '-------------------------------------------------------',
      'Store this file in a secure vault or offline storage device.',
    ].join('\n');

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `codebridges-2fa-recovery-codes-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!isOpen || !mounted || typeof window === 'undefined') return null;

  const needsReauthToView = !loading && codes.length === 0;
  const canSubmitReauth =
    (reauthMethod === 'password' && reauthPassword.trim().length > 0) ||
    (reauthMethod === 'code' && reauthCode.trim().length === 6);

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 select-none font-sans animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#111827] w-full max-w-lg rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-200/90 dark:border-slate-800 space-y-5 animate-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base text-slate-900 dark:text-slate-100 tracking-tight">
                {translateText('2FA Emergency Recovery Codes')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {translateText('One-time backup codes for account recovery if you lose your authenticator app')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            title={translateText('Close')}
            className="p-1.5 rounded-xl text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Advisory Warning */}
        <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/25 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold block">{translateText('Keep your recovery codes secure')}</span>
            <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
              {translateText('Each code can only be used once. Store them in a password manager or physical safe vault. Never share them with anyone.')}
            </p>
          </div>
        </div>

        {/* Error Feedback */}
        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400 dark:text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-brand" />
            <span className="text-xs font-bold">{translateText('Decrypting emergency recovery codes...')}</span>
          </div>
        )}

        {/* Reauthentication Gate when viewing codes later (prevents unauthenticated 403) */}
        {needsReauthToView && (
          <form onSubmit={handleLoadRecoveryCodes} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center gap-2 text-slate-800 font-bold text-xs">
              <Lock className="w-4 h-4 text-brand shrink-0" />
              <span>{translateText('Confirm your identity to view recovery codes')}</span>
            </div>

            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setReauthMethod('password');
                  setErrorMsg(null);
                }}
                className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  reauthMethod === 'password'
                    ? 'bg-brand text-white border-brand'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {translateText('Account Password')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setReauthMethod('code');
                  setErrorMsg(null);
                }}
                className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  reauthMethod === 'code'
                    ? 'bg-brand text-white border-brand'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {translateText('6-Digit 2FA Code')}
              </button>
            </div>

            {reauthMethod === 'password' ? (
              <input
                type="password"
                required
                autoFocus
                value={reauthPassword}
                onChange={(e) => setReauthPassword(e.target.value)}
                placeholder={translateText('Enter your current password')}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            ) : (
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                autoFocus
                value={reauthCode}
                onChange={(e) => setReauthCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-mono tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70 cursor-pointer"
              >
                {translateText('Cancel')}
              </button>
              <button
                type="submit"
                disabled={loading || !canSubmitReauth}
                className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{translateText('Verify & View Codes')}</span>
              </button>
            </div>
          </form>
        )}

        {/* Codes Display Grid */}
        {!loading && codes.length > 0 && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5 p-3.5 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800">
              {codes.map((code, idx) => (
                <div
                  key={idx}
                  className="px-3 py-2 bg-white dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-700/80 flex items-center justify-between text-xs font-mono font-bold text-slate-800 dark:text-slate-100 shadow-2xs"
                >
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 select-none">#{idx + 1}</span>
                  <span className="tracking-wider">{code}</span>
                </div>
              ))}
            </div>

            {/* Copy & Download Actions */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyAll}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-700 dark:text-emerald-300">{translateText('Copied to Clipboard')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span>{translateText('Copy All Codes')}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadTxt}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
              >
                <Download className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span>{translateText('Download .txt')}</span>
              </button>
            </div>
          </div>
        )}

        {/* Regenerate Warning Confirmation (only shown when codes are visible) */}
        {!needsReauthToView && (
          confirmRegenerate ? (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 space-y-2.5">
              <div className="flex items-center gap-2 text-rose-800 font-bold text-xs">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{translateText('Regenerating codes invalidates all current codes!')}</span>
              </div>
              <p className="text-[11px] text-rose-700">
                {translateText('Are you sure you want to discard your existing codes and generate 8 brand new ones?')}
              </p>

              {!verifiedCredentials && (
                <div className="space-y-2 pt-1">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setReauthMethod('password')}
                      className={`flex-1 py-1 px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        reauthMethod === 'password'
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-white text-rose-700 border-rose-200'
                      }`}
                    >
                      {translateText('Password')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setReauthMethod('code')}
                      className={`flex-1 py-1 px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        reauthMethod === 'code'
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-white text-rose-700 border-rose-200'
                      }`}
                    >
                      {translateText('6-Digit Code')}
                    </button>
                  </div>
                  {reauthMethod === 'password' ? (
                    <input
                      type="password"
                      value={reauthPassword}
                      onChange={(e) => setReauthPassword(e.target.value)}
                      placeholder={translateText('Enter current password to confirm')}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-rose-200 text-xs focus:outline-none focus:ring-2 focus:ring-rose-300"
                    />
                  ) : (
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={reauthCode}
                      onChange={(e) => setReauthCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-rose-200 text-xs font-mono tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-rose-300"
                    />
                  )}
                </div>
              )}

              <div className="flex items-center gap-2 pt-1 justify-end">
                <button
                  type="button"
                  onClick={() => setConfirmRegenerate(false)}
                  className="px-3 py-1 rounded-lg border border-rose-200 text-rose-700 bg-white hover:bg-rose-100 text-xs font-semibold cursor-pointer"
                >
                  {translateText('Cancel')}
                </button>
                <button
                  type="button"
                  onClick={handleRegenerateCodes}
                  disabled={regenerating || (!verifiedCredentials && !canSubmitReauth)}
                  className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {regenerating && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>{translateText('Yes, Regenerate Now')}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="pt-1 flex items-center justify-between text-xs border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmRegenerate(true)}
                className="text-slate-500 hover:text-rose-600 font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{translateText('Regenerate New Codes')}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-2xl bg-brand hover:bg-brand-hover text-white text-xs font-bold transition-all cursor-pointer shadow-md"
              >
                {translateText('Done & Saved')}
              </button>
            </div>
          )
        )}
      </div>
    </div>,
    document.body
  );
}
