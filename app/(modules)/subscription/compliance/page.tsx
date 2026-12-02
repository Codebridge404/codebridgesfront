/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 5 (#30) - Vendor Compliance Scorecard
 */

'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck, Plus } from 'lucide-react';
import { getVendorComplianceApi, saveVendorComplianceApi } from '@/lib/api/subscriptions';
import { useTranslation } from '@/components/common';

export default function VendorCompliancePage() {
  const { translateText } = useTranslation();
  const [rows, setRows] = useState<any[]>([]);
  const [vendor, setVendor] = useState('');
  const [risk, setRisk] = useState<'low' | 'medium' | 'high'>('low');
  const [soc2, setSoc2] = useState(true);
  const [dpa, setDpa] = useState(true);

  const load = async () => {
    const res = await getVendorComplianceApi().catch(() => null);
    if (res?.success) setRows(res.data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendor) return;
    await saveVendorComplianceApi({ vendor_name: vendor, risk_tier: risk, soc2_valid: soc2, dpa_signed: dpa });
    setVendor('');
    await load();
  };

  return (
    <div className="space-y-5 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          <h1 className="text-xl font-black text-slate-900">{translateText('Vendor Risk & Compliance')}</h1>
        </div>
        <form onSubmit={handleAdd} className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="text"
            value={vendor}
            onChange={(e) => setVendor(e.target.value)}
            placeholder="Vendor Name"
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white"
          />
          <select value={risk} onChange={(e) => setRisk(e.target.value as any)} className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white">
            <option value="low">Low Risk</option>
            <option value="medium">Medium Risk</option>
            <option value="high">High Risk</option>
          </select>
          <label className="inline-flex items-center gap-1 font-semibold">
            <input type="checkbox" checked={soc2} onChange={(e) => setSoc2(e.target.checked)} /> SOC2
          </label>
          <label className="inline-flex items-center gap-1 font-semibold">
            <input type="checkbox" checked={dpa} onChange={(e) => setDpa(e.target.checked)} /> DPA
          </label>
          <button type="submit" className="px-3 py-1.5 rounded-xl bg-brand text-white font-bold inline-flex items-center gap-1 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 text-xs">
        {rows.length === 0 ? (
          <div className="p-10 text-center text-slate-400 font-semibold">No vendor compliance records yet.</div>
        ) : (
          rows.map((r) => (
            <div key={r.uuid} className="p-4 flex flex-wrap items-center justify-between gap-2">
              <div className="font-extrabold text-slate-900">{r.vendor_name}</div>
              <div className="flex items-center gap-2">
                {r.soc2_valid && <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">SOC2</span>}
                {r.iso27001_valid && <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold">ISO27001</span>}
                {r.dpa_signed && <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 font-bold">DPA Signed</span>}
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 uppercase font-bold">{r.risk_tier}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
