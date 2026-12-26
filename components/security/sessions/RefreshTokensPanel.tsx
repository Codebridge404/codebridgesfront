/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Active Sessions & Refresh Tokens to match unique.md
 */

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { KeyRound, RefreshCw, Ban, ShieldAlert, CheckCircle2, Clock, Layers } from 'lucide-react';
import {
  RefreshTokenItem,
  RefreshTokenStats,
  getRefreshTokenStatsApi,
  getRefreshTokensApi,
  revokeRefreshTokenApi,
} from '@/lib/api/refreshTokens';
import { useToast, useTranslation } from '@/components/common';

export function RefreshTokensPanel() {
  const toast = useToast();
  const { translateText } = useTranslation();
  const [stats, setStats] = useState<RefreshTokenStats | null>(null);
  const [tokens, setTokens] = useState<RefreshTokenItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [revokingId, setRevokingId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [statsRes, listRes] = await Promise.all([
        getRefreshTokenStatsApi().catch(() => null),
        getRefreshTokensApi({ status: statusFilter, per_page: 25 }),
      ]);
      if (statsRes?.data) setStats(statsRes.data);
      setTokens(Array.isArray(listRes?.data) ? listRes.data : []);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : undefined;
      toast.error(message || translateText('Failed to load refresh tokens.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast, translateText]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRevoke = async (token: RefreshTokenItem) => {
    try {
      setRevokingId(token.id);
      await revokeRefreshTokenApi(token.id);
      toast.success(`${translateText('Refresh token')} #${token.id} ${translateText('and its family revoked.')}`);
      await loadData();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : undefined;
      toast.error(message || translateText('Failed to revoke refresh token.'));
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <div className="space-y-3 w-full">
      {/* 4 Sleek Compact Animated KPI Cards (~76px tall) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.28)] transition-shadow flex items-center justify-between gap-2.5 select-none"
        >
          <div className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full bg-brand/15 dark:bg-brand/20 blur-2xl" />
          <div className="relative min-w-0">
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
              {translateText('Total Tokens')}
            </p>
            <p className="text-lg font-black text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
              {loading && !stats ? '...' : stats?.total_tokens ?? 0}
            </p>
            <p className="text-[10px] font-semibold text-brand dark:text-blue-400 mt-0.5">
              {translateText('All Issued')}
            </p>
          </div>
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-brand to-blue-700 text-white shadow-sm shadow-brand/25 flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -3 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.28)] transition-shadow flex items-center justify-between gap-2.5 select-none"
        >
          <div className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full bg-emerald-500/15 dark:bg-emerald-500/20 blur-2xl" />
          <div className="relative min-w-0">
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
              {translateText('Active')}
            </p>
            <p className="text-lg font-black text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
              {loading && !stats ? '...' : stats?.active_tokens ?? 0}
            </p>
            <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {translateText('Valid Families')}
            </p>
          </div>
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-500/25 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -3 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.28)] transition-shadow flex items-center justify-between gap-2.5 select-none"
        >
          <div className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full bg-sky-500/15 dark:bg-sky-500/20 blur-2xl" />
          <div className="relative min-w-0">
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
              {translateText('Rotated')}
            </p>
            <p className="text-lg font-black text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
              {loading && !stats ? '...' : stats?.rotated_tokens ?? 0}
            </p>
            <p className="text-[10px] font-semibold text-sky-600 dark:text-sky-400 mt-0.5">
              {translateText('Consumed')}
            </p>
          </div>
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 to-cyan-600 text-white shadow-sm shadow-sky-500/25 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -3 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="relative overflow-hidden px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.28)] transition-shadow flex items-center justify-between gap-2.5 select-none"
        >
          <div className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full bg-rose-500/15 dark:bg-rose-500/20 blur-2xl" />
          <div className="relative min-w-0">
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
              {translateText('Revoked')}
            </p>
            <p className="text-lg font-black text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
              {loading && !stats ? '...' : stats?.revoked_tokens ?? 0}
            </p>
            <p className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 mt-0.5">
              {translateText('Invalidated')}
            </p>
          </div>
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-rose-700 text-white shadow-sm shadow-rose-500/25 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-4 h-4" />
          </div>
        </motion.div>
      </div>

      {/* Filter Header + Refresh Token Lineage Table */}
      <div className="bg-white dark:bg-slate-900/85 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand to-blue-700 text-white shadow-sm shadow-brand/20 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {translateText('Rotating Refresh Token Lineage')}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {translateText('Inspect token families, rotation history, and force-revoke compromised chains.')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['all', 'active', 'rotated', 'revoked'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer transition-all ${
                  statusFilter === st
                    ? 'bg-brand text-white shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/60'
                }`}
              >
                {translateText(st)}
              </button>
            ))}
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={loadData}
              disabled={loading}
              className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer transition-colors disabled:opacity-50"
              title={translateText('Refresh')}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-brand dark:text-blue-400' : ''}`} />
            </motion.button>
          </div>
        </div>

        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[10px] font-black tracking-wider">
                <th className="px-4 py-3 whitespace-nowrap">{translateText('User / Device')}</th>
                <th className="px-4 py-3 whitespace-nowrap">{translateText('Token Family')}</th>
                <th className="px-4 py-3 whitespace-nowrap">{translateText('Status')}</th>
                <th className="px-4 py-3 whitespace-nowrap">{translateText('Expires')}</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">{translateText('Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-slate-400 dark:text-slate-500">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto text-brand dark:text-blue-400 mb-2" />
                    <p className="font-bold text-xs">{translateText('Loading refresh tokens...')}</p>
                  </td>
                </tr>
              ) : tokens.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-slate-400 dark:text-slate-500">
                    <KeyRound className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                    <p className="font-bold text-xs text-slate-600 dark:text-slate-300">
                      {translateText('No refresh tokens found for this filter.')}
                    </p>
                  </td>
                </tr>
              ) : (
                tokens.map((t) => {
                  const isRevoked = Boolean(t.revoked_at) || t.status === 'revoked';
                  const isUsed = Boolean(t.used_at) || t.status === 'rotated';
                  return (
                    <tr
                      key={t.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {t.session?.user?.name || `${translateText('Session')} #${t.session_id}`}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t.session?.device_name || translateText('Web Browser')} · {t.session?.ip_address || '—'}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                        {t.token_family ? `${t.token_family.slice(0, 12)}…` : `#${t.id}`}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {isRevoked ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 text-[10px] font-bold">
                            <ShieldAlert className="w-3 h-3" /> {translateText('Revoked')}
                          </span>
                        ) : isUsed ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30 text-[10px] font-bold">
                            <Clock className="w-3 h-3" /> {translateText('Rotated')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" /> {translateText('Active')}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {t.expires_at ? new Date(t.expires_at).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {!isRevoked && (
                          <button
                            type="button"
                            disabled={revokingId === t.id}
                            onClick={() => handleRevoke(t)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 font-bold text-[11px] cursor-pointer transition-colors disabled:opacity-50"
                          >
                            <Ban className="w-3 h-3" />
                            <span>{translateText('Revoke')}</span>
                          </button>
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
    </div>
  );
}
