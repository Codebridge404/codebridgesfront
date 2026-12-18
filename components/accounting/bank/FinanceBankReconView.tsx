/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Financial-Phase-2-4 - Bilingual Bank Statement Import (#10) & Inter-Branch Transfers (#18)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Landmark, Upload, ArrowLeftRight, CheckCircle2, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
import {
  getBankStatementsApi,
  importBankStatementApi,
  matchBankStatementApi,
  getFinanceAccountsApi,
  getFinanceJournalsApi,
  createInterbranchTransferApi,
  type BankStatementLine,
  type FinanceAccount,
  type FinanceJournal,
} from '@/lib/api/finance';

export function FinanceBankReconView({ bankAccounts }: { bankAccounts: Array<{ id: number; bank_name?: string; account_name?: string; account_number?: string }> }) {
  const { translateText } = useTranslation();
  const [selectedBankId, setSelectedBankId] = useState<number | ''>('');
  const [lines, setLines] = useState<BankStatementLine[]>([]);
  const [accounts, setAccounts] = useState<FinanceAccount[]>([]);
  const [journals, setJournals] = useState<FinanceJournal[]>([]);
  const [selectedJournalIds, setSelectedJournalIds] = useState<Record<number, string>>({});
  const [csvText, setCsvText] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [xfer, setXfer] = useState({
    from_account_id: '',
    to_account_id: '',
    amount: '',
    entry_date: new Date().toISOString().slice(0, 10),
    description: '',
  });

  useEffect(() => {
    if (!selectedBankId && bankAccounts.length > 0) {
      setSelectedBankId(bankAccounts[0].id);
    }
  }, [bankAccounts, selectedBankId]);

  useEffect(() => {
    let active = true;
    void Promise.allSettled([
      getFinanceAccountsApi({ type: 'asset' }),
      getFinanceJournalsApi({ status: 'posted' }),
    ]).then(([accRes, jrnRes]) => {
      if (!active) return;
      if (accRes.status === 'fulfilled') {
        setAccounts(Array.isArray(accRes.value?.data) ? accRes.value.data : []);
      } else {
        setError(
          accRes.reason instanceof Error
            ? accRes.reason.message
            : translateText('Failed to load asset accounts.')
        );
      }
      if (jrnRes.status === 'fulfilled') {
        setJournals(Array.isArray(jrnRes.value?.data) ? jrnRes.value.data : []);
      } else {
        setError(
          jrnRes.reason instanceof Error
            ? jrnRes.reason.message
            : translateText('Failed to load posted journals.')
        );
      }
    });
    return () => {
      active = false;
    };
  }, [translateText]);

  const loadStatements = useCallback(async () => {
    if (!selectedBankId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getBankStatementsApi(Number(selectedBankId));
      setLines(Array.isArray(res?.data) ? res.data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load bank statements.'));
    } finally {
      setLoading(false);
    }
  }, [selectedBankId, translateText]);

  useEffect(() => {
    void loadStatements();
  }, [loadStatements]);

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBankId || !csvText.trim()) return;
    setError(null);
    try {
      const res = await importBankStatementApi(Number(selectedBankId), csvText);
      setNotice(`${translateText('Imported statement lines')}: ${res?.inserted ?? 0} (${translateText('Auto-matched')}: ${res?.auto_matched ?? 0})`);
      setCsvText('');
      setShowImport(false);
      await loadStatements();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to import statement CSV.'));
    }
  };

  const handleMatchToggle = async (line: BankStatementLine) => {
    setError(null);
    try {
      if (line.status === 'matched') {
        await matchBankStatementApi(line.id, { status: 'unmatched', journal_id: null });
      } else {
        const chosen = selectedJournalIds[line.id];
        const journalId = chosen ? Number(chosen) : null;
        await matchBankStatementApi(line.id, {
          status: 'matched',
          ...(journalId ? { journal_id: journalId } : {}),
        });
      }
      await loadStatements();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to update statement line.'));
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createInterbranchTransferApi({
        from_account_id: Number(xfer.from_account_id),
        to_account_id: Number(xfer.to_account_id),
        amount: Number(xfer.amount),
        entry_date: xfer.entry_date,
        description: xfer.description,
      });
      setShowTransfer(false);
      setXfer({ ...xfer, amount: '', description: '' });
      setNotice(translateText('Inter-branch transfer journal posted.'));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to post transfer.'));
    }
  };

  return (
    <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Landmark className="w-4 h-4 text-brand" />
          <h3 className="text-sm font-extrabold text-slate-900">{translateText('Bank Statement Reconciliation')}</h3>
          <select value={selectedBankId} onChange={(e) => setSelectedBankId(e.target.value ? Number(e.target.value) : '')} className="ml-2 px-2.5 py-1 text-xs border rounded-xl bg-white">
            {bankAccounts.length === 0 && <option value="">{translateText('No bank accounts')}</option>}
            {bankAccounts.map((b) => (
              <option key={b.id} value={b.id}>{b.bank_name || b.account_name} ({b.account_number || b.id})</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setShowTransfer((v) => !v)} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 flex items-center gap-1">
            <ArrowLeftRight className="w-3.5 h-3.5" />
            {translateText('Inter-Branch Transfer')}
          </button>
          <button type="button" disabled={!selectedBankId} onClick={() => setShowImport((v) => !v)} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white disabled:opacity-40 flex items-center gap-1">
            <Upload className="w-3.5 h-3.5" />
            {translateText('Import CSV Statement')}
          </button>
        </div>
      </div>

      {error && <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}
      {notice && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">{notice}</div>}

      {showTransfer && (
        <form onSubmit={handleTransfer} className="grid grid-cols-1 md:grid-cols-6 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200">
          <select required value={xfer.from_account_id} onChange={(e) => setXfer({ ...xfer, from_account_id: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white">
            <option value="">{translateText('From Account')}</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
          </select>
          <select required value={xfer.to_account_id} onChange={(e) => setXfer({ ...xfer, to_account_id: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white">
            <option value="">{translateText('To Account')}</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
          </select>
          <input required type="number" step="0.01" min={0.01} placeholder={translateText('Amount')} value={xfer.amount} onChange={(e) => setXfer({ ...xfer, amount: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white" />
          <input required type="date" value={xfer.entry_date} onChange={(e) => setXfer({ ...xfer, entry_date: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white" />
          <input required placeholder={translateText('Description')} value={xfer.description} onChange={(e) => setXfer({ ...xfer, description: e.target.value })} className="px-2 py-1.5 text-xs border rounded-xl bg-white" />
          <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white">{translateText('Post Transfer')}</button>
        </form>
      )}

      {showImport && (
        <form onSubmit={handleImport} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
          <p className="text-[11px] font-semibold text-slate-500">{translateText('Paste CSV rows (date, description, amount, reference):')}</p>
          <textarea rows={4} required value={csvText} onChange={(e) => setCsvText(e.target.value)} placeholder="2026-12-17,ABA KHQR Settlement,250.00,REF-001" className="w-full p-2 text-xs font-mono border rounded-xl bg-white" />
          <button type="submit" className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-brand text-white">{translateText('Upload & Auto-Match')}</button>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Date')}</th>
              <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Description')}</th>
              <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Reference')}</th>
              <th className="px-3 py-2 text-right font-bold text-slate-500 uppercase">{translateText('Amount')}</th>
              <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Status')}</th>
              <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Journal')}</th>
              <th className="px-3 py-2 text-right font-bold text-slate-500 uppercase">{translateText('Actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={7} className="py-8 text-center"><Loader2 className="w-4 h-4 animate-spin mx-auto text-slate-400" /></td></tr>
            ) : lines.length === 0 ? (
              <tr><td colSpan={7} className="py-8 text-center text-slate-400">{translateText('No bank statement lines imported yet.')}</td></tr>
            ) : lines.map((l) => {
              const matchedJournal = l.matched_journal_id
                ? journals.find((j) => j.id === l.matched_journal_id)
                : undefined;
              return (
              <tr key={l.id} className="hover:bg-slate-50">
                <td className="px-3 py-2 text-slate-600">{l.transaction_date}</td>
                <td className="px-3 py-2 font-medium">{l.description}</td>
                <td className="px-3 py-2 font-mono text-slate-500">{l.reference || '-'}</td>
                <td className={`px-3 py-2 text-right font-mono font-bold ${l.amount >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>${Number(l.amount).toFixed(2)}</td>
                <td className="px-3 py-2"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${l.status === 'matched' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{translateText(l.status)}</span></td>
                <td className="px-3 py-2">
                  {l.status === 'matched' ? (
                    <span className="font-mono text-[11px] text-slate-600">
                      {matchedJournal
                        ? matchedJournal.voucher_number
                        : l.matched_journal_id
                          ? `#${l.matched_journal_id}`
                          : '-'}
                    </span>
                  ) : (
                    <select
                      value={selectedJournalIds[l.id] ?? ''}
                      onChange={(e) =>
                        setSelectedJournalIds((prev) => ({ ...prev, [l.id]: e.target.value }))
                      }
                      className="max-w-[180px] px-2 py-1 text-[11px] border rounded-lg bg-white"
                      aria-label={translateText('Select posted journal')}
                    >
                      <option value="">{translateText('No journal (optional)')}</option>
                      {journals.map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.voucher_number} ({j.entry_date} · ${Number(j.total_debit).toFixed(2)})
                        </option>
                      ))}
                    </select>
                  )}
                </td>
                <td className="px-3 py-2 text-right">
                  <button type="button" onClick={() => handleMatchToggle(l)} className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-[11px] inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    {translateText(l.status === 'matched' ? 'Unmatch' : 'Mark Matched')}
                  </button>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
