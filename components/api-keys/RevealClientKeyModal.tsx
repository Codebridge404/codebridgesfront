/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin API Keys view to match unique.md
 */

'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Copy, Check, X, ShieldCheck } from 'lucide-react';
import { ApiClientItem } from '@/lib/api/apiClients';
import { Portal } from '@/components/ui/Portal';
import { useTranslation, useToast } from '@/components/common';

interface RevealClientKeyModalProps {
  client: ApiClientItem | null;
  onClose: () => void;
}

export function RevealClientKeyModal({ client, onClose }: RevealClientKeyModalProps) {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const [snippetTab, setSnippetTab] = useState<'curl' | 'dart' | 'ts'>('curl');

  useEffect(() => {
    if (!client) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [client, onClose]);

  const handleCopy = () => {
    if (!client) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(client.client_key);
      setCopied(true);
      toast.success(translateText('Copied to clipboard!'));
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const curlSnippet = client
    ? `curl -X GET "https://api.codebridges.io/api/v1/pos-bff/bootstrap?outlet_id=1" \\
  -H "X-App-Key: ${client.client_key}" \\
  -H "Authorization: Bearer <your_access_token>"`
    : '';

  const dartSnippet = client
    ? `final response = await http.get(
  Uri.parse('https://api.codebridges.io/api/v1/pos-bff/bootstrap?outlet_id=1'),
  headers: {
    'X-App-Key': '${client.client_key}',
    'Authorization': 'Bearer $accessToken',
    'Accept': 'application/json',
  },
);`
    : '';

  const tsSnippet = client
    ? `import axios from 'axios';

const api = axios.create({
  baseURL: 'https://api.codebridges.io/api/v1',
  headers: {
    'X-App-Key': '${client.client_key}',
    'Authorization': \`Bearer \${accessToken}\`,
  },
});`
    : '';

  return (
    <Portal>
      <AnimatePresence>
        {client && (
          <div
            onClick={onClose}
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
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.09),transparent_60%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.16),transparent_65%)]" />
                <div className="relative flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm shadow-emerald-600/25 shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-slate-900 dark:text-slate-50 truncate">
                      {translateText('Client Credentials Issued')}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                      {client.name}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={translateText('Close modal')}
                  className="relative p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4 text-xs">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    {translateText('Public App Key')} (<code>X-App-Key</code>)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      readOnly
                      value={client.client_key}
                      className="w-full pl-3.5 pr-24 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/80 font-mono text-xs font-bold text-slate-900 dark:text-slate-100 select-all focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="absolute right-1.5 top-1.5 px-3 py-1 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-lg border border-slate-200/80 dark:border-slate-700 shadow-2xs flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copied ? translateText('Copied') : translateText('Copy')}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {translateText('Integration Code Snippets')}
                    </span>
                    <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/90 p-0.5 rounded-lg text-[10px] font-bold border border-slate-200/70 dark:border-slate-700/70">
                      <button
                        type="button"
                        onClick={() => setSnippetTab('curl')}
                        className={`px-2 py-0.5 rounded-md cursor-pointer transition-colors ${
                          snippetTab === 'curl'
                            ? 'bg-white dark:bg-slate-900 shadow-2xs text-slate-900 dark:text-slate-50'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        cURL
                      </button>
                      <button
                        type="button"
                        onClick={() => setSnippetTab('dart')}
                        className={`px-2 py-0.5 rounded-md cursor-pointer transition-colors ${
                          snippetTab === 'dart'
                            ? 'bg-white dark:bg-slate-900 shadow-2xs text-slate-900 dark:text-slate-50'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        Flutter / Dart
                      </button>
                      <button
                        type="button"
                        onClick={() => setSnippetTab('ts')}
                        className={`px-2 py-0.5 rounded-md cursor-pointer transition-colors ${
                          snippetTab === 'ts'
                            ? 'bg-white dark:bg-slate-900 shadow-2xs text-slate-900 dark:text-slate-50'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        TypeScript
                      </button>
                    </div>
                  </div>

                  <pre className="font-mono text-[11px] bg-slate-950 text-slate-200 border border-slate-800 p-3.5 rounded-xl overflow-x-auto max-h-44 leading-relaxed custom-scrollbar">
                    {snippetTab === 'curl'
                      ? curlSnippet
                      : snippetTab === 'dart'
                        ? dartSnippet
                        : tsSnippet}
                  </pre>
                </div>

                <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-end">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={onClose}
                    className="px-5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs shadow-sm shadow-blue-600/25 transition-colors cursor-pointer"
                  >
                    {translateText('Done')}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
