/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Notification Providers Studio & Modals to match unique.md
 */

'use client';

import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  Send,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Radio,
  Terminal,
} from 'lucide-react';
import {
  NotificationProviderItem,
  testNotificationProviderApi,
  TestNotificationProviderResponse,
} from '@/lib/api/notificationProviders';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';

interface TestNotificationProviderModalProps {
  provider: NotificationProviderItem | null;
  isOpen: boolean;
  onClose: () => void;
  onTestComplete?: () => void;
}

export function TestNotificationProviderModal({
  provider,
  isOpen,
  onClose,
  onTestComplete,
}: TestNotificationProviderModalProps) {
  const { translateText } = useTranslation();
  const [recipient, setRecipient] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TestNotificationProviderResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Reset probe state when opening for a new provider
  useEffect(() => {
    if (isOpen) {
      setRecipient('');
      setMessage('');
      setResult(null);
      setError(null);
    }
  }, [isOpen, provider?.id]);

  // Escape-key close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading, onClose]);

  const handleTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provider) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await testNotificationProviderApi(provider.id, {
        recipient: recipient.trim() || undefined,
        message: message.trim() || undefined,
      });
      setResult(res);
      onTestComplete?.();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } }; message?: string };
      setError(
        apiErr?.response?.data?.message ||
          apiErr?.message ||
          translateText('Failed to perform connectivity handshake probe.')
      );
    } finally {
      setLoading(false);
    }
  };

  const getRecipientPlaceholder = () => {
    switch (provider?.channel) {
      case 'telegram':
        return 'Telegram Chat ID (e.g. -100123456789 or @channel)';
      case 'email':
        return 'Recipient Email (e.g. devops@company.com)';
      case 'sms':
        return 'E.164 Phone Number (e.g. +85512345678)';
      case 'slack':
      case 'webhook':
        return 'Optional override webhook target or channel';
      default:
        return 'Target endpoint or recipient handle';
    }
  };

  return (
    <Portal>
      <AnimatePresence>
        {isOpen && provider && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => {
              if (e.target === e.currentTarget && !loading) {
                onClose();
              }
            }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] font-sans"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full border border-slate-200/90 dark:border-slate-700/70 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Executive Header */}
              <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/90">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] shadow-sm shadow-blue-600/25 flex items-center justify-center text-white shrink-0">
                    <Radio className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-slate-50 tracking-tight">
                      {translateText('Test Connection Handshake')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                      {translateText(
                        'Dispatch a simulated probe to verify provider credentials and reachability.'
                      )}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  disabled={loading}
                  type="button"
                  aria-label={translateText('Close modal')}
                  className="w-8 h-8 rounded-full hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Content */}
              <form onSubmit={handleTest} className="p-6 space-y-4 overflow-y-auto flex-1">
                {/* Provider Summary Badge */}
                <div className="p-3.5 bg-slate-50/90 dark:bg-slate-800/60 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-800 dark:text-slate-100 truncate">
                      {provider.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      {translateText('Channel')}:{' '}
                      <span className="font-bold uppercase text-[#2563EB] dark:text-blue-400">
                        {provider.channel}
                      </span>{' '}
                      ({provider.provider})
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 border ${
                      provider.is_enabled
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30'
                        : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-500/30'
                    }`}
                  >
                    {provider.is_enabled ? translateText('Active') : translateText('Disabled')}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-200 mb-1.5">
                    {translateText('Test Target / Recipient (Optional)')}
                  </label>
                  <input
                    type="text"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder={translateText(getRecipientPlaceholder())}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                    {translateText(
                      'Leave blank to test using configured default target or channel probe.'
                    )}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-200 mb-1.5">
                    {translateText('Probe Message Content (Optional)')}
                  </label>
                  <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={translateText('Test connection probe from CodeBridges Engine')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                  />
                </div>

                {/* Result or Error Display */}
                {error && (
                  <div className="p-4 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-2xl flex items-start gap-3 text-rose-700 dark:text-rose-300 text-xs">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">{translateText('Handshake Probe Failed')}</p>
                      <p className="mt-0.5 opacity-90">{error}</p>
                    </div>
                  </div>
                )}

                {result && (
                  <div className="p-4 bg-emerald-50/80 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl space-y-2">
                    <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>{result.message}</span>
                    </div>
                    {result.data?.probe_result && (
                      <div className="p-3 bg-white dark:bg-slate-950/70 rounded-xl border border-emerald-100 dark:border-emerald-500/20 text-[11px] font-mono text-slate-700 dark:text-slate-200 space-y-1">
                        <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold mb-1">
                          <Terminal className="w-3.5 h-3.5" />
                          <span>{translateText('Telemetry Diagnostics')}</span>
                        </div>
                        <p>
                          <span className="text-slate-400 dark:text-slate-500">
                            {translateText('Status')}:
                          </span>{' '}
                          {result.data.probe_result.status}
                        </p>
                        <p>
                          <span className="text-slate-400 dark:text-slate-500">
                            {translateText('Target')}:
                          </span>{' '}
                          {result.data.probe_result.target}
                        </p>
                        <p>
                          <span className="text-slate-400 dark:text-slate-500">
                            {translateText('Detail')}:
                          </span>{' '}
                          {result.data.probe_result.detail}
                        </p>
                        <p>
                          <span className="text-slate-400 dark:text-slate-500">
                            {translateText('Timestamp')}:
                          </span>{' '}
                          {result.data.tested_at}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={loading}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {translateText('Close')}
                  </button>
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.98 }}
                    disabled={loading}
                    className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-black shadow-sm shadow-blue-600/20 flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{translateText('Probing Handshake...')}</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>{translateText('Send Diagnostic Probe')}</span>
                      </>
                    )}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
