/**
 * Author: Antigravity Team
 * Date: 2026-12-21
 * Task: UX-AUTH-REDESIGN - Compact zero-scroll Sign Up form with full EN/KM i18n
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { registerApi } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import {
  UserPlus,
  Mail,
  Lock,
  User,
  Phone,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { useTranslation } from '@/components/common/LanguageContext';

export function RegisterForm() {
  const { t } = useTranslation();
  const router = useRouter();

  const [regMethod, setRegMethod] = useState<'email' | 'phone'>('email');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(false);
    setError(null);

    if (regMethod === 'email' && !formData.email) {
      setError(t('auth.enterEmailError'));
      return;
    }

    if (regMethod === 'phone' && !formData.phone) {
      setError(t('auth.enterPhoneError'));
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError(t('auth.passwordMismatchError'));
      return;
    }

    if (formData.password.length < 6) {
      setError(t('auth.passwordMinError'));
      return;
    }

    try {
      setLoading(true);
      const res = await registerApi({
        name: formData.name,
        email: regMethod === 'email' ? formData.email : undefined,
        phone: regMethod === 'phone' ? formData.phone : undefined,
        password: formData.password,
        role: 'user',
      });

      if (res.status === 'success' || res.token) {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('active_org');
        }
        setSuccess(true);
        setTimeout(() => {
          router.push('/launchpad');
        }, 1500);
      } else {
        setError(res.message || t('auth.registrationFailed'));
      }
    } catch (err: any) {
      console.error('Registration Error:', err);
      setError(err.message || t('auth.registrationFailed'));
    } finally {
      setLoading(false);
    }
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
          {t('auth.signUpTitle')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
          {t('auth.signUpSubtitle')}
        </p>
      </div>

      {/* Success Alert */}
      <AnimatePresence>
        {success && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="px-3 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2.5 overflow-hidden"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <div>
              <p className="font-extrabold">{t('auth.accountCreated')}</p>
              <p className="text-[11px] text-emerald-700 font-medium">{t('auth.redirectingWorkspace')}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Alert */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="px-3 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2 overflow-hidden"
          >
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Register Form */}
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            {t('auth.fullName')}
          </label>
          <div className="relative">
            <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              required
              placeholder={t('auth.fullNamePlaceholder')}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300/80 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 font-medium focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand focus:bg-white dark:focus:bg-slate-900 transition-all text-xs sm:text-sm"
            />
          </div>
        </div>

        {/* Email / Phone Switcher */}
        <div className="grid grid-cols-2 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl text-xs font-bold border border-slate-200/80 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setRegMethod('email')}
            className={`py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              regMethod === 'email'
                ? 'bg-white dark:bg-slate-800 text-brand shadow-2xs font-extrabold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Mail className="w-3.5 h-3.5" /> {t('auth.email')}
          </button>
          <button
            type="button"
            onClick={() => setRegMethod('phone')}
            className={`py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              regMethod === 'phone'
                ? 'bg-white dark:bg-slate-800 text-brand shadow-2xs font-extrabold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Phone className="w-3.5 h-3.5" /> {t('auth.phone')}
          </button>
        </div>

        {regMethod === 'email' ? (
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              {t('auth.emailAddress')}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                placeholder="name@company.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300/80 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 font-medium focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand focus:bg-white dark:focus:bg-slate-900 transition-all text-xs sm:text-sm"
              />
            </div>
          </div>
        ) : (
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              {t('auth.phoneNumber')}
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="tel"
                required
                placeholder="+855 12 345 678"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300/80 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 font-medium focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand focus:bg-white dark:focus:bg-slate-900 transition-all text-xs sm:text-sm"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              {t('auth.password')}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder={t('auth.minPasswordPlaceholder')}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300/80 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 font-medium focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand focus:bg-white dark:focus:bg-slate-900 transition-all text-xs sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              {t('auth.confirmPassword')}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder={t('auth.repeatPasswordPlaceholder')}
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300/80 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 font-medium focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand focus:bg-white dark:focus:bg-slate-900 transition-all text-xs sm:text-sm"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || success}
          className="w-full py-2.5 px-4 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-xs sm:text-sm shadow-sm shadow-brand/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
        >
          {loading ? (
            <span>{t('auth.creatingAccount')}</span>
          ) : (
            <>
              <UserPlus className="w-4 h-4" />
              <span>{t('auth.createAccount')}</span>
            </>
          )}
        </button>
      </form>

      {/* Footer Link */}
      <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400 font-medium">
        {t('auth.alreadyRegistered')}{' '}
        <Link href="/login" className="font-extrabold text-brand hover:underline">
          {t('auth.signInLink')}
        </Link>
      </div>
    </motion.div>
  );
}
