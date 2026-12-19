/**
 * Author: Antigravity Team
 * Date: 2026-12-19
 * Task: POS Frontend Part A - FE #29 Happy Hour & Time-Based Promotions Banner
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Tag,
  Sparkles,
  Plus,
  X,
  Clock,
  Loader2,
  AlertCircle,
  Power,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation, useToast } from '@/components/common';
import { appleSpring } from '@/lib/animations';
import {
  PosPromotionRow,
  getPosPromotionsApi,
  createPosPromotionApi,
  togglePosPromotionApi,
} from '@/lib/api/posSuite';

export interface PosPromotionsBannerProps {
  className?: string;
}

const PROMO_TYPE_LABELS: Record<PosPromotionRow['promo_type'], string> = {
  happy_hour: 'Happy Hour',
  bogo: 'BOGO',
  bundle: 'Bundle',
};

export function PosPromotionsBanner({ className = '' }: PosPromotionsBannerProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [promotions, setPromotions] = useState<PosPromotionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // Quick-create form state
  const [name, setName] = useState('');
  const [promoType, setPromoType] =
    useState<PosPromotionRow['promo_type']>('happy_hour');
  const [discountPct, setDiscountPct] = useState('');
  const [discountAmount, setDiscountAmount] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadPromotions = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await getPosPromotionsApi();
      setPromotions(Array.isArray(res?.data) ? res.data : []);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to load promotions.');
      setErrorMsg(msg);
      setPromotions([]);
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    loadPromotions();
  }, [loadPromotions]);

  const handleToggle = async (promo: PosPromotionRow) => {
    try {
      setTogglingId(promo.id);
      await togglePosPromotionApi(promo.id, !promo.is_active);
      setPromotions((prev) =>
        prev.map((p) =>
          p.id === promo.id ? { ...p, is_active: !promo.is_active } : p
        )
      );
      toast.success(
        `${promo.name} ${
          !promo.is_active
            ? translateText('activated')
            : translateText('paused')
        }`
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to update promotion status.');
      toast.error(msg);
    } finally {
      setTogglingId(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim()) {
      setFormError(translateText('Promotion name is required.'));
      return;
    }
    const pctVal = discountPct ? parseFloat(discountPct) : 0;
    const amtVal = discountAmount ? parseFloat(discountAmount) : 0;
    if (pctVal <= 0 && amtVal <= 0) {
      setFormError(
        translateText('Enter either a discount percentage or a flat discount amount.')
      );
      return;
    }

    try {
      setCreating(true);
      await createPosPromotionApi({
        name: name.trim(),
        promo_type: promoType,
        discount_pct: pctVal > 0 ? pctVal : undefined,
        discount_amount: amtVal > 0 ? amtVal : undefined,
        start_time: startTime || null,
        end_time: endTime || null,
      });
      toast.success(translateText('Promotion created'));
      setName('');
      setDiscountPct('');
      setDiscountAmount('');
      setStartTime('');
      setEndTime('');
      setShowCreateModal(false);
      await loadPromotions();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to create promotion.');
      setFormError(msg);
      toast.error(msg);
    } finally {
      setCreating(false);
    }
  };

  const formatDiscountBadge = (promo: PosPromotionRow) => {
    if (promo.discount_pct > 0) return `${promo.discount_pct}% ${translateText('OFF')}`;
    if (promo.discount_amount > 0) return `-$${Number(promo.discount_amount).toFixed(2)}`;
    return translateText(PROMO_TYPE_LABELS[promo.promo_type]);
  };

  const activePromotions = promotions.filter((p) => p.is_active);
  const featured = activePromotions[0];

  return (
    <div className={`space-y-1.5 font-sans ${className}`}>
      {loading ? (
        <div className="px-3 py-1.5 rounded-2xl bg-slate-100 border border-slate-200/80 flex items-center gap-2 text-[11px] font-semibold text-slate-500">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
          <span>{translateText('Loading active promotions...')}</span>
        </div>
      ) : errorMsg ? (
        <div className="px-3 py-1.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2 text-[11px] font-semibold text-rose-700">
          <div className="flex items-center gap-1.5 min-w-0">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={loadPromotions}
            className="text-[10px] font-black underline shrink-0 cursor-pointer"
          >
            {translateText('Retry')}
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-amber-200/90 bg-gradient-to-r from-amber-50 via-orange-50/70 to-amber-50 px-3 py-1.5 flex items-center justify-between gap-2 shadow-2xs">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="w-6 h-6 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
              {featured ? (
                <Sparkles className="w-3.5 h-3.5" />
              ) : (
                <Tag className="w-3.5 h-3.5" />
              )}
            </div>
            {featured ? (
              <div className="flex items-center gap-2 min-w-0 flex-wrap">
                <span className="text-[11px] font-black text-amber-950 truncate">
                  {featured.name}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-black whitespace-nowrap">
                  {formatDiscountBadge(featured)}
                </span>
                {featured.start_time && featured.end_time && (
                  <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold text-amber-800">
                    <Clock className="w-3 h-3" />
                    {featured.start_time}–{featured.end_time}
                  </span>
                )}
                {activePromotions.length > 1 && (
                  <span className="text-[10px] font-bold text-amber-700">
                    +{activePromotions.length - 1} {translateText('more')}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-[11px] font-bold text-amber-900 truncate">
                {translateText('No active Happy Hour or BOGO promotions')}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {promotions.length > 0 && (
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="px-2 py-1 rounded-xl bg-white/80 hover:bg-white border border-amber-200 text-amber-900 text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>{translateText('Manage')} ({promotions.length})</span>
                {expanded ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setShowCreateModal(true);
              }}
              className="px-2.5 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
            >
              <Plus className="w-3 h-3" />
              <span>{translateText('Promo')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Expandable Promotions Strip */}
      {expanded && promotions.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-2">
          {promotions.map((promo) => (
            <div
              key={promo.id}
              className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                promo.is_active
                  ? 'bg-amber-50/50 border-amber-200'
                  : 'bg-slate-50 border-slate-200 opacity-75'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-slate-900 truncate">
                    {promo.name}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-slate-900 text-white text-[9px] font-black uppercase">
                    {translateText(PROMO_TYPE_LABELS[promo.promo_type])}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5 text-[10px] font-semibold text-slate-500">
                  <span className="text-amber-700 font-black">
                    {formatDiscountBadge(promo)}
                  </span>
                  {promo.start_time && promo.end_time && (
                    <span className="inline-flex items-center gap-0.5">
                      <Clock className="w-2.5 h-2.5" />
                      {promo.start_time}–{promo.end_time}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                disabled={togglingId === promo.id}
                onClick={() => handleToggle(promo)}
                className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0 ${
                  promo.is_active
                    ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                    : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                }`}
              >
                {togglingId === promo.id ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Power className="w-3 h-3" />
                )}
                <span>
                  {promo.is_active
                    ? translateText('Active')
                    : translateText('Paused')}
                </span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Quick-Create Promotion Modal */}
      {showCreateModal && (
        <Portal>
          <div className="fixed inset-0 z-[9999] cb-modal-backdrop flex items-center justify-center p-4 font-sans select-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={appleSpring}
              className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-200/90 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">
                      {translateText('Create Time-Based Promotion')}
                    </h3>
                    <p className="text-[11px] font-medium text-slate-500">
                      {translateText('Configure Happy Hour, BOGO, or Bundle deal')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  aria-label={translateText('Close')}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {formError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleCreate} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    {translateText('Promotion Name')}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={translateText('e.g. Afternoon Happy Hour')}
                    className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-amber-500 focus:outline-none text-xs font-semibold text-slate-900"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    {translateText('Type')}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['happy_hour', 'bogo', 'bundle'] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setPromoType(type)}
                        className={`py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                          promoType === type
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {translateText(PROMO_TYPE_LABELS[type])}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      {translateText('Discount (%)')}
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      value={discountPct}
                      onChange={(e) => setDiscountPct(e.target.value)}
                      placeholder="0"
                      className="w-full px-3 py-2 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-amber-500 focus:outline-none text-xs font-mono font-bold text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      {translateText('Flat Off ($)')}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={discountAmount}
                      onChange={(e) => setDiscountAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3 py-2 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-amber-500 focus:outline-none text-xs font-mono font-bold text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      {translateText('Start Time')}
                    </label>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-amber-500 focus:outline-none text-xs font-semibold text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      {translateText('End Time')}
                    </label>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-amber-500 focus:outline-none text-xs font-semibold text-slate-900"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 py-2.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    {translateText('Cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="flex-[1.5] py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {creating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    <span>{translateText('Save Promotion')}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        </Portal>
      )}
    </div>
  );
}

export default PosPromotionsBanner;
