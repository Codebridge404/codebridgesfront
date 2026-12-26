/**
 * Author: Antigravity Team
 * Date: 2026-12-19
 * Task: POS Frontend Part A - FE #33 Loyalty VIP Tiers & Points Redemption Modal
 */

'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Crown,
  X,
  Search,
  Sparkles,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Phone,
  Mail,
  UserCheck,
} from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation, useToast } from '@/components/common';
import { appleSpring } from '@/lib/animations';
import {
  PosLoyaltyCustomer,
  lookupPosLoyaltyCustomerApi,
  redeemPosLoyaltyPointsApi,
} from '@/lib/api/posSuite';

export interface PosLoyaltyCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  saleId?: number | null;
  onSelectCustomer?: (customer: PosLoyaltyCustomer) => void;
  onPointsRedeemed?: (payload: {
    customer: PosLoyaltyCustomer;
    points: number;
  }) => void;
}

const TIER_STYLES: Record<PosLoyaltyCustomer['tier'], string> = {
  Standard: 'bg-slate-100 text-slate-700 border-slate-200',
  Silver: 'bg-sky-50 text-sky-700 border-sky-200',
  Gold: 'bg-amber-50 text-amber-800 border-amber-300',
  Platinum: 'bg-purple-50 text-purple-800 border-purple-300',
};

export function PosLoyaltyCardModal({
  isOpen,
  onClose,
  saleId = null,
  onSelectCustomer,
  onPointsRedeemed,
}: PosLoyaltyCardModalProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<PosLoyaltyCustomer[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [selected, setSelected] = useState<PosLoyaltyCustomer | null>(null);
  const [redeemPoints, setRedeemPoints] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) {
      setErrorMsg(translateText('Enter a phone number, name, or email to search.'));
      return;
    }

    try {
      setSearching(true);
      setErrorMsg(null);
      setSuccessMsg(null);
      setHasSearched(true);
      const res = await lookupPosLoyaltyCustomerApi(cleaned);
      const list = Array.isArray(res?.data) ? res.data : [];
      setResults(list);
      setSelected(list.length === 1 ? list[0] : null);
      if (list.length === 1) {
        setRedeemPoints(list[0].points > 0 ? String(list[0].points) : '');
      } else {
        setRedeemPoints('');
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to search loyalty customers.');
      setErrorMsg(msg);
      setResults([]);
      setSelected(null);
    } finally {
      setSearching(false);
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const pts = Math.floor(Number(redeemPoints));
    if (!Number.isFinite(pts) || pts <= 0) {
      setErrorMsg(translateText('Enter a positive number of points to redeem.'));
      return;
    }
    if (pts > selected.points) {
      setErrorMsg(translateText('Points exceed customer available balance.'));
      return;
    }

    try {
      setRedeeming(true);
      await redeemPosLoyaltyPointsApi({
        customer_id: selected.id,
        points: pts,
        sale_id: saleId,
      });
      const ratio = selected.points > 0 ? selected.cash_value / selected.points : 0;
      const nextPoints = Math.max(0, selected.points - pts);
      const nextCashValue = Number((nextPoints * ratio).toFixed(2));
      const updatedCustomer: PosLoyaltyCustomer = {
        ...selected,
        points: nextPoints,
        cash_value: nextCashValue,
      };
      setSelected(updatedCustomer);
      setResults((prev) =>
        prev.map((c) => (c.id === updatedCustomer.id ? updatedCustomer : c))
      );
      setRedeemPoints('');
      setSuccessMsg(
        `${translateText('Redeemed')} ${pts} ${translateText('points for')} ${selected.name}`
      );
      toast.success(translateText('Loyalty points discount applied'));
      onPointsRedeemed?.({ customer: updatedCustomer, points: pts });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to redeem loyalty points.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setRedeeming(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Portal>
      <div className="fixed inset-0 z-[9999] cb-modal-backdrop flex items-center justify-center p-4 font-sans select-none">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={appleSpring}
          className="bg-white w-full max-w-lg rounded-3xl p-6 shadow-2xl border border-slate-200/90 space-y-4 max-h-[92vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center">
                <Crown className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  {translateText('Loyalty VIP & Points')}
                </h3>
                <p className="text-[11px] font-medium text-slate-500">
                  {translateText('Search member profile and redeem rewards')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={translateText('Close')}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={translateText('Phone, name, or email...')}
                className="w-full pl-9 pr-3 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-amber-500 focus:outline-none text-xs font-semibold text-slate-900"
                autoFocus
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-4 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {searching ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              <span>{translateText('Search')}</span>
            </button>
          </form>

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Results List */}
          {hasSearched && results.length === 0 && !searching && !errorMsg && (
            <div className="p-6 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-xs font-semibold text-slate-500">
              {translateText('No loyalty customers matched your search.')}
            </div>
          )}

          {results.length > 1 && (
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {results.map((cust) => {
                const isSelected = selected?.id === cust.id;
                return (
                  <button
                    key={cust.id}
                    type="button"
                    onClick={() => {
                      setSelected(cust);
                      setRedeemPoints(cust.points > 0 ? String(cust.points) : '');
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className={`w-full p-2.5 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-50 border-amber-400'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-black text-slate-900 truncate">
                        {cust.name}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-500 truncate">
                        {cust.phone || cust.email || translateText('Member')}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${TIER_STYLES[cust.tier]}`}
                      >
                        {translateText(cust.tier)}
                      </span>
                      <span className="text-xs font-mono font-black text-amber-700">
                        {cust.points} pts
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Selected Customer Profile Card */}
          {selected && (
            <div className="space-y-4">
              <div className="p-4 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 text-white space-y-3 shadow-lg">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-base font-black truncate">
                        {selected.name}
                      </h4>
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-[10px] font-black ${TIER_STYLES[selected.tier]}`}
                      >
                        {translateText(selected.tier)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-300 flex-wrap">
                      {selected.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {selected.phone}
                        </span>
                      )}
                      {selected.email && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <Mail className="w-3 h-3" />
                          {selected.email}
                        </span>
                      )}
                    </div>
                  </div>
                  {onSelectCustomer && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCustomer(selected);
                        toast.success(
                          `${selected.name} ${translateText('attached to order')}`
                        );
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[10px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{translateText('Attach')}</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/15">
                  <div className="p-2.5 rounded-2xl bg-white/10">
                    <div className="text-[10px] text-slate-300 font-semibold uppercase">
                      {translateText('Points Balance')}
                    </div>
                    <div className="text-xl font-mono font-black text-amber-400">
                      {selected.points.toLocaleString()}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-2xl bg-white/10">
                    <div className="text-[10px] text-slate-300 font-semibold uppercase">
                      {translateText('Cash Value')}
                    </div>
                    <div className="text-xl font-mono font-black text-emerald-400">
                      ${Number(selected.cash_value).toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>

              {/* 1-Tap Apply Points Discount */}
              <form
                onSubmit={handleRedeem}
                className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2.5"
              >
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
                  {translateText('Redeem Points Toward Order')}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max={selected.points}
                    step="1"
                    value={redeemPoints}
                    onChange={(e) => setRedeemPoints(e.target.value)}
                    placeholder={translateText('Points to redeem')}
                    className="flex-1 px-3 py-2 rounded-xl border border-amber-300 bg-white text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-amber-600"
                  />
                  <button
                    type="button"
                    onClick={() => setRedeemPoints(String(selected.points))}
                    className="px-2.5 py-2 rounded-xl bg-white border border-amber-300 text-amber-800 text-[10px] font-black cursor-pointer hover:bg-amber-100"
                  >
                    {translateText('MAX')}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={redeeming || selected.points <= 0}
                  className="w-full py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 transition-all"
                >
                  {redeeming ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>{translateText('Apply Points Discount')}</span>
                </button>
              </form>
            </div>
          )}
        </motion.div>
      </div>
    </Portal>
  );
}

export default PosLoyaltyCardModal;
