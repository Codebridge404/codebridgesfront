/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign API Traffic & Telemetry tab and RequestLogDetailModal to match unique.md
 */

'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Clock,
  Globe,
  Terminal,
  Server,
  AlertCircle,
  AlertTriangle,
  Copy,
  Check,
  Code2,
  Layers,
  Activity,
} from 'lucide-react';
import { ApiRequestLogItem } from '@/lib/api';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';

interface RequestLogDetailModalProps {
  log: ApiRequestLogItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export function RequestLogDetailModal({
  log,
  isOpen,
  onClose,
}: RequestLogDetailModalProps) {
  const { translateText } = useTranslation();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'payload' | 'params' | 'metadata'>('payload');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const getMethodBadgeClass = (m: string) => {
    switch (m.toUpperCase()) {
      case 'GET':
        return 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-500/30';
      case 'POST':
        return 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30';
      case 'PUT':
      case 'PATCH':
        return 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-500/30';
      case 'DELETE':
        return 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-500/30';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700';
    }
  };

  const getStatusBadgeClass = (code: number) => {
    if (code >= 200 && code < 300) {
      return 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30';
    }
    if (code >= 300 && code < 400) {
      return 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-500/30';
    }
    if (code >= 400 && code < 500) {
      return 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-500/30';
    }
    return 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-500/30';
  };

  const isSlow = log ? log.duration_ms >= 500 : false;

  return (
    <Portal>
      <AnimatePresence>
        {isOpen && log && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={translateText('Request Forensic Inspector')}
              className="relative w-full max-w-3xl max-h-[90vh] bg-white dark:bg-[#111827] rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-800 flex flex-col overflow-hidden"
            >
              {/* Executive Header with Gradient Icon Badge */}
              <div className="flex items-center justify-between gap-4 px-6 py-4.5 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm shadow-blue-500/25 shrink-0">
                    <Activity className="w-5 h-5" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black tracking-wider uppercase border ${getMethodBadgeClass(
                          log.method
                        )}`}
                      >
                        {log.method}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black font-mono tabular-nums border ${getStatusBadgeClass(
                          log.status_code
                        )}`}
                      >
                        {log.status_code}
                      </span>
                      <h3 className="text-sm font-black text-slate-900 dark:text-slate-50 font-mono truncate">
                        {log.path}
                      </h3>
                    </div>
                    {log.route_name && (
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5 truncate">
                        {translateText('Route')}: {log.route_name}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label={translateText('Close')}
                  title={translateText('Close')}
                  className="p-2 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Quick Metrics Ribbon */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-6 py-3.5 bg-slate-50/80 dark:bg-slate-900/40 border-b border-slate-200/80 dark:border-slate-800 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Clock
                    className={`w-4 h-4 shrink-0 ${
                      isSlow
                        ? 'text-amber-500 dark:text-amber-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                      {translateText('Latency')}
                    </p>
                    <p
                      className={`font-mono font-bold tabular-nums inline-flex items-center gap-1 ${
                        isSlow
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {log.duration_ms} ms
                      {isSlow && (
                        <AlertTriangle
                          className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400"
                          aria-label={translateText('Slow request')}
                        />
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 min-w-0">
                  <Globe className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                      {translateText('IP Address')}
                    </p>
                    <p className="font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {log.ip_address}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 min-w-0">
                  <Server className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                      {translateText('Service / Env')}
                    </p>
                    <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {log.service_name || 'auth-service'} ({log.environment || 'local'})
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 min-w-0">
                  <Terminal className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                      {translateText('User / Client')}
                    </p>
                    <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {log.user_name ||
                        (log.user_id
                          ? `${translateText('User')} #${log.user_id}`
                          : translateText('Anonymous / Guest'))}
                    </p>
                  </div>
                </div>
              </div>

              {/* Error Banner if Present */}
              {log.error_message && (
                <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200/80 dark:border-rose-500/30 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-black text-rose-900 dark:text-rose-200">
                      {log.error_code || translateText('API Error')}: {log.error_message}
                    </p>
                  </div>
                </div>
              )}

              {/* Studio Navigation Tabs */}
              <div className="flex items-center gap-4 px-6 pt-4 border-b border-slate-200/80 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveTab('payload')}
                  className={`flex items-center gap-2 pb-2.5 text-xs font-bold transition-colors border-b-2 cursor-pointer ${
                    activeTab === 'payload'
                      ? 'border-brand text-brand dark:text-blue-400'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Code2 className="w-4 h-4" />
                  {translateText('Request Payload / Body')}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('params')}
                  className={`flex items-center gap-2 pb-2.5 text-xs font-bold transition-colors border-b-2 cursor-pointer ${
                    activeTab === 'params'
                      ? 'border-brand text-brand dark:text-blue-400'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  {translateText('Query & Route Parameters')}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('metadata')}
                  className={`flex items-center gap-2 pb-2.5 text-xs font-bold transition-colors border-b-2 cursor-pointer ${
                    activeTab === 'metadata'
                      ? 'border-brand text-brand dark:text-blue-400'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Terminal className="w-4 h-4" />
                  {translateText('Forensic Metadata')}
                </button>
              </div>

              {/* Body Content */}
              <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-4">
                {activeTab === 'payload' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {translateText('Sanitized Request Body')}
                      </span>
                      {log.request_data && Object.keys(log.request_data).length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(JSON.stringify(log.request_data, null, 2), 'body')
                          }
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          {copiedKey === 'body' ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              {translateText('Copied')}
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              {translateText('Copy JSON')}
                            </>
                          )}
                        </button>
                      )}
                    </div>
                    {log.request_data && Object.keys(log.request_data).length > 0 ? (
                      <pre className="p-4 rounded-2xl bg-slate-900 dark:bg-slate-950 text-slate-100 border border-slate-800 font-mono text-[10px] leading-relaxed overflow-x-auto">
                        {JSON.stringify(log.request_data, null, 2)}
                      </pre>
                    ) : (
                      <div className="p-6 text-center rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                        {translateText(
                          'No body payload recorded for this request (GET or empty payload).'
                        )}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'params' && (
                  <div className="space-y-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-2">
                        {translateText('Query Parameters')}
                      </span>
                      {log.query_params && Object.keys(log.query_params).length > 0 ? (
                        <pre className="p-4 rounded-2xl bg-slate-900 dark:bg-slate-950 text-slate-100 border border-slate-800 font-mono text-[10px] overflow-x-auto">
                          {JSON.stringify(log.query_params, null, 2)}
                        </pre>
                      ) : (
                        <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                          {translateText('No query parameters.')}
                        </p>
                      )}
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-2">
                        {translateText('Route Parameters')}
                      </span>
                      {log.route_params && Object.keys(log.route_params).length > 0 ? (
                        <pre className="p-4 rounded-2xl bg-slate-900 dark:bg-slate-950 text-slate-100 border border-slate-800 font-mono text-[10px] overflow-x-auto">
                          {JSON.stringify(log.route_params, null, 2)}
                        </pre>
                      ) : (
                        <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                          {translateText('No route parameters.')}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'metadata' && (
                  <div className="space-y-3">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 space-y-2.5 text-xs">
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">
                          {translateText('Request ID')}:
                        </span>
                        <span className="font-mono text-slate-900 dark:text-slate-100 font-bold select-all text-right">
                          {log.request_id}
                        </span>
                      </div>
                      {log.trace_id && (
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-500 dark:text-slate-400">
                            {translateText('Trace ID')}:
                          </span>
                          <span className="font-mono text-slate-900 dark:text-slate-100 select-all text-right">
                            {log.trace_id}
                          </span>
                        </div>
                      )}
                      {log.span_id && (
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-500 dark:text-slate-400">
                            {translateText('Span ID')}:
                          </span>
                          <span className="font-mono text-slate-900 dark:text-slate-100 select-all text-right">
                            {log.span_id}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-500 dark:text-slate-400">
                          {translateText('Timestamp')}:
                        </span>
                        <span className="text-slate-900 dark:text-slate-100 tabular-nums text-right">
                          {new Date(log.created_at).toLocaleString()}
                        </span>
                      </div>
                      {log.tenant_id && (
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-500 dark:text-slate-400">
                            {translateText('Tenant ID')}:
                          </span>
                          <span className="font-mono text-slate-900 dark:text-slate-100 text-right">
                            {translateText('Tenant')} #{log.tenant_id}
                          </span>
                        </div>
                      )}
                      {log.user_agent && (
                        <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800">
                          <span className="text-slate-500 dark:text-slate-400 block mb-1.5">
                            {translateText('User Agent')}:
                          </span>
                          <p className="font-mono text-[10px] text-slate-700 dark:text-slate-300 bg-white dark:bg-[#111827] p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 break-all">
                            {log.user_agent}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end px-6 py-3.5 bg-slate-50/70 dark:bg-slate-900/60 border-t border-slate-200/80 dark:border-slate-800">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-all cursor-pointer"
                >
                  {translateText('Close Inspector')}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
