/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 3 - CSV Statement Import Wizard & Bakong KHQR Matcher
 */

'use client';

import React, { useEffect, useState } from 'react';
import { FileSpreadsheet, QrCode, RotateCcw, Upload, X } from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';
import {
  SaasSubscriptionItem,
  getImportBatchesApi,
  importSubscriptionsCsvApi,
  matchKhqrPaymentApi,
  rollbackImportBatchApi,
} from '@/lib/api/subscriptions';

interface CsvImportAndSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscriptions: SaasSubscriptionItem[];
  onSuccess: () => Promise<void>;
}

export function CsvImportAndSyncModal({
  isOpen,
  onClose,
  subscriptions,
  onSuccess,
}: CsvImportAndSyncModalProps) {
  const { translateText } = useTranslation();
  const [tab, setTab] = useState<'csv' | 'khqr'>('csv');
  const [batches, setBatches] = useState<any[]>([]);
  const [previewRows, setPreviewRows] = useState<Array<Record<string, any>>>([]);
  const [fileName, setFileName] = useState('statement.csv');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [khqrSubUuid, setKhqrSubUuid] = useState('');
  const [khqrMd5, setKhqrMd5] = useState('');
  const [khqrAmount, setKhqrAmount] = useState('');
  const [khqrCurrency, setKhqrCurrency] = useState<'USD' | 'KHR'>('USD');

  useEffect(() => {
    if (!isOpen) return;
    getImportBatchesApi().then((r) => setBatches(r?.data ?? [])).catch(() => {});
    if (subscriptions.length > 0 && !khqrSubUuid) {
      setKhqrSubUuid(subscriptions[0].uuid);
      setKhqrAmount(String(subscriptions[0].amount));
    }
  }, [isOpen, subscriptions, khqrSubUuid]);

  if (!isOpen) return null;

  const handleFileParse = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
    if (lines.length < 2) return;
    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const parsed = lines.slice(1).map((line) => {
      const cols = line.split(',').map((c) => c.trim());
      const get = (key: string) => {
        const idx = headers.findIndex((h) => h.includes(key));
        return idx >= 0 ? cols[idx] : '';
      };
      return {
        name: get('name') || get('vendor') || cols[0] || 'Unknown Tool',
        amount: parseFloat(get('amount') || get('price') || cols[1] || '0') || 0,
        currency: (get('currency') || 'USD').toUpperCase().slice(0, 3),
        billing_interval: ['weekly', 'monthly', 'quarterly', 'annual'].includes(get('interval'))
          ? get('interval')
          : 'monthly',
        category: get('category') || 'Productivity',
      };
    });
    setPreviewRows(parsed);
  };

  const handleCommitImport = async () => {
    if (previewRows.length === 0) return;
    try {
      setBusy(true);
      const res = await importSubscriptionsCsvApi(fileName, previewRows);
      setStatusMsg(
        `Imported ${res?.data?.imported_count ?? 0}, skipped ${res?.data?.skipped_duplicate_count ?? 0} duplicates.`
      );
      setPreviewRows([]);
      const b = await getImportBatchesApi();
      setBatches(b?.data ?? []);
      await onSuccess();
    } finally {
      setBusy(false);
    }
  };

  const handleRollback = async (batchUuid: string) => {
    setBusy(true);
    try {
      await rollbackImportBatchApi(batchUuid);
      const b = await getImportBatchesApi();
      setBatches(b?.data ?? []);
      await onSuccess();
    } finally {
      setBusy(false);
    }
  };

  const handleKhqrMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setBusy(true);
      await matchKhqrPaymentApi({
        subscription_id: khqrSubUuid,
        khqr_md5: khqrMd5,
        paid_amount: parseFloat(khqrAmount) || 0,
        currency: khqrCurrency,
      });
      setStatusMsg('Bakong KHQR payment matched and synced to General Ledger.');
      setKhqrMd5('');
      await onSuccess();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs font-sans">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900">{translateText('Import & Payment Sync')}</h3>
            <button type="button" onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="px-6 pt-3 border-b border-slate-100 flex gap-3 text-xs font-bold">
            <button
              type="button"
              onClick={() => setTab('csv')}
              className={`py-2 border-b-2 inline-flex items-center gap-1.5 cursor-pointer ${tab === 'csv' ? 'border-brand text-brand' : 'border-transparent text-slate-500'}`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{translateText('CSV Statement Import')}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('khqr')}
              className={`py-2 border-b-2 inline-flex items-center gap-1.5 cursor-pointer ${tab === 'khqr' ? 'border-brand text-brand' : 'border-transparent text-slate-500'}`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>{translateText('Bakong KHQR Match')}</span>
            </button>
          </div>

          <div className="p-6 overflow-y-auto space-y-4 text-xs">
            {statusMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                {statusMsg}
              </div>
            )}

            {tab === 'csv' ? (
              <div className="space-y-4">
                <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50 hover:bg-brand-subtle/40 cursor-pointer">
                  <Upload className="w-5 h-5 text-brand mb-1" />
                  <span className="font-bold text-slate-700">{translateText('Upload Bank / Card Statement (.csv)')}</span>
                  <span className="text-[11px] text-slate-400">Columns: name, amount, currency, interval, category</span>
                  <input type="file" accept=".csv" onChange={handleFileParse} className="hidden" />
                </label>

                {previewRows.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between font-bold">
                      <span>{previewRows.length} rows ready for duplicate check</span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleCommitImport}
                        className="px-4 py-1.5 rounded-xl bg-brand text-white font-bold cursor-pointer"
                      >
                        {busy ? 'Importing...' : 'Commit Import'}
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="font-bold text-slate-700">{translateText('Recent Import Batches')}</div>
                  {batches.map((b) => (
                    <div key={b.uuid} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-slate-800">{b.file_name}</div>
                        <div className="text-[11px] text-slate-400">
                          Imported: {b.imported_count} • Duplicates skipped: {b.skipped_duplicate_count} • {b.status}
                        </div>
                      </div>
                      {b.status === 'completed' && (
                        <button
                          type="button"
                          onClick={() => handleRollback(b.uuid)}
                          className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Rollback</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <form onSubmit={handleKhqrMatch} className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Subscription</label>
                  <select
                    value={khqrSubUuid}
                    onChange={(e) => setKhqrSubUuid(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  >
                    {subscriptions.map((s) => (
                      <option key={s.uuid} value={s.uuid}>{s.name} ({s.currency} {s.amount})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    value={khqrMd5}
                    onChange={(e) => setKhqrMd5(e.target.value)}
                    placeholder="Bakong KHQR MD5 / Ref"
                    className="col-span-2 px-3 py-2 rounded-xl border border-slate-200"
                  />
                  <select
                    value={khqrCurrency}
                    onChange={(e) => setKhqrCurrency(e.target.value as 'USD' | 'KHR')}
                    className="px-3 py-2 rounded-xl border border-slate-200"
                  >
                    <option value="USD">USD</option>
                    <option value="KHR">KHR</option>
                  </select>
                </div>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={khqrAmount}
                  onChange={(e) => setKhqrAmount(e.target.value)}
                  placeholder="Paid Amount"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-xl bg-brand text-white font-bold cursor-pointer"
                >
                  {busy ? 'Matching...' : 'Verify KHQR & Sync to Ledger'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
}
