/**
 * Author: Antigravity Team
 * Date: 2026-12-19
 * Task: POS Frontend Part B - Online & Click-and-Collect Orders Queue (FE #40)
 */

'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ShoppingBag,
  Truck,
  Store,
  BellRing,
  RotateCw,
  Loader2,
  AlertCircle,
  ChefHat,
  CheckCircle2,
  PackageCheck,
  Phone,
  MapPin,
} from 'lucide-react';
import {
  getPosOnlineOrdersApi,
  updatePosOnlineOrderStatusApi,
} from '@/lib/api/posSuite';
import { useToast, useTranslation } from '@/components/common';

interface OnlineOrderLine {
  id?: number;
  product_name?: string;
  name?: string;
  quantity?: number | string;
  qty?: number | string;
  unit_price?: number | string;
}

interface OnlineOrderRow {
  id: number;
  order_number?: string;
  customer_name?: string;
  customer_phone?: string;
  delivery_type?: string;
  delivery_address?: string | null;
  grand_total?: number | string | null;
  payment_status?: string;
  fulfillment_status?: string;
  status?: string;
  created_at?: string;
  lines?: OnlineOrderLine[];
  items?: OnlineOrderLine[];
}

interface PosOnlineOrdersQueueProps {
  onOrderUpdated?: () => void;
}

const STATUS_PILLS = [
  'all',
  'pending',
  'accepted',
  'preparing',
  'ready',
  'completed',
  'cancelled',
] as const;

function playSafeOrderChime(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const notes = [880, 1174.66];
    notes.forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.18, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.21);
    });
    return true;
  } catch {
    return false;
  }
}

function getStatusBadgeClass(status: string): string {
  switch (status.toLowerCase()) {
    case 'accepted':
    case 'confirmed':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'preparing':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'ready':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'completed':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'cancelled':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-orange-50 text-orange-700 border-orange-200';
  }
}

export function PosOnlineOrdersQueue({ onOrderUpdated }: PosOnlineOrdersQueueProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [orders, setOrders] = useState<OnlineOrderRow[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const knownOrderIdsRef = useRef<Set<number>>(new Set());
  const initializedRef = useRef(false);

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await getPosOnlineOrdersApi(
        statusFilter === 'all' ? undefined : statusFilter
      );
      const rows = Array.isArray(res?.data) ? (res.data as OnlineOrderRow[]) : [];

      if (initializedRef.current) {
        const hasNewPending = rows.some(
          (o) =>
            !knownOrderIdsRef.current.has(o.id) &&
            String(o.fulfillment_status || o.status || 'pending').toLowerCase() === 'pending'
        );
        if (hasNewPending) {
          playSafeOrderChime();
        }
      }
      knownOrderIdsRef.current = new Set(rows.map((o) => o.id));
      initializedRef.current = true;
      setOrders(rows);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to load online orders queue.');
      setErrorMsg(msg);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, translateText]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleTransition = async (
    orderId: number,
    nextStatus: 'accepted' | 'preparing' | 'ready' | 'completed' | 'cancelled'
  ) => {
    try {
      setUpdatingId(orderId);
      setErrorMsg(null);
      await updatePosOnlineOrderStatusApi(orderId, nextStatus);
      toast.success(
        `${translateText('Order status updated to')} ${translateText(nextStatus)}.`
      );
      await loadOrders();
      onOrderUpdated?.();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to update online order status.');
      toast.error(msg);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleTestChime = () => {
    const played = playSafeOrderChime();
    if (played) {
      toast.info(translateText('Order alert chime played.'));
    } else {
      toast.warning(translateText('Audio playback is unavailable in this browser.'));
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-5 space-y-4 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-orange-500 text-white flex items-center justify-center shrink-0 shadow-sm shadow-orange-500/20">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-900">
              {translateText('Online & Click-and-Collect Queue')}
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              {translateText('Accept incoming pickup & delivery orders straight to KDS')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleTestChime}
            className="px-3 py-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BellRing className="w-3.5 h-3.5" />
            <span>{translateText('Audio Chime')}</span>
          </button>
          <button
            type="button"
            onClick={loadOrders}
            disabled={loading}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer disabled:opacity-50"
            title={translateText('Refresh online orders')}
          >
            <RotateCw className={`w-4 h-4 ${loading ? 'animate-spin text-brand' : ''}`} />
          </button>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {STATUS_PILLS.map((status) => {
          const isSelected = statusFilter === status;
          const label = status.charAt(0).toUpperCase() + status.slice(1);
          return (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-brand text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {translateText(label)}
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span className="flex-1">{errorMsg}</span>
          <button
            type="button"
            onClick={loadOrders}
            className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-bold text-[11px] cursor-pointer"
          >
            {translateText('Retry')}
          </button>
        </div>
      )}

      {/* Orders Grid */}
      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-slate-400 text-xs font-semibold">
          <Loader2 className="w-4 h-4 animate-spin text-brand" />
          <span>{translateText('Loading online orders...')}</span>
        </div>
      ) : orders.length === 0 ? (
        <div className="py-12 text-center rounded-2xl border border-dashed border-slate-200 text-slate-400 space-y-1">
          <ShoppingBag className="w-8 h-8 mx-auto text-slate-300" />
          <p className="text-xs font-bold text-slate-600">
            {translateText('No online orders in this status')}
          </p>
          <p className="text-[11px]">
            {translateText('New click-and-collect or delivery orders will appear here.')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {orders.map((order) => {
            const currentStatus = String(
              order.fulfillment_status || order.status || 'pending'
            ).toLowerCase();
            const isDelivery = String(order.delivery_type || '').toLowerCase() === 'delivery';
            const orderLines = Array.isArray(order.lines)
              ? order.lines
              : Array.isArray(order.items)
              ? order.items
              : [];
            const isBusy = updatingId === order.id;

            return (
              <div
                key={order.id}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50/40 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono font-black text-xs text-slate-900 truncate">
                        {order.order_number || `#${order.id}`}
                      </div>
                      <div className="text-xs font-bold text-slate-700 truncate mt-0.5">
                        {order.customer_name || translateText('Guest Customer')}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border shrink-0 ${getStatusBadgeClass(currentStatus)}`}
                    >
                      {translateText(currentStatus)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap text-[11px] font-semibold text-slate-600">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-slate-200 font-bold text-slate-700">
                      {isDelivery ? (
                        <Truck className="w-3 h-3 text-blue-600" />
                      ) : (
                        <Store className="w-3 h-3 text-emerald-600" />
                      )}
                      <span>
                        {translateText(isDelivery ? 'Delivery' : 'Click & Collect')}
                      </span>
                    </span>
                    {order.grand_total !== null &&
                      order.grand_total !== undefined &&
                      order.grand_total !== '' && (
                        <span className="font-mono font-black text-slate-900">
                          ${Number(order.grand_total).toFixed(2)}
                        </span>
                      )}
                    {order.payment_status && (
                      <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] uppercase font-bold">
                        {translateText(order.payment_status)}
                      </span>
                    )}
                  </div>

                  {(order.customer_phone || order.delivery_address) && (
                    <div className="space-y-1 text-[11px] text-slate-500 font-medium">
                      {order.customer_phone && (
                        <div className="inline-flex items-center gap-1 mr-3">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{order.customer_phone}</span>
                        </div>
                      )}
                      {order.delivery_address && (
                        <div className="flex items-start gap-1">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                          <span className="break-words">{order.delivery_address}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {orderLines.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 space-y-1">
                      {orderLines.map((line, i) => (
                        <div
                          key={line.id ?? i}
                          className="flex items-center justify-between text-[11px] font-semibold text-slate-700"
                        >
                          <span className="truncate pr-2">
                            {line.product_name || line.name || translateText('Item')}
                          </span>
                          <span className="font-mono font-black text-slate-900 shrink-0">
                            x{Number(line.quantity ?? line.qty ?? 1)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 1-Tap Action Buttons */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70">
                  {(currentStatus === 'pending' || currentStatus === 'confirmed') && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleTransition(order.id, 'accepted')}
                      className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ChefHat className="w-3.5 h-3.5" />
                      )}
                      <span>{translateText('Accept to KDS')}</span>
                    </button>
                  )}

                  {(currentStatus === 'accepted' || currentStatus === 'preparing') && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleTransition(order.id, 'ready')}
                      className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <PackageCheck className="w-3.5 h-3.5" />
                      )}
                      <span>{translateText('Mark Ready')}</span>
                    </button>
                  )}

                  {currentStatus === 'ready' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleTransition(order.id, 'completed')}
                      className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>{translateText('Complete')}</span>
                    </button>
                  )}

                  {(currentStatus === 'completed' || currentStatus === 'cancelled') && (
                    <span className="text-[11px] font-bold text-slate-400">
                      {translateText('No further actions')}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default PosOnlineOrdersQueue;
