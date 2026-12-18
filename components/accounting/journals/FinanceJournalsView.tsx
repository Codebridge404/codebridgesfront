/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Financial-Phase-1-4 - Bilingual Double-Entry Journals (#6) & POS-to-GL Auto-Poster (#13)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { FileSpreadsheet, Plus, RotateCcw, CheckCircle2, Store, Loader2, Trash2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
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
  const [subTab, setSubTab] = useState<'journals' | 'pos'>('journals');
  const [journals, setJournals] = useState<FinanceJournal[]>([]);
  const [accounts, setAccounts] = useState<FinanceAccount[]>([]);
  const [shifts, setShifts] = useState<PosShiftRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [showBuilder, setShowBuilder] = useState(false);
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [reference, setReference] = useState('');
  const [postNow, setPostNow] = useState(true);
  const [lines, setLines] = useState([
    { account_id: '', debit: '', credit: '', description: '' },
    { account_id: '', debit: '', credit: '', description: '' },
  ]);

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
    setNotice(null);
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
      setNotice(translateText('Journal voucher saved.'));
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to save journal voucher.'));
    }
  };

  const handlePost = async (id: number) => {
    setError(null);
    try {
      await postFinanceJournalApi(id);
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to post journal.'));
    }
  };

  const handleReverse = async (id: number) => {
    const raw = window.prompt(translateText('Reason for reversing this journal entry:'));
    if (raw === null) return;
    const reason = raw.trim();
    if (!reason) {
      setError(translateText('Please enter a reversal reason.'));
      return;
    }
    setError(null);
    try {
      await reverseFinanceJournalApi(id, reason);
      setNotice(translateText('Reversing voucher posted.'));
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to reverse journal.'));
    }
  };

  const handlePostShift = async (shiftId: number) => {
    setError(null);
    setNotice(null);
    try {
      await postFinancePosShiftApi(shiftId);
      setNotice(`${translateText('Posted POS shift to GL')}: #${shiftId}`);
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to post POS shift.'));
    }
  };

  return (
    <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setSubTab('journals')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${subTab === 'journals' ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600'}`}>
            <FileSpreadsheet className="w-3.5 h-3.5" />
            {translateText('Journal Vouchers')}
          </button>
          <button type="button" onClick={() => setSubTab('pos')} className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${subTab === 'pos' ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600'}`}>
            <Store className="w-3.5 h-3.5" />
            {translateText('POS-to-GL Auto-Post')}
          </button>
        </div>
        {subTab === 'journals' && (
          <button type="button" onClick={() => setShowBuilder((v) => !v)} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white hover:bg-brand-hover flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" />
            {translateText('New Journal Voucher')}
          </button>
        )}
      </div>

      {error && <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}
      {notice && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">{notice}</div>}

      {subTab === 'journals' ? (
        <>
          {showBuilder && (
            <form onSubmit={handleSubmit} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <input required type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
                <input required placeholder={translateText('Description')} value={description} onChange={(e) => setDescription(e.target.value)} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
                <input placeholder={translateText('Reference')} value={reference} onChange={(e) => setReference(e.target.value)} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
              </div>
              <div className="space-y-1.5">
                {lines.map((l, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <select required value={l.account_id} onChange={(e) => setLines(lines.map((x, i) => i === idx ? { ...x, account_id: e.target.value } : x))} className="col-span-5 px-2 py-1.5 text-xs border rounded-xl bg-white">
                      <option value="">{translateText('Select Account')}</option>
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>{a.code} - {language === 'km' && a.name_km ? a.name_km : a.name}</option>
                      ))}
                    </select>
                    <input type="number" step="0.01" min="0" placeholder={translateText('Debit')} value={l.debit} onChange={(e) => setLines(lines.map((x, i) => i === idx ? { ...x, debit: e.target.value, credit: e.target.value ? '' : x.credit } : x))} className="col-span-2 px-2 py-1.5 text-xs border rounded-xl bg-white text-right font-mono" />
                    <input type="number" step="0.01" min="0" placeholder={translateText('Credit')} value={l.credit} onChange={(e) => setLines(lines.map((x, i) => i === idx ? { ...x, credit: e.target.value, debit: e.target.value ? '' : x.debit } : x))} className="col-span-2 px-2 py-1.5 text-xs border rounded-xl bg-white text-right font-mono" />
                    <input placeholder={translateText('Memo')} value={l.description} onChange={(e) => setLines(lines.map((x, i) => i === idx ? { ...x, description: e.target.value } : x))} className="col-span-2 px-2 py-1.5 text-xs border rounded-xl bg-white" />
                    <button type="button" disabled={lines.length <= 2} onClick={() => setLines(lines.filter((_, i) => i !== idx))} className="col-span-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 flex justify-center">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                <div className="flex items-center gap-3 text-xs">
                  <button type="button" onClick={() => setLines([...lines, { account_id: '', debit: '', credit: '', description: '' }])} className="text-brand font-bold hover:underline">+ {translateText('Add Line')}</button>
                  <label className="flex items-center gap-1.5 font-semibold text-slate-600">
                    <input type="checkbox" checked={postNow} onChange={(e) => setPostNow(e.target.checked)} />
                    {translateText('Post immediately')}
                  </label>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-mono font-bold">{translateText('Debit')}: ${totalDebit.toFixed(2)} | {translateText('Credit')}: ${totalCredit.toFixed(2)}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isBalanced ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                    {translateText(isBalanced ? 'Balanced' : 'Unbalanced')}
                  </span>
                  <button type="submit" disabled={!isBalanced} className="px-3.5 py-1.5 rounded-xl bg-brand text-white font-bold disabled:opacity-40">{translateText('Save Voucher')}</button>
                </div>
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Voucher')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Date')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Description')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 uppercase">{translateText('Amount')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Status')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 uppercase">{translateText('Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={6} className="py-8 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" /></td></tr>
                ) : journals.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-slate-400">{translateText('No journal vouchers recorded yet.')}</td></tr>
                ) : journals.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono font-bold text-slate-900">{j.voucher_number}</td>
                    <td className="px-3 py-2 text-slate-600">{j.entry_date}</td>
                    <td className="px-3 py-2 font-medium text-slate-800">{j.description}</td>
                    <td className="px-3 py-2 text-right font-mono font-bold">${Number(j.total_debit).toFixed(2)}</td>
                    <td className="px-3 py-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${j.status === 'posted' ? 'bg-emerald-100 text-emerald-700' : j.status === 'reversed' ? 'bg-slate-200 text-slate-600' : 'bg-amber-100 text-amber-700'}`}>
                        {translateText(j.status)}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right space-x-1">
                      {j.status === 'draft' && (
                        <button type="button" onClick={() => handlePost(j.id)} className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold hover:bg-emerald-100 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />{translateText('Post')}
                        </button>
                      )}
                      {j.status === 'posted' && (
                        <button type="button" onClick={() => handleReverse(j.id)} className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold hover:bg-rose-100 inline-flex items-center gap-1">
                          <RotateCcw className="w-3 h-3" />{translateText('Reverse')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Shift ID')}</th>
                <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Status')}</th>
                <th className="px-3 py-2 text-right font-bold text-slate-500 uppercase">{translateText('Orders')}</th>
                <th className="px-3 py-2 text-right font-bold text-slate-500 uppercase">{translateText('Grand Total')}</th>
                <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('GL Voucher')}</th>
                <th className="px-3 py-2 text-right font-bold text-slate-500 uppercase">{translateText('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shifts.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-slate-400">{translateText('No POS shifts found.')}</td></tr>
              ) : shifts.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2 font-mono font-bold">#{s.id}</td>
                  <td className="px-3 py-2">{translateText(s.status)}</td>
                  <td className="px-3 py-2 text-right">{s.order_count}</td>
                  <td className="px-3 py-2 text-right font-mono font-bold">${Number(s.grand_total).toFixed(2)}</td>
                  <td className="px-3 py-2 font-mono text-xs">{s.posted_voucher || '-'}</td>
                  <td className="px-3 py-2 text-right">
                    {!s.posted_voucher && s.grand_total > 0 && (
                      <button type="button" onClick={() => handlePostShift(s.id)} className="px-2.5 py-1 rounded-lg bg-brand text-white font-bold text-[11px]">
                        {translateText('Post to GL')}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
