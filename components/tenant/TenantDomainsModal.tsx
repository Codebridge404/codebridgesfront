/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Tenant Action modals to match unique.md with Dark Mode & EN/KM
 */

'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Globe,
  X,
  Plus,
  Copy,
  Check,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  Trash2,
  Loader2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation, useToast, useConfirm } from '@/components/common';
import {
  TenantCustomDomainRow,
  getSuperAdminTenantDomainsApi,
  addSuperAdminTenantDomainApi,
  verifySuperAdminTenantDomainApi,
  deleteSuperAdminTenantDomainApi,
} from '@/lib/api/superAdminSuite';
import { Tenant } from './types';

interface TenantDomainsModalProps {
  tenant: Tenant | null;
  isOpen: boolean;
  onClose: () => void;
}

const CNAME_TARGET = 'cname.codebridges.cloud';

function getSslBadgeStyle(status: string): string {
  const normalized = status.toLowerCase();
  if (normalized === 'active' || normalized === 'issued') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
  }
  if (normalized === 'provisioning' || normalized === 'pending') {
    return 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
  }
  if (normalized === 'expiring' || normalized === 'expired' || normalized === 'failed') {
    return 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
}

export function TenantDomainsModal({
  tenant,
  isOpen,
  onClose,
}: TenantDomainsModalProps) {
  const { translateText } = useTranslation();
  const toast = useToast();
  const confirm = useConfirm();

  const [domains, setDomains] = useState<TenantCustomDomainRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [newDomain, setNewDomain] = useState('');
  const [adding, setAdding] = useState(false);
  const [formError, setFormError] = useState('');
  const [verifyingId, setVerifyingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadDomains = useCallback(async () => {
    if (!tenant) return;
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setLoadError('');
    try {
      const res = await getSuperAdminTenantDomainsApi(tenant.id);
      if (!mountedRef.current || reqId !== requestIdRef.current) return;
      setDomains(Array.isArray(res?.data) ? res.data : []);
    } catch (err: unknown) {
      if (!mountedRef.current || reqId !== requestIdRef.current) return;
      setDomains([]);
      setLoadError(
        err instanceof Error
          ? err.message
          : translateText('Failed to load custom domains.')
      );
    } finally {
      if (mountedRef.current && reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [tenant, translateText]);

  useEffect(() => {
    if (isOpen && tenant) {
      setNewDomain('');
      setFormError('');
      setCopiedKey(null);
      loadDomains();
    }
  }, [isOpen, tenant, loadDomains]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.success(translateText('Copied to clipboard.'));
      setTimeout(() => {
        if (mountedRef.current) {
          setCopiedKey((prev) => (prev === key ? null : prev));
        }
      }, 2000);
    } catch {
      toast.error(translateText('Unable to copy value.'));
    }
  };

  const handleAddDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant || adding) return;

    const normalized = newDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');
    if (
      !normalized ||
      !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(
        normalized
      )
    ) {
      setFormError(translateText('Please enter a valid domain name (e.g. pos.example.com).'));
      return;
    }

    setAdding(true);
    setFormError('');
    try {
      const res = (await addSuperAdminTenantDomainApi(tenant.id, normalized)) as {
        message?: string;
      } | null;
      toast.success(res?.message || translateText('Custom domain added.'));
      setNewDomain('');
      await loadDomains();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : translateText('Failed to add custom domain.');
      setFormError(msg);
      toast.error(msg);
    } finally {
      if (mountedRef.current) setAdding(false);
    }
  };

  const handleVerifyDns = async (row: TenantCustomDomainRow) => {
    if (!tenant || verifyingId !== null) return;
    setVerifyingId(row.id);
    try {
      const res = (await verifySuperAdminTenantDomainApi(tenant.id, row.id)) as {
        message?: string;
        data?: { verified?: boolean; dns_verified_at?: string | null };
      } | null;
      toast.success(res?.message || translateText('DNS verification check completed.'));
      await loadDomains();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : translateText('DNS verification failed.')
      );
    } finally {
      if (mountedRef.current) setVerifyingId(null);
    }
  };

  const handleDelete = async (row: TenantCustomDomainRow) => {
    if (!tenant || deletingId !== null) return;
    const confirmed = await confirm({
      title: translateText('Delete Custom Domain'),
      description: `${translateText('Remove domain binding and SSL mapping for')} "${row.domain}"?`,
      variant: 'danger',
      confirmText: translateText('Delete Domain'),
      cancelText: translateText('Cancel'),
      details: [
        { label: translateText('Organization'), value: tenant.name },
        { label: translateText('Domain'), value: row.domain },
      ],
    });
    if (!confirmed) return;

    setDeletingId(row.id);
    try {
      const res = (await deleteSuperAdminTenantDomainApi(tenant.id, row.id)) as {
        message?: string;
      } | null;
      toast.success(res?.message || translateText('Custom domain removed.'));
      await loadDomains();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : translateText('Failed to delete custom domain.')
      );
    } finally {
      if (mountedRef.current) setDeletingId(null);
    }
  };

  return (
    <Portal>
      <AnimatePresence>
        {isOpen && tenant && (
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] font-sans"
            onClick={onClose}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-[#0F172A] rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-800 w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden"
            >
              {/* Executive Header */}
              <div className="relative overflow-hidden px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 bg-white dark:bg-[#111827] shrink-0">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(14,165,233,0.09),transparent_60%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.15),transparent_65%)]" />
                <div className="relative flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-500/25 flex items-center justify-center shrink-0">
                    <Globe className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-50 truncate">
                      {translateText('Custom Domains & SSL Certificates')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
                      {tenant.name} · {tenant.slug}
                    </p>
                  </div>
                </div>
                <div className="relative flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={loadDomains}
                    disabled={loading}
                    aria-label={translateText('Refresh domains')}
                    className="p-1.5 rounded-xl text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/15 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label={translateText('Close modal')}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="p-5 overflow-y-auto space-y-4 text-xs flex-1 min-h-0">
                {/* Add Domain Form */}
                <form
                  onSubmit={handleAddDomain}
                  className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-[#111827] border border-slate-200/70 dark:border-slate-800 space-y-2.5"
                >
                  <label
                    htmlFor="new-custom-domain"
                    className="block text-xs font-bold text-slate-800 dark:text-slate-100"
                  >
                    {translateText('Bind New Custom Domain')}
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="new-custom-domain"
                      type="text"
                      value={newDomain}
                      onChange={(e) => {
                        setNewDomain(e.target.value);
                        if (formError) setFormError('');
                      }}
                      placeholder={translateText('e.g. pos.merchant-domain.com')}
                      className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                    <button
                      type="submit"
                      disabled={adding}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-blue-600/25 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
                    >
                      {adding ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {adding ? translateText('Adding...') : translateText('Add Domain')}
                      </span>
                    </button>
                  </div>
                  {formError && (
                    <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{formError}</span>
                    </p>
                  )}
                </form>

                {/* CNAME Guidance Banner */}
                <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200/70 dark:border-blue-500/25 flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-bold text-slate-800 dark:text-slate-100">
                      {translateText('Required CNAME Target')}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 font-mono break-all">
                      CNAME → {CNAME_TARGET}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('cname-global', CNAME_TARGET)}
                    aria-label={translateText('Copy CNAME target')}
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[11px] hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                  >
                    {copiedKey === 'cname-global' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    )}
                    <span>{translateText('Copy CNAME')}</span>
                  </button>
                </div>

                {/* Error Banner */}
                {loadError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-semibold flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span className="break-words">{loadError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={loadDomains}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-bold text-[11px] hover:bg-rose-100 dark:hover:bg-rose-500/20 cursor-pointer shrink-0"
                    >
                      {translateText('Retry')}
                    </button>
                  </div>
                )}

                {/* Domains List */}
                {loading ? (
                  <div className="py-10 flex items-center justify-center gap-2 text-slate-400 font-semibold">
                    <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
                    <span>{translateText('Loading custom domains...')}</span>
                  </div>
                ) : domains.length === 0 ? (
                  <div className="py-10 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#111827]/60 space-y-1.5">
                    <Globe className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto" />
                    <p className="font-bold text-slate-700 dark:text-slate-200">
                      {translateText('No custom domains bound')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {translateText(
                        'Add a domain above to generate DNS TXT and SSL verification details.'
                      )}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {domains.map((row) => {
                      const isVerified = Boolean(row.dns_verified_at);
                      const sslClass = getSslBadgeStyle(row.ssl_status || '');
                      const txtKey = `txt-${row.id}`;
                      const hostKey = `host-${row.id}`;
                      const txtHost = `_codebridges-verify.${row.domain}`;

                      return (
                        <div
                          key={row.id}
                          className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-1.5 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono font-extrabold text-sm text-slate-900 dark:text-slate-50 break-all">
                                  {row.domain}
                                </span>
                                {row.is_primary && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 uppercase">
                                    {translateText('Primary')}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border inline-flex items-center gap-1 ${
                                    isVerified
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                                      : 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
                                  }`}
                                >
                                  {isVerified ? (
                                    <ShieldCheck className="w-3 h-3" />
                                  ) : (
                                    <ShieldAlert className="w-3 h-3" />
                                  )}
                                  <span>
                                    {isVerified
                                      ? translateText('DNS Verified')
                                      : translateText('Pending DNS')}
                                  </span>
                                </span>

                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${sslClass}`}
                                >
                                  {translateText('SSL')}: {translateText(row.ssl_status || 'unknown')}
                                </span>

                                <span className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 font-mono">
                                  <Clock className="w-3 h-3 text-slate-400" />
                                  <span>
                                    {translateText('Expires')}:{' '}
                                    {row.ssl_expires_at
                                      ? new Date(row.ssl_expires_at).toLocaleDateString()
                                      : '—'}
                                  </span>
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleVerifyDns(row)}
                                disabled={verifyingId === row.id || deletingId === row.id}
                                className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-600 text-blue-700 dark:text-blue-300 hover:text-white text-[11px] font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                              >
                                <RefreshCw
                                  className={`w-3.5 h-3.5 ${
                                    verifyingId === row.id ? 'animate-spin' : ''
                                  }`}
                                />
                                <span>
                                  {verifyingId === row.id
                                    ? translateText('Verifying...')
                                    : translateText('Verify DNS')}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(row)}
                                disabled={deletingId === row.id || verifyingId === row.id}
                                aria-label={translateText('Delete domain')}
                                title={translateText('Delete domain')}
                                className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer disabled:opacity-50"
                              >
                                {deletingId === row.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Trash2 className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </div>

                          {/* DNS Verification Records */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                                  {translateText('TXT Record Host')}
                                </div>
                                <div className="font-mono text-slate-800 dark:text-slate-200 truncate">
                                  {txtHost}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopy(hostKey, txtHost)}
                                aria-label={translateText('Copy TXT record host')}
                                className="p-1 rounded-lg text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-white dark:hover:bg-slate-800 cursor-pointer shrink-0 transition-colors"
                              >
                                {copiedKey === hostKey ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>

                            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                                  {translateText('TXT Verification Token')}
                                </div>
                                <div className="font-mono text-slate-800 dark:text-slate-200 truncate">
                                  {row.verification_token}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopy(txtKey, row.verification_token)}
                                aria-label={translateText('Copy TXT verification token')}
                                className="p-1 rounded-lg text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-white dark:hover:bg-slate-800 cursor-pointer shrink-0 transition-colors"
                              >
                                {copiedKey === txtKey ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
