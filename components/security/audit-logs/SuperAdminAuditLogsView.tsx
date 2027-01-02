/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Audit Logs view to match unique.md with pinned layout & Dark Mode
 */

'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  Search,
  RefreshCw,
  User,
  Terminal,
  Activity,
  Copy,
  Check,
  Clock,
  Globe,
  X,
  FileEdit,
  KeyRound,
  Users,
  Download,
} from 'lucide-react';
import { getAuditLogsApi } from '@/lib/api';
import { Portal } from '@/components/ui/Portal';
import { useToast, useTranslation } from '@/components/common';

export interface AuditLogItem {
  id: number | string;
  user_id?: number | string | null;
  user_name?: string | null;
  action?: string | null;
  module?: string | null;
  ip_address?: string | null;
  payload?: any;
  created_at?: string | null;
}

function escapeCsvCell(val: unknown): string {
  let s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const TECHNICAL_KEYS = new Set(['module', 'source', 'tenant_id', 'user_name', 'status_code']);

function humanizeLabel(raw: string): string {
  return raw
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[._/-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatReadableValue(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'number') return String(val);
  if (typeof val === 'string') return val;
  if (Array.isArray(val)) {
    return val
      .map((item) => formatReadableValue(item))
      .filter(Boolean)
      .join(', ');
  }
  if (typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>)
      .filter(([k, v]) => !TECHNICAL_KEYS.has(k) && v !== null && v !== undefined && v !== '')
      .map(([k, v]) => {
        if (k === 'input' && typeof v === 'object' && v !== null) {
          return formatReadableValue(v);
        }
        const formatted = formatReadableValue(v);
        if (!formatted) return '';
        const label = k === 'is_active' ? 'Active' : humanizeLabel(k);
        return `${label}: ${formatted}`;
      })
      .filter(Boolean);
    return entries.join(' | ');
  }
  return String(val);
}

function humanizeAction(action?: string | null): string {
  const raw = (action || 'system.event').trim();
  const httpMatch = raw.match(/^(post|put|patch|delete)\s+api\/v\d+\/(.+)$/i);
  if (httpMatch) {
    const verbMap: Record<string, string> = {
      post: 'Created / Submitted',
      put: 'Updated',
      patch: 'Updated',
      delete: 'Deleted',
    };
    const verb = verbMap[httpMatch[1].toLowerCase()] || httpMatch[1].toUpperCase();
    return `${verb} (${humanizeLabel(httpMatch[2])})`;
  }
  return humanizeLabel(raw);
}

export const SuperAdminAuditLogsView: React.FC = () => {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [moduleFilter, setModuleFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPayload, setSelectedPayload] = useState<any>(null);
  const [copiedPayload, setCopiedPayload] = useState(false);

  const loadAuditLogs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getAuditLogsApi(moduleFilter);
      setLogs(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
      toast.error(translateText('Failed to load audit logs.'));
    } finally {
      setLoading(false);
    }
  }, [moduleFilter, toast, translateText]);

  useEffect(() => {
    loadAuditLogs();
  }, [loadAuditLogs]);

  useEffect(() => {
    if (!selectedPayload) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedPayload(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedPayload]);

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      if (!l) return false;
      const q = (searchQuery || '').toLowerCase().trim();
      if (!q) return true;

      const userName = String(l.user_name ?? 'System / Anonymous').toLowerCase();
      const action = String(l.action ?? '').toLowerCase();
      const ip = String(l.ip_address ?? '').toLowerCase();
      const mod = String(l.module ?? '').toLowerCase();

      return (
        userName.includes(q) ||
        action.includes(q) ||
        ip.includes(q) ||
        mod.includes(q)
      );
    });
  }, [logs, searchQuery]);

  const stats = useMemo(() => {
    let mutations = 0;
    let authEvents = 0;
    const actors = new Set<string>();
    logs.forEach((l) => {
      const act = (l.action || '').toLowerCase();
      if (
        act.includes('create') ||
        act.includes('update') ||
        act.includes('delete') ||
        act.includes('destroy') ||
        act.includes('revoke') ||
        act.includes('post') ||
        act.includes('put') ||
        act.includes('patch')
      ) {
        mutations += 1;
      }
      if (act.includes('login') || act.includes('auth') || (l.module || '').toLowerCase() === 'auth') {
        authEvents += 1;
      }
      if (l.user_name || l.user_id) {
        actors.add(String(l.user_id || l.user_name));
      }
    });
    return {
      total: logs.length,
      mutations,
      authEvents,
      uniqueActors: actors.size,
    };
  }, [logs]);

  const getActionBadgeColor = (action?: string | null) => {
    const act = (action || '').toLowerCase();
    if (act.includes('delete') || act.includes('destroy') || act.includes('revoke')) {
      return 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30';
    }
    if (act.includes('post') || act.includes('store') || act.includes('create') || act.includes('register')) {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
    }
    if (act.includes('put') || act.includes('patch') || act.includes('update') || act.includes('toggle')) {
      return 'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
    }
    if (act.includes('login') || act.includes('auth')) {
      return 'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30';
    }
    return 'bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  };

  const handleCopyPayload = (payload: any) => {
    const text = typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2);
    navigator.clipboard.writeText(text);
    setCopiedPayload(true);
    toast.success(translateText('Copied to clipboard!'));
    setTimeout(() => setCopiedPayload(false), 2000);
  };

  const handleExportCsv = () => {
    if (filteredLogs.length === 0) {
      toast.warning(translateText('No audit logs to export.'));
      return;
    }
    const headers = [
      'Date & Time',
      'User',
      'Module',
      'Action',
      'Item / Record',
      'Before (Old Values)',
      'After (New Values)',
      'Summary',
      'Service',
      'IP Address',
      'Reference ID',
    ];
    const rows = filteredLogs.map((l) => {
      const payloadObj =
        l.payload && typeof l.payload === 'object' ? (l.payload as Record<string, any>) : null;
      const rawSource =
        payloadObj?.source ||
        payloadObj?.new_values?.source ||
        (String(l.id ?? '').startsWith('ops-') ? 'operations-service' : 'auth-service');
      const readableService =
        rawSource === 'operations-service' ? 'Operations Service' : 'Auth Service';

      const rawEntityType = payloadObj?.auditable_type || payloadObj?.entity_type || '';
      const rawEntityId = payloadObj?.auditable_id ?? payloadObj?.entity_id ?? '';
      const readableEntity = rawEntityType
        ? `${humanizeLabel(String(rawEntityType))}${rawEntityId !== '' ? ` #${rawEntityId}` : ''}`
        : rawEntityId !== ''
          ? `#${rawEntityId}`
          : '—';

      const oldValuesText = formatReadableValue(payloadObj?.old_values ?? null) || '—';
      const newValuesSource =
        payloadObj?.new_values ?? payloadObj?.changes ?? payloadObj?.details ?? payloadObj;
      const newValuesText = formatReadableValue(newValuesSource) || '—';

      const readableAction = humanizeAction(l.action);
      const summaryParts = [
        readableEntity !== '—' ? readableEntity : null,
        oldValuesText !== '—' ? `From: ${oldValuesText}` : null,
        newValuesText !== '—' ? `To: ${newValuesText}` : null,
      ].filter(Boolean);
      const summary = summaryParts.length > 0 ? summaryParts.join(' — ') : readableAction;

      return [
        l.created_at || '',
        l.user_name || 'System / Anonymous',
        humanizeLabel(l.module || 'system'),
        readableAction,
        readableEntity,
        oldValuesText,
        newValuesText,
        summary,
        readableService,
        l.ip_address || '',
        l.id,
      ]
        .map(escapeCsvCell)
        .join(',');
    });
    const csv = `\uFEFF${[headers.join(','), ...rows].join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `codebridges-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`${translateText('Exported')} ${filteredLogs.length} ${translateText('audit records')}`);
  };

  const kpiCards = [
    {
      label: translateText('Total Audit Events'),
      value: stats.total.toLocaleString(),
      sub: translateText('Immutable Ledger'),
      icon: Activity,
      gradient: 'from-blue-600 to-indigo-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.22),transparent_65%)]',
      pill: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
    },
    {
      label: translateText('State Mutations'),
      value: stats.mutations.toLocaleString(),
      sub: translateText('Create / Update / Delete'),
      icon: FileEdit,
      gradient: 'from-amber-500 to-orange-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.22),transparent_65%)]',
      pill: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
    },
    {
      label: translateText('Auth & Access'),
      value: stats.authEvents.toLocaleString(),
      sub: translateText('Identity Events'),
      icon: KeyRound,
      gradient: 'from-violet-500 to-purple-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.22),transparent_65%)]',
      pill: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
    },
    {
      label: translateText('Unique Actors'),
      value: stats.uniqueActors.toLocaleString(),
      sub: translateText('Active Operators'),
      icon: Users,
      gradient: 'from-emerald-500 to-teal-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_65%)]',
      pill: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    },
  ];

  return (
    <div className="flex flex-col gap-3 w-full font-sans md:h-[calc(100vh-5.5rem)] md:overflow-hidden pb-4 md:pb-0">
      {/* Pinned Top Section: Executive Header + KPIs + Filter Bar */}
      <div className="shrink-0 space-y-3">
        {/* Compact Executive Header */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="relative overflow-hidden bg-white dark:bg-[#111827] px-5 py-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-3"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.07),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_60%)]" />
          <div className="relative flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/25">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
                  {translateText('Audit Logs')}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-extrabold uppercase">
                  <Activity className="w-3 h-3" />
                  <span>{translateText('Security Governance')}</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-relaxed">
                {translateText(
                  'Cryptographically sealed, immutable ledger of administrative state changes, privilege escalations, and system actions'
                )}
              </p>
            </div>
          </div>

          <div className="relative flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3.5 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>{translateText('Export CSV')}</span>
            </button>

            <button
              type="button"
              onClick={loadAuditLogs}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-blue-600/25 transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{translateText('Refresh Audit Trail')}</span>
            </button>
          </div>
        </motion.div>

        {/* 4 Sleek Compact Animated KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {kpiCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, delay: idx * 0.04 }}
                whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
                className="group relative overflow-hidden px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] transition-shadow select-none"
              >
                <div className={`pointer-events-none absolute inset-0 ${card.glow}`} />
                <div className="relative flex items-center justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                      {card.label}
                    </span>
                    <div className="mt-0.5 flex items-baseline gap-2 flex-wrap">
                      <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 font-mono tabular-nums tracking-tight leading-none">
                        {card.value}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold truncate ${card.pill}`}>
                        {card.sub}
                      </span>
                    </div>
                  </div>
                  <div
                    className={`w-8 h-8 rounded-xl bg-gradient-to-br ${card.gradient} text-white flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#111827] px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex gap-1 overflow-x-auto bg-slate-100 dark:bg-slate-800/90 p-1 rounded-xl">
            {['all', 'sales', 'inventory', 'shifts', 'auth', 'tenants', 'catalog'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModuleFilter(m)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all whitespace-nowrap cursor-pointer ${
                  moduleFilter === m
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {translateText(m)}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={translateText('Search user, action, IP, or module...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Independently Scrollable Audit Logs Table */}
      <div className="flex-1 min-h-0 bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col">
        <div className="flex-1 min-h-0 overflow-auto custom-scrollbar">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 font-extrabold uppercase tracking-wider border-b border-slate-200/80 dark:border-slate-800 text-[10px] whitespace-nowrap">
              <tr>
                <th className="py-3 px-4">{translateText('Timestamp')}</th>
                <th className="py-3 px-4">{translateText('User')}</th>
                <th className="py-3 px-4">{translateText('Action')}</th>
                <th className="py-3 px-4">{translateText('Module')}</th>
                <th className="py-3 px-4">{translateText('IP Address')}</th>
                <th className="py-3 px-4 text-right">{translateText('State Payload')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-slate-500 dark:text-slate-400">
                    <div className="w-5 h-5 border-2 border-blue-600 dark:border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    <span className="font-bold text-xs">
                      {translateText('Fetching security audit logs...')}
                    </span>
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-slate-400 dark:text-slate-500 font-semibold">
                    {translateText('No audit trail events recorded matching current filters.')}
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const hasPayload =
                    log.payload &&
                    (typeof log.payload === 'object'
                      ? Object.keys(log.payload).length > 0
                      : Boolean(log.payload));

                  return (
                    <tr
                      key={log.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/45 transition-colors"
                    >
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-mono text-[11px] whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>
                            {log.created_at ? new Date(log.created_at).toLocaleString() : '—'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-50">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shrink-0">
                            <User className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                          </div>
                          <span
                            className="truncate max-w-[160px]"
                            title={log.user_name || translateText('System / Anonymous')}
                          >
                            {log.user_name || translateText('System / Anonymous')}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border ${getActionBadgeColor(
                            log.action
                          )}`}
                        >
                          {log.action || 'system.event'}
                        </span>
                      </td>
                      <td className="py-3 px-4 uppercase font-bold text-[10px]">
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300">
                          {log.module || 'system'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400 text-[11px] whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Globe className="w-3 h-3 text-slate-400" />
                          <span>{log.ip_address || '—'}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {hasPayload ? (
                          <button
                            type="button"
                            onClick={() => setSelectedPayload(log.payload)}
                            className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-600 text-blue-700 dark:text-blue-300 hover:text-white font-bold text-[10px] transition-colors cursor-pointer"
                          >
                            {translateText('Inspect Payload')}
                          </button>
                        ) : (
                          <span className="text-slate-300 dark:text-slate-600 text-[10px]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Frosted Payload Inspection Modal */}
      <Portal>
        <AnimatePresence>
          {selectedPayload && (
            <div
              onClick={() => setSelectedPayload(null)}
              className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 font-sans"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ type: 'spring', damping: 26, stiffness: 320 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-xl bg-white dark:bg-[#0F172A] rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden"
              >
                <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm shadow-blue-600/25">
                      <Terminal className="w-4 h-4" />
                    </div>
                    <h3 className="font-black text-sm text-slate-900 dark:text-slate-50">
                      {translateText('Audit Payload Inspection')}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyPayload(selectedPayload)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedPayload ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {translateText('Copied!')}
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{translateText('Copy JSON')}</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPayload(null)}
                      aria-label={translateText('Close Inspector')}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <pre className="p-4 bg-slate-950 rounded-xl overflow-x-auto text-[11px] font-mono text-emerald-400 border border-slate-800 max-h-96 custom-scrollbar">
                    {typeof selectedPayload === 'string'
                      ? selectedPayload
                      : JSON.stringify(selectedPayload, null, 2)}
                  </pre>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setSelectedPayload(null)}
                      className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold text-xs text-slate-700 dark:text-slate-200 rounded-xl cursor-pointer transition-colors"
                    >
                      {translateText('Close Inspector')}
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </Portal>
    </div>
  );
};
