'use client';

import React, { useState } from 'react';
import { ShieldCheck, KeyRound, Copy, Check, X, Loader2 } from 'lucide-react';
import { setup2faApi, confirm2faApi } from '@/lib/api/auth';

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
  const [step, setStep] = useState<'password' | 'confirm'>('password');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [secret, setSecret] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const resetAndClose = () => {
    setStep('password');
    setPassword('');
    setCode('');
    setSecret(null);
    setQrUrl(null);
    setError(null);
    onClose();
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await setup2faApi(password);
      setSecret(res.secret || res.data?.secret || null);
      setQrUrl(res.qr_code_url || res.data?.qr_code_url || null);
      setStep('confirm');
    } catch (err: any) {
      setError(err?.message || 'Password verification failed.');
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
    } catch (err: any) {
      setError(err?.message || 'Invalid 6-digit verification code.');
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-brand/10 text-brand">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Enable Two-Factor Authentication
              </h3>
              <p className="text-xs text-slate-500">
                {step === 'password'
                  ? 'Confirm your password to generate a TOTP secret.'
                  : 'Scan the QR code and enter the 6-digit code to activate.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {step === 'password' ? (
          <form onSubmit={handleSetup} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your account password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={resetAndClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !password}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-brand text-white hover:bg-brand-hover disabled:opacity-50"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Continue
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleConfirm} className="space-y-4">
            {qrUrl && (
              <div className="flex justify-center p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <img src={qrUrl} alt="2FA QR Code" className="w-40 h-40 rounded-lg" />
              </div>
            )}
            {secret && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                  <KeyRound className="w-3 h-3" /> Manual Setup Key
                </span>
                <div className="flex items-center justify-between gap-2">
                  <code className="text-xs font-mono font-bold text-slate-800 break-all">
                    {secret}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shrink-0"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            )}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                6-Digit Authenticator Code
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-brand/30"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={resetAndClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || code.length !== 6}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-brand text-white hover:bg-brand-hover disabled:opacity-50"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Verify & Enable 2FA
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
