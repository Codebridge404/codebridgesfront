/**
 * Author: Antigravity Team
 * Date: 2026-12-27
 * Task: Platform Operator Control Plane & Internal Staff RBAC
 */

'use client';

import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  ClipboardCheck,
  Building2,
  Users,
  Store,
  Receipt,
  Key,
  Loader2,
  X,
  ArrowRight,
  Command,
  Server,
  CreditCard,
  ShieldAlert,
  LifeBuoy,
} from 'lucide-react';
import { superAdminOmniSearchApi, OmniSearchResponse } from '@/lib/api/billing';
import { getAuthUser } from '@/lib/api/client';
import { hasPlatformPermission, SUPER_ADMIN_ROUTE_PERMISSIONS } from '@/lib/rbac';
import { useTranslation } from '@/components/common';

interface QuickRouteItem {
  label: string;
  subtitle: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  requiredPermission?: string;
}

const QUICK_ROUTES: QuickRouteItem[] = [
  {
    label: 'Client Organizations',
    subtitle: 'Manage tenant workspaces & tiers',
    href: '/super-admin/platform/tenants',
    icon: Building2,
    requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/platform/tenants'],
  },
  {
    label: 'Subscription & Renewal Radar',
    subtitle: 'Plans, promo codes, grace periods & providers',
    href: '/super-admin/finance/billing',
    icon: CreditCard,
    requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/finance/billing'],
  },
  {
    label: 'Server Health & Delivery Logs',
    subtitle: 'Cluster telemetry & webhook replay inspector',
    href: '/super-admin/infrastructure',
    icon: Server,
    requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/infrastructure'],
  },
  {
    label: 'Smoke Tests',
    subtitle: 'Testing & Quality · Manual release checklist',
    href: '/super-admin/smoke-tests',
    icon: ClipboardCheck,
    requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/smoke-tests'],
  },
  {
    label: 'Security Events & Threat Defense',
    subtitle: 'WAF alerts, rate limits & audit trail',
    href: '/super-admin/security/events',
    icon: ShieldAlert,
    requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/security/events'],
  },
  {
    label: 'Support Tickets Desk',
    subtitle: 'Review tenant support inquiries',
    href: '/super-admin/security/support',
    icon: LifeBuoy,
    requiredPermission: SUPER_ADMIN_ROUTE_PERMISSIONS['/super-admin/security/support'],
  },
];

export function SuperAdminCommandPalette() {
  const router = useRouter();
  const { translateText } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<OmniSearchResponse['data'] | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const visibleQuickRoutes = useMemo(() => {
    const authUser = getAuthUser();
    return QUICK_ROUTES.filter((item) => hasPlatformPermission(authUser, item.requiredPermission));
  }, [open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('cb_open_command_palette', onCustomOpen);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('cb_open_command_palette', onCustomOpen);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
      setResults(null);
      setError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults(null);
      setError(null);
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await superAdminOmniSearchApi(trimmed, 5);
        setResults(res?.data || null);
      } catch (err: any) {
        setError(err?.message || 'Omni-search request failed.');
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 240);

    return () => clearTimeout(timer);
  }, [query, open]);

  const navigateTo = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router]
  );

  if (!open) return null;

  const hasResults =
    results &&
    (results.tenants.length > 0 ||
      results.users.length > 0 ||
      results.outlets.length > 0 ||
      results.invoices.length > 0 ||
      results.api_clients.length > 0);

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-start justify-center pt-[10vh] px-4"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[72vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60">
          {loading ? (
            <Loader2 className="w-4 h-4 text-brand animate-spin shrink-0" />
          ) : (
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={translateText('Search tenants, users, outlets, invoices, API clients...')}
            className="flex-1 bg-transparent text-sm font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
          />
          <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
            ESC
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
            aria-label={translateText('Close command palette')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {error && (
            <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold">
              {error}
            </div>
          )}

          {query.trim().length < 2 ? (
            <div className="space-y-1.5">
              <p className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {translateText('Quick Platform Actions')}
              </p>
              {visibleQuickRoutes.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => navigateTo(item.href)}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-transparent transition-colors text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-brand-subtle dark:bg-brand/20 text-brand flex items-center justify-center shrink-0">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                          {translateText(item.label)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {translateText(item.subtitle)}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-brand shrink-0" />
                  </button>
                );
              })}
            </div>
          ) : !loading && !hasResults && !error ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400 font-medium">
              {translateText('No matching platform records for')} &ldquo;{query.trim()}&rdquo;.
            </div>
          ) : (
            results && (
              <>
                {results.tenants.length > 0 && (
                  <div className="space-y-1">
                    <p className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Organizations ({results.tenants.length})
                    </p>
                    {results.tenants.map((t) => (
                      <button
                        key={`t-${t.id}`}
                        type="button"
                        onClick={() => navigateTo(`/super-admin/platform/tenants?search=${encodeURIComponent(t.name)}`)}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-50 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Building2 className="w-4 h-4 text-brand shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">{t.name}</div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {t.slug} • {t.client_tier}
                            </div>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          {t.status}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {results.users.length > 0 && (
                  <div className="space-y-1">
                    <p className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Users ({results.users.length})
                    </p>
                    {results.users.map((u) => (
                      <button
                        key={`u-${u.id}`}
                        type="button"
                        onClick={() => navigateTo(`/super-admin/users?search=${encodeURIComponent(u.email)}`)}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-50 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Users className="w-4 h-4 text-indigo-600 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">{u.name}</div>
                            <div className="text-[11px] text-slate-500 truncate">{u.email}</div>
                          </div>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          {u.is_active ? 'Active' : 'Disabled'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {results.outlets.length > 0 && (
                  <div className="space-y-1">
                    <p className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Outlets ({results.outlets.length})
                    </p>
                    {results.outlets.map((o) => (
                      <button
                        key={`o-${o.id}`}
                        type="button"
                        onClick={() => navigateTo('/super-admin/security/stores')}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-50 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Store className="w-4 h-4 text-amber-600 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">{o.name}</div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {o.code} {o.tenant_name ? `• ${o.tenant_name}` : ''}
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {results.invoices.length > 0 && (
                  <div className="space-y-1">
                    <p className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Invoices ({results.invoices.length})
                    </p>
                    {results.invoices.map((inv) => (
                      <button
                        key={`inv-${inv.id}`}
                        type="button"
                        onClick={() => navigateTo('/super-admin/finance/reconciliation')}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-50 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Receipt className="w-4 h-4 text-emerald-600 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">{inv.invoice_number}</div>
                            <div className="text-[11px] text-slate-500">
                              ${Number(inv.amount || 0).toFixed(2)} • {inv.status}
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {results.api_clients.length > 0 && (
                  <div className="space-y-1">
                    <p className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      API Clients ({results.api_clients.length})
                    </p>
                    {results.api_clients.map((c) => (
                      <button
                        key={`c-${c.id}`}
                        type="button"
                        onClick={() => navigateTo('/super-admin/api-keys')}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-50 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Key className="w-4 h-4 text-slate-600 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">{c.name}</div>
                            <div className="text-[11px] text-slate-500">{c.client_type}</div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 font-medium">
          <span className="inline-flex items-center gap-1.5">
            <Command className="w-3 h-3" />
            {translateText('Super Admin Omni-Search')}
          </span>
          <span>
            {translateText('Type at least 2 characters to search live across Auth & Operations')}
          </span>
        </div>
      </div>
    </div>
  );
}
