/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Financial Suite Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { FileSpreadsheet, Plus, RotateCcw, CheckCircle2, Store, Loader2, Trash2, X } from 'lucide-react';
import { useTranslation, useToast } from '@/components/common';
import { Portal } from '@/components/ui/Portal';
import {
  getFinanceJournalsApi,
  getFinanceAccountsApi,
  createFinanceJournalApi,
  postFinanceJournalApi,
  reverseFinanceJournalApi,
  getFinancePosShiftsApi,
  postFinancePosShiftApi,
  type FinanceJournal,
  type FinanceAccount,
} from '@/lib/api/finance';

interface PosShiftRow {
  id: number;
  opened_at?: string;
  closed_at?: string;
  status: string;
  order_count: number;
  grand_total: number;
  tax_total: number;
  posted_voucher?: string | null;
}

export function FinanceJournalsView() {
  const { translateText, language } = useTranslation();
  const toast = useToast();
  const [subTab, setSubTab] = useState<'journals' | 'pos'>('journals');
  const [journals, setJournals] = useState<FinanceJournal[]>([]);
  const [accounts, setAccounts] = useState<FinanceAccount[]>([]);
  const [shifts, setShifts] = useState<PosShiftRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reverseTarget, setReverseTarget] = useState<FinanceJournal | null>(null);
  const [reverseReason, setReverseReason] = useState('');
  const [reversing, setReversing] = useState(false);

  const [showBuilder, setShowBuilder] = useState(false);
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [reference, setReference] = useState('');
  const [postNow, setPostNow] = useState(true);
  const [lines, setLines] = useState([
    { account_id: '', debit: '', credit: '', description: '' },
    { account_id: '', debit: '', credit: '', description: '' },
  ]);

  useEffect(() => {
    if (!reverseTarget) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !reversing) setReverseTarget(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [reverseTarget, reversing]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [jRes, aRes, sRes] = await Promise.all([
        getFinanceJournalsApi(),
        getFinanceAccountsApi(),
        getFinancePosShiftsApi(),
      ]);
      setJournals(Array.isArray(jRes?.data) ? jRes.data : []);
      setAccounts(Array.isArray(aRes?.data) ? aRes.data : []);
      setShifts(Array.isArray(sRes?.data) ? sRes.data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load journal vouchers.'));
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const totalDebit = lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
  const totalCredit = lines.reduce((s, l) => s + (Number(l.credit) || 0), 0);
  const isBalanced = totalDebit > 0 && Math.abs(totalDebit - totalCredit) < 0.005;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createFinanceJournalApi({
        entry_date: entryDate,
        description,
        reference: reference || undefined,
        post_immediately: postNow,
        lines: lines.map((l) => ({
          account_id: Number(l.account_id),
          debit: Number(l.debit || 0),
          credit: Number(l.credit || 0),
          description: l.description || undefined,
        })),
      });
      setShowBuilder(false);
      setDescription('');
      setReference('');
      setLines([
        { account_id: '', debit: '', credit: '', description: '' },
        { account_id: '', debit: '', credit: '', description: '' },
      ]);
      toast.success(translateText('Journal voucher saved.'));
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to save journal voucher.');
      setError(msg);
      toast.error(msg);
    }
  };

  const handlePost = async (id: number) => {
    setError(null);
    try {
      await postFinanceJournalApi(id);
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to post journal.');
      setError(msg);
      toast.error(msg);
    }
  };

  const handleSubmitReverse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reverseTarget) return;
    const reason = reverseReason.trim();
    if (!reason) {
      toast.error(translateText('Please enter a reversal reason.'));
      return;
    }
    setError(null);
    setReversing(true);
    try {
      await reverseFinanceJournalApi(reverseTarget.id, reason);
      toast.success(translateText('Reversing voucher posted.'));
      setReverseTarget(null);
      setReverseReason('');
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to reverse journal.');
      setError(msg);
      toast.error(msg);
    } finally {
      setReversing(false);
    }
  };

  const handlePostShift = async (shiftId: number) => {
    setError(null);
    try {
      await postFinancePosShiftApi(shiftId);
      toast.success(`${translateText('Posted POS shift to GL')}: #${shiftId}`);
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to post POS shift.');
      setError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('journals')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
              subTab === 'journals'
                ? 'bg-brand text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            {translateText('Journal Vouchers')}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('pos')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
              subTab === 'pos'
                ? 'bg-brand text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            {translateText('POS-to-GL Auto-Post')}
          </button>
        </div>
        {subTab === 'journals' && (
          <button
            type="button"
            onClick={() => setShowBuilder((v) => !v)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white hover:bg-brand-hover flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            {translateText('New Journal Voucher')}
          </button>
        )}
      </div>

      {error && (
        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          {error}
        </div>
      )}

      {subTab === 'journals' ? (
        <>
          {showBuilder && (
            <form onSubmit={handleSubmit} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <input
                  required
                  type="date"
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
                <input
                  required
                  placeholder={translateText('Description')}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
                <input
                  placeholder={translateText('Reference')}
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="space-y-1.5">
                {lines.map((l, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <select
                      required
                      value={l.account_id}
                      onChange={(e) => setLines(lines.map((x, i) => (i === idx ? { ...x, account_id: e.target.value } : x)))}
                      className="col-span-5 px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      <option value="">{translateText('Select Account')}</option>
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.code} - {language === 'km' && a.name_km ? a.name_km : a.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder={translateText('Debit')}
                      value={l.debit}
                      onChange={(e) =>
                        setLines(
                          lines.map((x, i) =>
                            i === idx ? { ...x, debit: e.target.value, credit: e.target.value ? '' : x.credit } : x
                          )
                        )
                      }
                      className="col-span-2 px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-right font-mono"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder={translateText('Credit')}
                      value={l.credit}
                      onChange={(e) =>
                        setLines(
                          lines.map((x, i) =>
                            i === idx ? { ...x, credit: e.target.value, debit: e.target.value ? '' : x.debit } : x
                          )
                        )
                      }
                      className="col-span-2 px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-right font-mono"
                    />
                    <input
                      placeholder={translateText('Memo')}
                      value={l.description}
                      onChange={(e) => setLines(lines.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)))}
                      className="col-span-2 px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      disabled={lines.length <= 2}
                      onClick={() => setLines(lines.filter((_, i) => i !== idx))}
                      className="col-span-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-30 flex justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setLines([...lines, { account_id: '', debit: '', credit: '', description: '' }])}
                    className="text-brand font-bold hover:underline cursor-pointer"
                  >
                    + {translateText('Add Line')}
                  </button>
                  <label className="flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
                    <input type="checkbox" checked={postNow} onChange={(e) => setPostNow(e.target.checked)} />
                    {translateText('Post immediately')}
                  </label>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-mono font-bold tabular-nums text-slate-800 dark:text-slate-200">
                    {translateText('Debit')}: ${totalDebit.toFixed(2)} | {translateText('Credit')}: ${totalCredit.toFixed(2)}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isBalanced
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {translateText(isBalanced ? 'Balanced' : 'Unbalanced')}
                  </span>
                  <button
                    type="submit"
                    disabled={!isBalanced}
                    className="px-3.5 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold disabled:opacity-40 cursor-pointer transition-colors"
                  >
                    {translateText('Save Voucher')}
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Voucher')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Date')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Description')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Amount')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Status')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center">
                      <Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" />
                    </td>
                  </tr>
                ) : journals.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400 dark:text-slate-500">
                      {translateText('No journal vouchers recorded yet.')}
                    </td>
                  </tr>
                ) : (
                  journals.map((j) => (
                    <tr key={j.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-3 py-2 font-mono font-bold text-slate-900 dark:text-slate-100">{j.voucher_number}</td>
                      <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{j.entry_date}</td>
                      <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">{j.description}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                        ${Number(j.total_debit).toFixed(2)}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            j.status === 'posted'
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                              : j.status === 'reversed'
                                ? 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {translateText(j.status)}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right space-x-1">
                        {j.status === 'draft' && (
                          <button
                            type="button"
                            onClick={() => handlePost(j.id)}
                            className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/50 inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {translateText('Post')}
                          </button>
                        )}
                        {j.status === 'posted' && (
                          <button
                            type="button"
                            onClick={() => {
                              setReverseTarget(j);
                              setReverseReason('');
                            }}
                            className="px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 font-bold hover:bg-rose-100 dark:hover:bg-rose-900/50 inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <RotateCcw className="w-3 h-3" />
                            {translateText('Reverse')}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Shift ID')}</th>
                <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Status')}</th>
                <th className="px-3 py-2 text-right font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Orders')}</th>
                <th className="px-3 py-2 text-right font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Grand Total')}</th>
                <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('GL Voucher')}</th>
                <th className="px-3 py-2 text-right font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {shifts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 dark:text-slate-500">
                    {translateText('No POS shifts found.')}
                  </td>
                </tr>
              ) : (
                shifts.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-3 py-2 font-mono font-bold text-slate-900 dark:text-slate-100">#{s.id}</td>
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{translateText(s.status)}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-slate-800 dark:text-slate-200">{s.order_count}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                      ${Number(s.grand_total).toFixed(2)}
                    </td>
                    <td className="px-3 py-2 font-mono text-xs text-slate-600 dark:text-slate-400">{s.posted_voucher || '-'}</td>
                    <td className="px-3 py-2 text-right">
                      {!s.posted_voucher && s.grand_total > 0 && (
                        <button
                          type="button"
                          onClick={() => handlePostShift(s.id)}
                          className="px-2.5 py-1 rounded-lg bg-brand hover:bg-brand-hover text-white font-bold text-[11px] cursor-pointer transition-colors"
                        >
                          {translateText('Post to GL')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Reversal Reason Modal */}
      {reverseTarget && (
        <Portal>
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget && !reversing) setReverseTarget(null);
            }}
            className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 font-sans"
          >
            <form
              onSubmit={handleSubmitReverse}
              className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/60 flex items-center justify-between">
                <div>
                  <h4 className="font-black text-sm text-slate-900 dark:text-slate-100">
                    {translateText('Reverse Journal Voucher')}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    {reverseTarget.voucher_number} · ${Number(reverseTarget.total_debit).toFixed(2)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => !reversing && setReverseTarget(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {translateText('Reason for reversing this journal entry:')}
                  </label>
                  <textarea
                    rows={3}
                    required
                    autoFocus
                    value={reverseReason}
                    onChange={(e) => setReverseReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-brand"
                  />
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setReverseTarget(null)}
                    disabled={reversing}
                    className="flex-1 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {translateText('Cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={reversing}
                    className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {reversing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{translateText('Confirm Reversal')}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </Portal>
      )}
    </div>
  );
}
