/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: FE #27 - Platform Orders & Receipt Verification Queue View
 */

'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  Receipt,
  RefreshCw,
  Search,
  AlertCircle,
  X,
  Loader2,
  XCircle,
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

  // Reject Modal State
  const [rejectTarget, setRejectTarget] = useState<PlatformOrderRow | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectValidationError, setRejectValidationError] = useState<string | null>(null);
  const [submittingReject, setSubmittingReject] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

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

    setBusyOrderId(order.id);
    try {
      await approvePlatformOrderApi(order.id);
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

    setSubmittingReject(true);
    setBusyOrderId(rejectTarget.id);
    setRejectValidationError(null);
    try {
      await rejectPlatformOrderApi(rejectTarget.id, trimmed);
      if (!mountedRef.current) return;
      toast.success(
        `${translateText('Order rejected for')} ${rejectTarget.tenant_name}.`,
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

  return (
    <div className="space-y-4 w-full font-sans pb-6 text-slate-800">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-brand-subtle text-brand border border-brand-border/60 flex items-center justify-center shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {translateText('Platform Orders & Receipt Verification')}
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              {translateText('Verify Bakong KHQR and bank transfer receipts, approve subscriptions, and issue tax invoices.')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadOrders}
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 font-bold text-xs shadow-2xs transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-brand ${loading ? 'animate-spin' : ''}`} />
          <span>{translateText('Refresh Queue')}</span>
        </button>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex gap-1 overflow-x-auto bg-slate-100 p-1 rounded-xl border border-slate-200/70">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all whitespace-nowrap cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-white text-brand shadow-xs border border-slate-200/60'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {translateText(tab.label)}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder={translateText('Search tenant, plan, ref, order ID...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label={translateText('Search platform orders')}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={`order-skel-${idx}`}
              className="h-64 bg-white rounded-2xl border border-slate-200/80 p-5 animate-pulse space-y-3"
            >
              <div className="flex justify-between">
                <div className="h-4 w-32 bg-slate-200 rounded" />
                <div className="h-4 w-16 bg-slate-200 rounded-full" />
              </div>
              <div className="h-14 bg-slate-100 rounded-xl" />
              <div className="space-y-2">
                <div className="h-3 w-full bg-slate-100 rounded" />
                <div className="h-3 w-3/4 bg-slate-100 rounded" />
                <div className="h-3 w-2/3 bg-slate-100 rounded" />
              </div>
              <div className="h-9 bg-slate-100 rounded-xl mt-auto" />
            </div>
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-20 text-center bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-2">
          <Receipt className="w-10 h-10 mx-auto text-slate-300" />
          <p className="text-sm font-black text-slate-700">
            {translateText('No platform orders found')}
          </p>
          <p className="text-xs text-slate-400 font-medium">
            {translateText('Tenant subscription orders matching the current filter will appear here.')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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

      {/* Reject Order Modal (mandatory reason) */}
      {rejectTarget && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <form
            onSubmit={handleConfirmReject}
            className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0">
                  <XCircle className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-slate-900">
                    {translateText('Reject Platform Order')}
                  </h2>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {rejectTarget.tenant_name} &bull; #{rejectTarget.id}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeRejectModal}
                disabled={submittingReject}
                aria-label={translateText('Close rejection dialog')}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reject-order-reason"
                className="block text-xs font-extrabold text-slate-700"
              >
                {translateText('Rejection Reason')} <span className="text-rose-600">*</span>
              </label>
              <textarea
                id="reject-order-reason"
                rows={3}
                value={rejectReason}
                onChange={(e) => {
                  setRejectReason(e.target.value);
                  if (rejectValidationError) setRejectValidationError(null);
                }}
                placeholder={translateText('Explain why the receipt or payment reference was rejected...')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                disabled={submittingReject}
                autoFocus
              />
              {rejectValidationError && (
                <p className="text-[11px] font-bold text-rose-600">{rejectValidationError}</p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={closeRejectModal}
                disabled={submittingReject}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-50"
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
          </form>
        </div>
      )}
    </div>
  );
}
