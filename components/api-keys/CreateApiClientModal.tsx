/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin API Keys view to match unique.md
 */

'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Smartphone,
  Laptop,
  Store,
  Boxes,
  Server,
  X,
  KeyRound,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { ApiClientType } from '@/lib/api/apiClients';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';

interface CreateApiClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { name: string; client_type: ApiClientType; client_key?: string }) => void;
  submitting: boolean;
}

export function CreateApiClientModal({
  isOpen,
  onClose,
  onSubmit,
  submitting,
}: CreateApiClientModalProps) {
  const { translateText } = useTranslation();
  const [name, setName] = useState('');
  const [clientType, setClientType] = useState<ApiClientType>('mobile_pos');
  const [customKey, setCustomKey] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, submitting, onClose]);

  const handleClose = () => {
    if (submitting) return;
    setName('');
    setClientType('mobile_pos');
    setCustomKey('');
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSubmit({
      name: name.trim(),
      client_type: clientType,
      client_key: customKey.trim() || undefined,
    });
  };

  const clientTypes: {
    type: ApiClientType;
    label: string;
    desc: string;
    icon: React.ReactNode;
    iconBg: string;
  }[] = [
    {
      type: 'mobile_pos',
      label: 'Flutter POS / Mobile Terminal',
      desc: 'Mobile cash register, tablet checkout, or touch register terminal',
      icon: <Store className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
      iconBg: 'bg-emerald-50 dark:bg-emerald-500/15',
    },
    {
      type: 'web',
      label: 'Web Console / Single-Page App',
      desc: 'Next.js admin portal, operations management, or web POS',
      icon: <Laptop className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
      iconBg: 'bg-blue-50 dark:bg-blue-500/15',
    },
    {
      type: 'kiosk',
      label: 'Self-Service Customer Kiosk',
      desc: 'Unattended customer ordering kiosk or digital menu terminal',
      icon: <Smartphone className="w-4 h-4 text-purple-600 dark:text-purple-400" />,
      iconBg: 'bg-purple-50 dark:bg-purple-500/15',
    },
    {
      type: 'integration',
      label: 'Third-Party ERP / Delivery Integration',
      desc: 'E-commerce webhook, Grab/Foodpanda sync, or external CRM connector',
      icon: <Boxes className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
      iconBg: 'bg-amber-50 dark:bg-amber-500/15',
    },
    {
      type: 'service',
      label: 'Backend Microservice / Daemon',
      desc: 'Server-to-server daemon, background queue worker, or telemetry agent',
      icon: <Server className="w-4 h-4 text-slate-600 dark:text-slate-300" />,
      iconBg: 'bg-slate-100 dark:bg-slate-800',
    },
  ];

  return (
    <Portal>
      <AnimatePresence>
        {isOpen && (
          <div
            onClick={handleClose}
            className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 font-sans"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#0F172A] rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-800 max-w-lg w-full overflow-hidden"
            >
              {/* Header */}
              <div className="relative overflow-hidden px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-center justify-between gap-3">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.09),transparent_60%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.16),transparent_65%)]" />
                <div className="relative flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm shadow-blue-600/25 shrink-0">
                    <KeyRound className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-slate-900 dark:text-slate-50 truncate">
                      {translateText('Register API Client Application')}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                      {translateText('Issue public client credentials and X-App-Key token')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={submitting}
                  aria-label={translateText('Close modal')}
                  className="relative p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    {translateText('Application Name *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={translateText('e.g. Flutter POS Main Register, Delivery Sync Daemon')}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    {translateText('Client Application Architecture *')}
                  </label>
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1 custom-scrollbar">
                    {clientTypes.map((item) => {
                      const isSelected = clientType === item.type;
                      return (
                        <button
                          key={item.type}
                          type="button"
                          onClick={() => setClientType(item.type)}
                          className={`w-full text-left p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
                            isSelected
                              ? 'bg-blue-50/70 dark:bg-blue-500/15 border-blue-500/50 dark:border-blue-400/50 shadow-xs'
                              : 'bg-white dark:bg-[#111827] border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                          }`}
                        >
                          <div className={`p-2 rounded-xl shrink-0 mt-0.5 ${item.iconBg}`}>
                            {item.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p
                              className={`font-extrabold text-xs ${
                                isSelected
                                  ? 'text-blue-700 dark:text-blue-300'
                                  : 'text-slate-900 dark:text-slate-50'
                              }`}
                            >
                              {translateText(item.label)}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-relaxed mt-0.5">
                              {translateText(item.desc)}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    {translateText('Custom Client Key (Optional)')}
                  </label>
                  <input
                    type="text"
                    value={customKey}
                    onChange={(e) => setCustomKey(e.target.value)}
                    placeholder={translateText('Leave empty to auto-generate 64-char cryptographic key')}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40 font-mono text-[11px] placeholder-slate-400"
                  />
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                    {translateText(
                      'If omitted, CodeBridges auto-generates a secure 64-character SHA-256 key matching the platform gateway security scheme.'
                    )}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={submitting}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {translateText('Cancel')}
                  </button>
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.98 }}
                    disabled={submitting}
                    className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs flex items-center gap-1.5 shadow-sm shadow-blue-600/25 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{translateText('Register Application')}</span>
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
