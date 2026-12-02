/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 5 (#34) - Cross-Border WHT & NBC VAT Reverse Charge Ledger
 */

'use client';

import React, { useEffect, useState } from 'react';
import { Receipt, Plus } from 'lucide-react';
import { calculateTaxApi, getTaxLedgersApi } from '@/lib/api/subscriptions';
import { useTranslation } from '@/components/common';

export default function SubscriptionTaxPage() {
  const { translateText } = useTranslation();
  const [rows, setRows] = useState<any[]>([]);
  const [vendor, setVendor] = useState('');
  const [gross, setGross] = useState('');
  const [offshore, setOffshore] = useState(true);

  const load = async () => {
    const res = await getTaxLedgersApi().catch(() => null);
    if (res?.success) setRows(res.data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCalc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendor || !gross) return;
    await calculateTaxApi({ vendor_name: vendor, gross_amount: parseFloat(gross) || 0, is_offshore: offshore });
    setVendor('');
    setGross('');
    await load();
  };

  return (
    <div className="space-y-5 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Receipt className="w-5 h-5 text-brand" />
          <h1 className="text-xl font-black text-slate-900">{translateText('Cross-Border WHT & VAT Tax Ledger')}</h1>
        </div>
        <form onSubmit={handleCalc} className="flex flex-wrap items-center gap-2 text-xs">
          <input type="text" value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder="SaaS Vendor" className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white" />
          <input type="number" value={gross} onChange={(e) => setGross(e.target.value)} placeholder="Gross ($)" className="w-28 px-3 py-1.5 rounded-xl border border-slate-200 bg-white" />
          <label className="inline-flex items-center gap-1 font-semibold">
            <input type="checkbox" checked={offshore} onChange={(e) => setOffshore(e.target.checked)} /> Offshore (10% VAT + 14% WHT)
          </label>
          <button type="submit" className="px-3.5 py-1.5 rounded-xl bg-brand text-white font-bold inline-flex items-center gap-1 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Calculate
          </button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto text-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-black text-slate-500">
              <th className="px-4 py-3">Vendor</th>
              <th className="px-4 py-3">Gross</th>
              <th className="px-4 py-3">VAT (10%)</th>
              <th className="px-4 py-3">WHT (14%)</th>
              <th className="px-4 py-3">Total Payable</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.uuid}>
                <td className="px-4 py-3 font-bold text-slate-900">{r.vendor_name}</td>
                <td className="px-4 py-3">${Number(r.gross_amount).toFixed(2)}</td>
                <td className="px-4 py-3 text-amber-700 font-bold">${Number(r.vat_amount).toFixed(2)}</td>
                <td className="px-4 py-3 text-rose-700 font-bold">${Number(r.wht_amount).toFixed(2)}</td>
                <td className="px-4 py-3 font-black text-slate-900">${Number(r.net_payable).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
