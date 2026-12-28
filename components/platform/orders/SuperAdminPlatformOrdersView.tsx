/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Platform Orders & Receipt Verification Queue to match unique.md with Dark Mode & EN/KM
 */

'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Receipt,
  RefreshCw,
  Search,
  AlertCircle,
  X,
  Loader2,
  XCircle,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import {
  PlatformOrderRow,
  getPlatformOrdersApi,
  approvePlatformOrderApi,
  rejectPlatformOrderApi,
  openPlatformOrderInvoiceApi,
} from '@/lib/api/superAdminSuite';
import { PlatformOrderStatusFilter, formatOrderMoney } from './types';
import { OrderCard } from './OrderCard';
import { StepUpReauthModal } from '@/components/security/StepUpReauthModal';
import { useTranslation, useConfirm, useToast } from '@/components/common';

const STATUS_TABS: Array<{ key: PlatformOrderStatusFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'paid', label: 'Paid' },
  { key: 'rejected', label: 'Rejected' },
];

export function SuperAdminPlatformOrdersView() {
  const { translateText } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();
  const mountedRef = useRef(true);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orders, setOrders] = useState<PlatformOrderRow[]>([]);
  const [statusFilter, setStatusFilter] = useState<PlatformOrderStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyOrderId, setBusyOrderId] = useState<number | null>(null);

  const [rejectTarget, setRejectTarget] = useState<PlatformOrderRow | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectValidationError, setRejectValidationError] = useState<string | null>(null);
  const [submittingReject, setSubmittingReject] = useState(false);
  const [pendingReauthAction, setPendingReauthAction] = useState<
    | { type: 'approve'; order: PlatformOrderRow }
    | { type: 'reject'; order: PlatformOrderRow; reason: string }
    | null
  >(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!rejectTarget) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submittingReject) {
        setRejectTarget(null);
        setRejectReason('');
        setRejectValidationError(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [rejectTarget, submittingReject]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getPlatformOrdersApi(statusFilter);
      if (!mountedRef.current) return;
      setOrders(Array.isArray(res?.data) ? res.data : []);
    } catch (err: any) {
      if (!mountedRef.current) return;
      setOrders([]);
      setError(err?.message || translateText('Failed to load platform orders.'));
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [statusFilter, translateText]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((o) => {
      return (
        o.tenant_name.toLowerCase().includes(q) ||
        o.tenant_slug.toLowerCase().includes(q) ||
        (o.plan_name || '').toLowerCase().includes(q) ||
        (o.provider_reference || '').toLowerCase().includes(q) ||
        (o.uuid || '').toLowerCase().includes(q) ||
        String(o.id).includes(q)
      );
    });
  }, [orders, searchQuery]);

  const orderCounts = useMemo(() => {
    const pending = orders.filter((o) =>
      ['pending', 'pending_verification'].includes((o.status || '').toLowerCase())
    ).length;
    const paid = orders.filter((o) =>
      ['paid', 'approved', 'completed'].includes((o.status || '').toLowerCase())
    ).length;
    const rejected = orders.filter((o) => (o.status || '').toLowerCase() === 'rejected').length;
    return { total: orders.length, pending, paid, rejected };
  }, [orders]);

  const handleApprove = async (order: PlatformOrderRow) => {
    if (busyOrderId !== null) return;
    const ok = await confirm({
      title: translateText('Approve Platform Order'),
      description: `${translateText('Verify payment proof and activate subscription for')} "${order.tenant_name}" (${formatOrderMoney(Number(order.amount), order.currency)}).`,
      variant: 'brand',
      confirmText: translateText('Approve & Activate'),
      cancelText: translateText('Cancel'),
      details: [
        { label: translateText('Tenant'), value: order.tenant_name },
        { label: translateText('Plan'), value: order.plan_name || translateText('Standard Plan') },
        { label: translateText('Amount'), value: formatOrderMoney(Number(order.amount), order.currency) },
        { label: translateText('Reference'), value: order.provider_reference || '—' },
      ],
    });
    if (!ok) return;

    setPendingReauthAction({ type: 'approve', order });
  };

  const executeApproveWithGrant = async (order: PlatformOrderRow, grantToken: string) => {
    setBusyOrderId(order.id);
    try {
      await approvePlatformOrderApi(order.id, undefined, grantToken);
      if (!mountedRef.current) return;
      toast.success(
        `${translateText('Order approved for')} ${order.tenant_name}.`,
        translateText('Order Approved')
      );
      await loadOrders();
    } catch (err: any) {
      if (!mountedRef.current) return;
      toast.error(
        err?.message || translateText('Failed to approve platform order.'),
        translateText('Approval Failed')
      );
    } finally {
      if (mountedRef.current) setBusyOrderId(null);
    }
  };

  const openRejectModal = (order: PlatformOrderRow) => {
    if (busyOrderId !== null) return;
    setRejectTarget(order);
    setRejectReason('');
    setRejectValidationError(null);
  };

  const closeRejectModal = () => {
    if (submittingReject) return;
    setRejectTarget(null);
    setRejectReason('');
    setRejectValidationError(null);
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget || submittingReject) return;
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      setRejectValidationError(translateText('A rejection reason is required.'));
      return;
    }

    setRejectValidationError(null);
    setPendingReauthAction({ type: 'reject', order: rejectTarget, reason: trimmed });
  };

  const executeRejectWithGrant = async (order: PlatformOrderRow, reason: string, grantToken: string) => {
    setSubmittingReject(true);
    setBusyOrderId(order.id);
    try {
      await rejectPlatformOrderApi(order.id, reason, grantToken);
      if (!mountedRef.current) return;
      toast.success(
        `${translateText('Order rejected for')} ${order.tenant_name}.`,
        translateText('Order Rejected')
      );
      setRejectTarget(null);
      setRejectReason('');
      await loadOrders();
    } catch (err: any) {
      if (!mountedRef.current) return;
      toast.error(
        err?.message || translateText('Failed to reject platform order.'),
        translateText('Rejection Failed')
      );
    } finally {
      if (mountedRef.current) {
        setSubmittingReject(false);
        setBusyOrderId(null);
      }
    }
  };

  const handleOpenInvoice = async (order: PlatformOrderRow) => {
    if (busyOrderId !== null) return;
    setBusyOrderId(order.id);
    try {
      await openPlatformOrderInvoiceApi(order.id);
      if (!mountedRef.current) return;
      toast.info(
        `${translateText('Opening tax invoice for order')} #${order.id}.`,
        translateText('Invoice Ready')
      );
    } catch (err: any) {
      if (!mountedRef.current) return;
      toast.error(
        err?.message || translateText('Unable to open tax invoice.'),
        translateText('Invoice Error')
      );
    } finally {
      if (mountedRef.current) setBusyOrderId(null);
    }
  };

  const kpiCards = [
    {
      key: 'all' as const,
      label: translateText('Total Orders'),
      value: orderCounts.total,
      icon: Receipt,
      gradient: 'from-blue-600 to-indigo-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.22),transparent_65%)]',
      ring: 'ring-blue-500/50 dark:ring-blue-400/50',
    },
    {
      key: 'pending' as const,
      label: translateText('Pending'),
      value: orderCounts.pending,
      icon: Clock,
      gradient: 'from-amber-500 to-orange-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.22),transparent_65%)]',
      ring: 'ring-amber-500/50 dark:ring-amber-400/50',
    },
    {
      key: 'paid' as const,
      label: translateText('Paid'),
      value: orderCounts.paid,
      icon: CheckCircle2,
      gradient: 'from-emerald-500 to-teal-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_65%)]',
      ring: 'ring-emerald-500/50 dark:ring-emerald-400/50',
    },
    {
      key: 'rejected' as const,
      label: translateText('Rejected'),
      value: orderCounts.rejected,
      icon: XCircle,
      gradient: 'from-rose-500 to-pink-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(244,63,94,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(244,63,94,0.22),transparent_65%)]',
      ring: 'ring-rose-500/50 dark:ring-rose-400/50',
    },
  ];

  return (
    <div className="space-y-3 w-full font-sans pb-8">
      {/* Compact Executive Header */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative overflow-hidden bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.07),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_60%)]" />
        <div className="relative flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/25">
            <Receipt className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
              {translateText('Orders')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-relaxed">
              {translateText(
                'Verify Bakong KHQR and bank transfer receipts, approve subscriptions, and issue tax invoices.'
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadOrders}
          disabled={loading}
          className="relative px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-60 self-start sm:self-auto shrink-0"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-blue-600 dark:text-blue-400 ${
              loading ? 'animate-spin' : ''
            }`}
          />
          <span>{translateText('Refresh Queue')}</span>
        </button>
      </motion.div>

      {/* 4 Sleek Clickable KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          const active = statusFilter === card.key;
          return (
            <motion.button
              key={card.key}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: idx * 0.04 }}
              whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
              onClick={() => setStatusFilter(card.key)}
              className={`group relative overflow-hidden px-3.5 py-2.5 rounded-2xl border text-left bg-white dark:bg-[#111827] transition-shadow cursor-pointer select-none shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] ${
                active
                  ? `ring-2 ${card.ring} border-transparent`
                  : 'border-slate-200/80 dark:border-slate-800'
              }`}
            >
              <div className={`pointer-events-none absolute inset-0 ${card.glow}`} />
              <div className="relative flex items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                    {card.label}
                  </span>
                  <span className="mt-0.5 block text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50 font-mono tabular-nums leading-none">
                    {card.value}
                  </span>
                </div>
                <div
                  className={`w-8 h-8 rounded-xl bg-gradient-to-br ${card.gradient} text-white flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-[#111827] px-3.5 py-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex gap-1 overflow-x-auto bg-slate-100 dark:bg-slate-800/90 p-1 rounded-xl border border-slate-200/70 dark:border-slate-700/70">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {translateText(tab.label)}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={translateText('Search tenant, plan, ref, order ID...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label={translateText('Search platform orders')}
            className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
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

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadOrders}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 transition-colors cursor-pointer"
          >
            {translateText('Retry')}
          </button>
        </div>
      )}

      {/* Orders Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={`order-skel-${idx}`}
              className="h-64 bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 animate-pulse space-y-3"
            >
              <div className="flex justify-between">
                <div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-4 w-16 bg-slate-200 dark:bg-slate-800 rounded-full" />
              </div>
              <div className="h-14 bg-slate-100 dark:bg-slate-800/70 rounded-xl" />
              <div className="space-y-2">
                <div className="h-3 w-full bg-slate-100 dark:bg-slate-800/70 rounded" />
                <div className="h-3 w-3/4 bg-slate-100 dark:bg-slate-800/70 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
          <Receipt className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-black text-slate-800 dark:text-slate-100">
            {translateText('No platform orders found')}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText('Tenant subscription orders matching the current filter will appear here.')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              busyOrderId={busyOrderId}
              onApprove={handleApprove}
              onReject={openRejectModal}
              onOpenInvoice={handleOpenInvoice}
            />
          ))}
        </div>
      )}

      {/* Reject Order Modal */}
      <AnimatePresence>
        {rejectTarget && (
          <div
            onClick={closeRejectModal}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px]"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleConfirmReject}
              className="bg-white dark:bg-[#0F172A] w-full max-w-md rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-rose-500/25">
                    <XCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-slate-900 dark:text-slate-50">
                      {translateText('Reject Platform Order')}
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      {rejectTarget.tenant_name} · #{rejectTarget.id}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeRejectModal}
                  disabled={submittingReject}
                  aria-label={translateText('Close rejection dialog')}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="reject-order-reason"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    {translateText('Rejection Reason')} <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="reject-order-reason"
                    rows={3}
                    value={rejectReason}
                    onChange={(e) => {
                      setRejectReason(e.target.value);
                      if (rejectValidationError) setRejectValidationError(null);
                    }}
                    placeholder={translateText(
                      'Explain why the receipt or payment reference was rejected...'
                    )}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/70 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/40 resize-none"
                    disabled={submittingReject}
                    autoFocus
                  />
                  {rejectValidationError && (
                    <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                      {rejectValidationError}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={closeRejectModal}
                    disabled={submittingReject}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {translateText('Cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReject}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {submittingReject && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{translateText('Confirm Rejection')}</span>
                  </button>
                </div>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      <StepUpReauthModal
        open={pendingReauthAction !== null}
        onClose={() => setPendingReauthAction(null)}
        purpose="platform_admin"
        title={
          pendingReauthAction?.type === 'reject'
            ? translateText('Verify Identity to Reject Order')
            : translateText('Verify Identity to Approve Order')
        }
        description={translateText(
          'Reauthenticate with your Super Admin password or passkey to complete this billing action.'
        )}
        onVerified={(grantToken) => {
          const action = pendingReauthAction;
          setPendingReauthAction(null);
          if (!action) return;
          if (action.type === 'approve') {
            executeApproveWithGrant(action.order, grantToken);
          } else {
            executeRejectWithGrant(action.order, action.reason, grantToken);
          }
        }}
      />
    </div>
  );
}
