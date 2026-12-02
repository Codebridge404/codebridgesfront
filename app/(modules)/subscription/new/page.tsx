/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 5 (#25) - Invoice OCR Scanner & Auto-Populate
 */

'use client';

import React, { useState } from 'react';
import { ScanLine, Sparkles, Upload } from 'lucide-react';
import { createSubscriptionApi, extractInvoiceOcrApi } from '@/lib/api/subscriptions';
import { useTranslation } from '@/components/common';

export default function SubscriptionOcrNewPage() {
  const { translateText } = useTranslation();
  const [extracted, setExtracted] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setSavedMsg(null);
    try {
      const res = await extractInvoiceOcrApi(file);
      if (res?.success) setExtracted(res.data);
    } finally {
      setBusy(false);
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extracted) return;
    setBusy(true);
    try {
      await createSubscriptionApi({
        name: extracted.vendor_name,
        vendor_domain: extracted.vendor_domain,
        category: extracted.category,
        amount: extracted.amount,
        currency: extracted.currency,
        billing_interval: extracted.billing_interval,
        start_date: new Date().toISOString().slice(0, 10),
        next_renewal_date: extracted.next_renewal_date,
      });
      setSavedMsg(`Created subscription "${extracted.vendor_name}" from OCR invoice!`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 font-sans">
      <div className="flex items-center gap-2">
        <ScanLine className="w-5 h-5 text-brand" />
        <h1 className="text-xl font-black text-slate-900">{translateText('Invoice OCR Scanner')}</h1>
      </div>

      {savedMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          {savedMsg}
        </div>
      )}

      <label className="flex flex-col items-center justify-center p-10 border-2 border-dashed border-slate-300 rounded-3xl bg-white hover:border-brand cursor-pointer">
        <Upload className="w-7 h-7 text-brand mb-2" />
        <span className="text-sm font-extrabold text-slate-800">
          {busy ? translateText('Extracting invoice fields...') : translateText('Drop PDF or Image Invoice to Auto-Populate')}
        </span>
        <span className="text-xs text-slate-400 mt-1">PDF, PNG, JPG, WEBP (max 10 MB)</span>
        <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={handleFile} className="hidden" />
      </label>

      {extracted && (
        <form onSubmit={handleApply} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
          <div className="flex items-center gap-2 font-extrabold text-slate-900 text-sm">
            <Sparkles className="w-4 h-4 text-brand" />
            <span>{translateText('Extracted Metadata Preview')}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-600 mb-1">Vendor ({Math.round((extracted.confidence_scores?.vendor_name ?? 0.8) * 100)}%)</label>
              <input
                type="text"
                value={extracted.vendor_name}
                onChange={(e) => setExtracted({ ...extracted, vendor_name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Amount ({Math.round((extracted.confidence_scores?.amount ?? 0.85) * 100)}%)</label>
              <input
                type="number"
                step="0.01"
                value={extracted.amount}
                onChange={(e) => setExtracted({ ...extracted, amount: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Renewal Date</label>
              <input
                type="date"
                value={extracted.next_renewal_date}
                onChange={(e) => setExtracted({ ...extracted, next_renewal_date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
          </div>
          <button type="submit" disabled={busy} className="px-5 py-2.5 rounded-xl bg-brand text-white font-extrabold cursor-pointer">
            {translateText('Apply to Subscription')}
          </button>
        </form>
      )}
    </div>
  );
}
