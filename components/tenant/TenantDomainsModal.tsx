/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: SuperAdmin Frontend Part B - FE #41 Custom Domain & SSL Certificate Manager Modal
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
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (normalized === 'provisioning' || normalized === 'pending') {
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }
  if (normalized === 'expiring' || normalized === 'expired' || normalized === 'failed') {
    return 'bg-rose-50 text-rose-700 border-rose-200';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200';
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

  if (!isOpen || !tenant) return null;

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
    if (adding) return;

    const normalized = newDomain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (!normalized || !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(normalized)) {
      setFormError(translateText('Please enter a valid domain name (e.g. pos.example.com).'));
      return;
    }

    setAdding(true);
    setFormError('');
    try {
      const res = (await addSuperAdminTenantDomainApi(tenant.id, normalized)) as { message?: string } | null;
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
    if (verifyingId !== null) return;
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
    if (deletingId !== null) return;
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
      const res = (await deleteSuperAdminTenantDomainApi(tenant.id, row.id)) as { message?: string } | null;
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
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 cb-modal-backdrop font-sans"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200/80 w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/70 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-brand-subtle text-brand border border-brand-border/60 flex items-center justify-center shrink-0">
                  <Globe className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-slate-900 truncate">
                    {translateText('Custom Domains & SSL Certificates')}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium truncate">
                    {tenant.name} · {tenant.slug}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={loadDomains}
                  disabled={loading}
                  aria-label={translateText('Refresh domains')}
                  className="p-1.5 rounded-xl text-slate-500 hover:text-brand hover:bg-brand-subtle transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={translateText('Close modal')}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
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
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5"
              >
                <label htmlFor="new-custom-domain" className="block text-xs font-bold text-slate-800">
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
                    className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand/40"
                  />
                  <button
                    type="submit"
                    disabled={adding}
                    className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold text-xs shadow-xs transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
                  >
                    {adding ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    <span>{adding ? translateText('Adding...') : translateText('Add Domain')}</span>
                  </button>
                </div>
                {formError && (
                  <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{formError}</span>
                  </p>
                )}
              </form>

              {/* CNAME Guidance Banner */}
              <div className="p-3 rounded-xl bg-brand-subtle/50 border border-brand-border/60 flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-bold text-slate-800">
                    {translateText('Required CNAME Target')}
                  </div>
                  <div className="text-[11px] text-slate-600 font-mono break-all">
                    CNAME → {CNAME_TARGET}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('cname-global', CNAME_TARGET)}
                  aria-label={translateText('Copy CNAME target')}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-brand/50 text-slate-700 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {copiedKey === 'cname-global' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                  )}
                  <span>{translateText('Copy CNAME')}</span>
                </button>
              </div>

              {/* Error Banner */}
              {loadError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span className="break-words">{loadError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={loadDomains}
                    className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-bold text-[11px] hover:bg-rose-100 cursor-pointer shrink-0"
                  >
                    {translateText('Retry')}
                  </button>
                </div>
              )}

              {/* Domains List */}
              {loading ? (
                <div className="py-10 flex items-center justify-center gap-2 text-slate-400 font-semibold">
                  <Loader2 className="w-4 h-4 animate-spin text-brand" />
                  <span>{translateText('Loading custom domains...')}</span>
                </div>
              ) : domains.length === 0 ? (
                <div className="py-10 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 space-y-1.5">
                  <Globe className="w-6 h-6 text-slate-300 mx-auto" />
                  <p className="font-bold text-slate-700">
                    {translateText('No custom domains bound')}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {translateText('Add a domain above to generate DNS TXT and SSL verification details.')}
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
                        className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono font-extrabold text-sm text-slate-900 break-all">
                                {row.domain}
                              </span>
                              {row.is_primary && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-subtle text-brand border border-brand-border/60 uppercase">
                                  {translateText('Primary')}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border inline-flex items-center gap-1 ${
                                  isVerified
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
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

                              <span className="text-[11px] text-slate-500 inline-flex items-center gap-1 font-mono">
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
                              className="px-3 py-1.5 rounded-xl bg-brand-subtle hover:bg-brand text-brand hover:text-white border border-brand-border/60 text-[11px] font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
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
                              className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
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
                          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[10px] font-bold uppercase text-slate-400">
                                {translateText('TXT Record Host')}
                              </div>
                              <div className="font-mono text-slate-800 truncate">{txtHost}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopy(hostKey, txtHost)}
                              aria-label={translateText('Copy TXT record host')}
                              className="p-1 rounded-lg text-slate-400 hover:text-brand hover:bg-white cursor-pointer shrink-0"
                            >
                              {copiedKey === hostKey ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>

                          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[10px] font-bold uppercase text-slate-400">
                                {translateText('TXT Verification Token')}
                              </div>
                              <div className="font-mono text-slate-800 truncate">
                                {row.verification_token}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopy(txtKey, row.verification_token)}
                              aria-label={translateText('Copy TXT verification token')}
                              className="p-1 rounded-lg text-slate-400 hover:text-brand hover:bg-white cursor-pointer shrink-0"
                            >
                              {copiedKey === txtKey ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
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
      </AnimatePresence>
    </Portal>
  );
}
