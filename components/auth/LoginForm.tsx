/**
 * Author: Antigravity Team
 * Date: 2026-12-21
 * Task: UX-AUTH-REDESIGN - Compact zero-scroll Sign In form with full EN/KM i18n, 2FA, and Passkey support
 */

'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  loginApi,
  verify2faChallengeApi,
  getPasskeyAuthOptionsApi,
  verifyPasskeyAuthApi,
} from '@/lib/api';
import { getPasskeyAssertion, isWebAuthnSupported } from '@/lib/webauthn';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  AlertTriangle,
  Sparkles,
  Fingerprint,
  ShieldCheck,
} from 'lucide-react';
import { QuickFillSection } from './QuickFillSection';
import { useTranslation } from '@/components/common';

export function LoginForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect');
  const safeRedirectUrl =
    redirectUrl &&
    redirectUrl.startsWith('/') &&
    !redirectUrl.startsWith('//') &&
    redirectUrl !== '/login'
      ? redirectUrl
      : '/launchpad';
  const [forgotNotice, setForgotNotice] = useState(false);

  const [loginMethod, setLoginMethod] = useState<'email' | 'phone'>('email');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const [passkeySupported, setPasskeySupported] = useState(false);
  const [twoFactorChallengeId, setTwoFactorChallengeId] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPasskeySupported(isWebAuthnSupported());
    if (searchParams.get('reason') === 'suspended') {
      let msg = 'Your organization or account has been suspended. Please contact your administrator.';
      try {
        const stored = sessionStorage.getItem('cb_suspend_reason');
        if (stored) {
          msg = stored;
          sessionStorage.removeItem('cb_suspend_reason');
        }
      } catch {
        // ignore storage errors
      }
      setError(msg);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await loginApi(identifier, password);
      const resChallengeId =
        res?.challenge_id ||
        res?.challenge_token ||
        res?.data?.challenge_id ||
        res?.data?.challenge_token;
      if (
        (res?.two_factor_required ||
          res?.requires_two_factor ||
          res?.code === 'TWO_FACTOR_REQUIRED' ||
          res?.status === 'requires_mfa') &&
        resChallengeId
      ) {
        setTwoFactorChallengeId(String(resChallengeId));
        setTwoFactorCode('');
        setError(null);
        return;
      }
      router.push(safeRedirectUrl);
    } catch (err: any) {
      const challengeId =
        err?.payload?.challenge_id ||
        err?.payload?.challenge_token ||
        err?.payload?.data?.challenge_id ||
        err?.payload?.data?.challenge_token;
      if (
        (err?.code === 'TWO_FACTOR_REQUIRED' ||
          err?.payload?.two_factor_required ||
          err?.payload?.requires_two_factor) &&
        challengeId
      ) {
        setTwoFactorChallengeId(String(challengeId));
        setTwoFactorCode('');
        setError(null);
        return;
      }
      if (err?.message === 'Failed to fetch' || err?.name === 'TypeError') {
        setError(t('auth.serverConnecting'));
      } else {
        setError(err?.message || t('auth.loginFailed'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTwoFactorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!twoFactorChallengeId || !twoFactorCode.trim()) return;
    setLoading(true);
    setError(null);

    try {
      await verify2faChallengeApi(twoFactorChallengeId, twoFactorCode.trim());
      router.push(safeRedirectUrl);
    } catch (err: any) {
      setError(err?.message || t('auth.invalid2faCode'));
    } finally {
      setLoading(false);
    }
  };

  const handlePasskeyLogin = async () => {
    setPasskeyLoading(true);
    setError(null);

    try {
      const emailFilter = loginMethod === 'email' && identifier.trim() ? identifier.trim() : undefined;
      const optionsRes = await getPasskeyAuthOptionsApi(emailFilter);
      const { challenge_id, options } = optionsRes.data;
      const assertion = await getPasskeyAssertion(options);

      await verifyPasskeyAuthApi({
        challenge_id,
        device_name: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 80) : 'Web Browser',
        id: assertion.id,
        response: assertion.response,
      });

      router.push(safeRedirectUrl);
    } catch (err: any) {
      const errName = String(err?.name || '');
      const rawMessage = String(err?.message || '');
      const isCancelledOrTimeout =
        errName === 'NotAllowedError' ||
        errName === 'AbortError' ||
        /timed out or was not allowed|webauthn-2|not allowed|aborted|cancelled|canceled/i.test(rawMessage);

      if (isCancelledOrTimeout) {
        setError(t('auth.passkeyCancelled'));
      } else {
        console.error('Passkey Login Error:', err);
        setError(rawMessage || t('auth.passkeyFailed'));
      }
    } finally {
      setPasskeyLoading(false);
    }
  };

  const handleQuickFill = (quickValue: string, quickPass: string = 'password') => {
    setIdentifier(quickValue);
    setPassword(quickPass);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="w-full space-y-4"
    >
      {/* Clean Header */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-[26px] font-black tracking-tight text-slate-900 dark:text-white">
          {t('auth.signInTitle')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
          {t('auth.signInSubtitle')}
        </p>
      </div>

      {/* Redirect Target Banner */}
      {redirectUrl && redirectUrl !== '/launchpad' && redirectUrl !== '/' && redirectUrl !== '/login' && (
        <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span className="truncate">
            {t('auth.signInToAccess')} <strong className="font-extrabold">{redirectUrl}</strong>
          </span>
        </div>
      )}

      {/* Error Alert */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="px-3 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2 overflow-hidden"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2FA Challenge Step vs Standard + Passkey Login Form */}
      {twoFactorChallengeId ? (
        <form onSubmit={handleTwoFactorSubmit} className="space-y-3.5">
          <div className="p-3.5 rounded-xl bg-brand/5 border border-brand/20 flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-brand shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5">
              <p className="font-extrabold text-slate-900 dark:text-white">{t('auth.twoFactorTitle')}</p>
              <p className="text-slate-600 dark:text-slate-300">{t('auth.twoFactorDesc')}</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              {t('auth.verificationCode')}
            </label>
            <input
              type="text"
              required
              autoFocus
              value={twoFactorCode}
              onChange={(e) => setTwoFactorCode(e.target.value)}
              placeholder="123456"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300/80 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand transition-all text-sm font-mono font-bold tracking-widest text-center"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setTwoFactorChallengeId(null);
                setTwoFactorCode('');
                setError(null);
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              {t('common.back')}
            </button>
            <button
              type="submit"
              disabled={loading || !twoFactorCode.trim()}
              className="flex-1 py-2.5 px-4 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-xs shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? t('auth.verifyingCode') : t('auth.verifyAndSignIn')}
            </button>
          </div>
        </form>
      ) : (
        <>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Email / Phone Switcher */}
            <div className="grid grid-cols-2 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl text-xs font-bold border border-slate-200/80 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setLoginMethod('email')}
                className={`py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  loginMethod === 'email'
                    ? 'bg-white dark:bg-slate-800 text-brand shadow-2xs font-extrabold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <Mail className="w-3.5 h-3.5" /> {t('auth.email')}
              </button>
              <button
                type="button"
                onClick={() => setLoginMethod('phone')}
                className={`py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  loginMethod === 'phone'
                    ? 'bg-white dark:bg-slate-800 text-brand shadow-2xs font-extrabold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <Phone className="w-3.5 h-3.5" /> {t('auth.phone')}
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {loginMethod === 'email' ? t('auth.emailAddress') : t('auth.phoneNumber')}
              </label>
              <div className="relative">
                {loginMethod === 'email' ? (
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                ) : (
                  <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                )}
                <input
                  type={loginMethod === 'email' ? 'email' : 'tel'}
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={loginMethod === 'email' ? 'name@company.com' : '+855 12 345 678'}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300/80 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand focus:bg-white dark:focus:bg-slate-900 transition-all text-xs sm:text-sm font-medium"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {t('auth.password')}
                </label>
                <button
                  type="button"
                  onClick={() => setForgotNotice((v) => !v)}
                  className="text-[11px] text-brand font-bold hover:underline cursor-pointer"
                >
                  {t('auth.forgotPassword')}
                </button>
              </div>
              {forgotNotice && (
                <p className="mb-1.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 font-medium">
                  {t('auth.forgotPasswordNotice')}
                </p>
              )}
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300/80 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand focus:bg-white dark:focus:bg-slate-900 transition-all text-xs sm:text-sm font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1 cursor-pointer"
                  aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-300 font-medium">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded text-brand focus:ring-brand/30 border-slate-300"
                />
                <span>{t('auth.rememberMe')}</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading || passkeyLoading}
              className="w-full py-2.5 px-4 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-xs sm:text-sm shadow-sm shadow-brand/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? t('auth.signingIn') : t('auth.signIn')}
            </button>
          </form>

          {passkeySupported && (
            <button
              type="button"
              onClick={handlePasskeyLogin}
              disabled={passkeyLoading || loading}
              className="w-full py-2.5 px-4 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-300/80 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Fingerprint className="w-4 h-4 text-brand" />
              <span>{passkeyLoading ? t('auth.passkeyWaiting') : t('auth.passkeyLogin')}</span>
            </button>
          )}
        </>
      )}

      {/* Quick Demo Login Preset (Dev Only) */}
      <QuickFillSection onQuickFill={handleQuickFill} />

      {/* Registration Link */}
      <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 text-center text-xs">
        <p className="text-slate-500 dark:text-slate-400 font-medium">
          {t('auth.noAccount')}{' '}
          <Link href="/register" className="font-extrabold text-brand hover:underline">
            {t('auth.registerHere')}
          </Link>
        </p>
      </div>
    </motion.div>
  );
}
