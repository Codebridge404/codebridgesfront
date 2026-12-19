/**
 * Author: Antigravity Team
 * Date: 2026-12-19
 * Task: POS Frontend Part A - FE #30 Gift Card & Store Credit Drawer
 */

'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Gift,
  X,
  Search,
  PlusCircle,
  CreditCard,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation, useToast } from '@/components/common';
import { sheetSpring } from '@/lib/animations';
import {
  PosGiftCardRow,
  lookupPosGiftCardApi,
  issuePosGiftCardApi,
  redeemPosStoreCreditApi,
} from '@/lib/api/posSuite';

export interface PosGiftCardDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  saleId?: number | null;
  onRedeemed?: (payload: { code: string; amount: number }) => void;
}

type DrawerTab = 'lookup' | 'issue' | 'redeem';

const CARD_CODE_REGEX = /^[A-Za-z0-9-]{6,32}$/;
const NUMERIC_PIN_REGEX = /^\d{4,8}$/;

export function PosGiftCardDrawer({
  isOpen,
  onClose,
  saleId = null,
  onRedeemed,
}: PosGiftCardDrawerProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [tab, setTab] = useState<DrawerTab>('lookup');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Lookup state
  const [lookupCode, setLookupCode] = useState('');
  const [foundCard, setFoundCard] = useState<PosGiftCardRow | null>(null);

  // Issue state
  const [issueCode, setIssueCode] = useState('');
  const [issueBalance, setIssueBalance] = useState('');
  const [issuePin, setIssuePin] = useState('');
  const [issueCurrency, setIssueCurrency] = useState('USD');
  const [issueExpiry, setIssueExpiry] = useState('');

  // Redeem state
  const [redeemCode, setRedeemCode] = useState('');
  const [redeemPin, setRedeemPin] = useState('');
  const [redeemAmount, setRedeemAmount] = useState('');
  const [redeemNotes, setRedeemNotes] = useState('');

  const resetMessages = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleTabChange = (nextTab: DrawerTab) => {
    setTab(nextTab);
    resetMessages();
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    const cleaned = lookupCode.trim();
    if (!CARD_CODE_REGEX.test(cleaned)) {
      setErrorMsg(
        translateText('Enter a valid gift card code (6–32 characters or 16 digits).')
      );
      return;
    }

    try {
      setLoading(true);
      const res = await lookupPosGiftCardApi(cleaned);
      if (res?.data) {
        setFoundCard(res.data);
      } else {
        setFoundCard(null);
        setErrorMsg(translateText('Gift card not found.'));
      }
    } catch (err: unknown) {
      setFoundCard(null);
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to look up gift card.');
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    const cleanedCode = issueCode.trim();
    if (cleanedCode && !CARD_CODE_REGEX.test(cleanedCode)) {
      setErrorMsg(
        translateText('Card code must be 6–32 alphanumeric characters (or 16 digits).')
      );
      return;
    }

    const amount = parseFloat(issueBalance);
    if (!Number.isFinite(amount) || amount <= 0) {
      setErrorMsg(translateText('Initial balance must be greater than $0.'));
      return;
    }

    if (!NUMERIC_PIN_REGEX.test(issuePin.trim())) {
      setErrorMsg(translateText('PIN must be 4–8 numeric digits.'));
      return;
    }

    try {
      setLoading(true);
      const res = (await issuePosGiftCardApi({
        code: cleanedCode || undefined,
        initial_balance: amount,
        currency: issueCurrency,
        pin: issuePin.trim(),
        expires_at: issueExpiry || null,
      })) as { data?: PosGiftCardRow };
      const createdCode = res?.data?.code || cleanedCode;
      setSuccessMsg(
        `${translateText('Gift card issued')}: ${createdCode} (${issueCurrency} ${amount.toFixed(2)})`
      );
      toast.success(translateText('Gift card issued successfully'));
      if (res?.data) {
        setFoundCard(res.data);
      }
      setIssueCode('');
      setIssueBalance('');
      setIssuePin('');
      setIssueExpiry('');
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to issue gift card.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    const cleanedCode = redeemCode.trim();
    if (!CARD_CODE_REGEX.test(cleanedCode)) {
      setErrorMsg(
        translateText('Enter a valid gift card code (6–32 characters or 16 digits).')
      );
      return;
    }

    if (!NUMERIC_PIN_REGEX.test(redeemPin.trim())) {
      setErrorMsg(translateText('PIN must be 4–8 numeric digits.'));
      return;
    }

    const amount = parseFloat(redeemAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setErrorMsg(translateText('Redemption amount must be greater than $0.'));
      return;
    }

    try {
      setLoading(true);
      await redeemPosStoreCreditApi({
        code: cleanedCode,
        pin: redeemPin.trim(),
        amount,
        sale_id: saleId,
        notes: redeemNotes.trim() || null,
      });
      setSuccessMsg(
        `${translateText('Redeemed')} $${amount.toFixed(2)} ${translateText('from card')} ${cleanedCode}`
      );
      toast.success(translateText('Store credit redeemed successfully'));
      onRedeemed?.({ code: cleanedCode, amount });
      setRedeemAmount('');
      setRedeemPin('');
      setRedeemNotes('');
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to redeem gift card.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Portal>
      <div className="fixed inset-0 z-[9999] cb-modal-backdrop flex justify-end font-sans select-none">
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={sheetSpring}
          className="bg-white w-full max-w-md h-full shadow-2xl border-l border-slate-200 flex flex-col"
        >
          {/* Header */}
          <div className="p-5 border-b border-slate-100 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 border border-purple-200 flex items-center justify-center">
                <Gift className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  {translateText('Gift Cards & Store Credit')}
                </h3>
                <p className="text-[11px] font-medium text-slate-500">
                  {translateText('Check balance, issue new card, or redeem')}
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

          {/* 3 Tabs */}
          <div className="px-5 pt-4 shrink-0">
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100 border border-slate-200/80">
              {(
                [
                  { id: 'lookup', label: 'Lookup', icon: Search },
                  { id: 'issue', label: 'Issue', icon: PlusCircle },
                  { id: 'redeem', label: 'Redeem', icon: CreditCard },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleTabChange(id)}
                    className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      active
                        ? 'bg-white text-purple-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{translateText(label)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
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

            {tab === 'lookup' && (
              <form onSubmit={handleLookup} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    {translateText('Gift Card Code (16 Digits or Code)')}
                  </label>
                  <input
                    type="text"
                    value={lookupCode}
                    onChange={(e) => setLookupCode(e.target.value)}
                    placeholder={translateText('Enter card code')}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-500 focus:outline-none text-sm font-mono font-bold text-slate-900"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  <span>{translateText('Check Balance')}</span>
                </button>

                {foundCard && (
                  <div className="p-4 rounded-3xl bg-gradient-to-br from-purple-600 to-indigo-700 text-white shadow-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-purple-100">
                        {translateText('Gift Card')}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase">
                        {translateText(foundCard.status)}
                      </span>
                    </div>
                    <div className="font-mono text-base font-black tracking-widest">
                      {foundCard.code}
                    </div>
                    <div className="flex items-end justify-between pt-2 border-t border-white/20">
                      <div>
                        <div className="text-[10px] text-purple-200 font-semibold">
                          {translateText('Available Balance')}
                        </div>
                        <div className="text-2xl font-mono font-black">
                          {foundCard.currency} {Number(foundCard.balance).toFixed(2)}
                        </div>
                      </div>
                      {foundCard.expires_at && (
                        <div className="text-[10px] text-purple-100 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>{foundCard.expires_at.slice(0, 10)}</span>
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setRedeemCode(foundCard.code);
                        handleTabChange('redeem');
                      }}
                      className="w-full py-2 rounded-xl bg-white text-purple-700 text-xs font-black hover:bg-purple-50 cursor-pointer transition-colors"
                    >
                      {translateText('Redeem This Card')}
                    </button>
                  </div>
                )}
              </form>
            )}

            {tab === 'issue' && (
              <form onSubmit={handleIssue} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    {translateText('Custom Card Code (Optional)')}
                  </label>
                  <input
                    type="text"
                    value={issueCode}
                    onChange={(e) => setIssueCode(e.target.value)}
                    placeholder={translateText('Leave blank to auto-generate')}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-500 focus:outline-none text-xs font-mono font-bold text-slate-900"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="col-span-2 space-y-1">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      {translateText('Initial Balance')}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={issueBalance}
                      onChange={(e) => setIssueBalance(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-500 focus:outline-none text-sm font-mono font-bold text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      {translateText('Currency')}
                    </label>
                    <select
                      value={issueCurrency}
                      onChange={(e) => setIssueCurrency(e.target.value)}
                      className="w-full px-2.5 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-500 focus:outline-none text-xs font-bold text-slate-900"
                    >
                      <option value="USD">USD</option>
                      <option value="KHR">KHR</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      {translateText('Numeric PIN (4–8 Digits)')}
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={8}
                      required
                      value={issuePin}
                      onChange={(e) =>
                        setIssuePin(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="••••"
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-500 focus:outline-none text-sm font-mono font-bold text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      {translateText('Expiry Date')}
                    </label>
                    <input
                      type="date"
                      value={issueExpiry}
                      onChange={(e) => setIssueExpiry(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-500 focus:outline-none text-xs font-semibold text-slate-900"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <PlusCircle className="w-4 h-4" />
                  )}
                  <span>{translateText('Issue Gift Card')}</span>
                </button>
              </form>
            )}

            {tab === 'redeem' && (
              <form onSubmit={handleRedeem} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    {translateText('Gift Card Code')}
                  </label>
                  <input
                    type="text"
                    required
                    value={redeemCode}
                    onChange={(e) => setRedeemCode(e.target.value)}
                    placeholder={translateText('16-digit card code')}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-500 focus:outline-none text-sm font-mono font-bold text-slate-900"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      {translateText('PIN (4–8 Digits)')}
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={8}
                      required
                      value={redeemPin}
                      onChange={(e) =>
                        setRedeemPin(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="••••"
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-500 focus:outline-none text-sm font-mono font-bold text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      {translateText('Redeem Amount ($)')}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={redeemAmount}
                      onChange={(e) => setRedeemAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-500 focus:outline-none text-sm font-mono font-bold text-slate-900"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    {translateText('Notes (Optional)')}
                  </label>
                  <input
                    type="text"
                    value={redeemNotes}
                    onChange={(e) => setRedeemNotes(e.target.value)}
                    placeholder={translateText('Counter redemption reference')}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-500 focus:outline-none text-xs font-semibold text-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CreditCard className="w-4 h-4" />
                  )}
                  <span>{translateText('Redeem Store Credit')}</span>
                </button>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </Portal>
  );
}

export default PosGiftCardDrawer;
