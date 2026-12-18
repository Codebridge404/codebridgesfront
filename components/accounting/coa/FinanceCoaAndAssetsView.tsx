/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Financial-Phase-1-5 - Bilingual COA Hierarchy (#5) & Fixed Assets Register (#20)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { BookOpen, Plus, Search, Sparkles, Trash2, Building2, Play, Loader2 } from 'lucide-react';
import { useTranslation } from '@/components/common';
import {
  getFinanceAccountsApi,
  importFinanceGdtPresetApi,
  createFinanceAccountApi,
  deleteFinanceAccountApi,
  getFinanceFixedAssetsApi,
  createFinanceFixedAssetApi,
  runFinanceDepreciationApi,
  type FinanceAccount,
  type FinanceFixedAsset,
} from '@/lib/api/finance';

export function FinanceCoaAndAssetsView() {
  const { translateText, language } = useTranslation();
  const [subTab, setSubTab] = useState<'coa' | 'assets'>('coa');
  const [accounts, setAccounts] = useState<FinanceAccount[]>([]);
  const [assets, setAssets] = useState<FinanceFixedAsset[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [loadingAssets, setLoadingAssets] = useState(true);
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [showAccForm, setShowAccForm] = useState(false);
  const [accForm, setAccForm] = useState({ code: '', name: '', name_km: '', type: 'expense' as FinanceAccount['type'] });

  const [showAssetForm, setShowAssetForm] = useState(false);
  const [depPeriod, setDepPeriod] = useState(() => new Date().toISOString().slice(0, 7));
  const [assetForm, setAssetForm] = useState({
    asset_code: '',
    name: '',
    category: 'equipment',
    acquisition_date: new Date().toISOString().slice(0, 10),
    purchase_cost: '',
    salvage_value: '0',
    useful_life_months: '36',
  });

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(q), 300);
    return () => clearTimeout(timer);
  }, [q]);

  const loadAccounts = useCallback(async () => {
    setLoadingAccounts(true);
    setError(null);
    try {
      const accRes = await getFinanceAccountsApi({ type: typeFilter || undefined, q: debouncedQ || undefined });
      setAccounts(Array.isArray(accRes?.data) ? accRes.data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load accounting records.'));
    } finally {
      setLoadingAccounts(false);
    }
  }, [typeFilter, debouncedQ, translateText]);

  const loadAssets = useCallback(async () => {
    setLoadingAssets(true);
    setError(null);
    try {
      const assetRes = await getFinanceFixedAssetsApi();
      setAssets(Array.isArray(assetRes?.data) ? assetRes.data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to load fixed assets.'));
    } finally {
      setLoadingAssets(false);
    }
  }, [translateText]);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    void loadAssets();
  }, [loadAssets]);

  const handleImportGdt = async () => {
    setError(null);
    setNotice(null);
    try {
      const res = await importFinanceGdtPresetApi();
      setNotice(`${translateText('Imported GDT COA accounts')}: ${res?.inserted ?? 0}`);
      await loadAccounts();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : translateText('Failed to import GDT preset.'));
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createFinanceAccountApi(accForm);
      setAccForm({ code: '', name: '', name_km: '', type: 'expense' });
      setShowAccForm(false);
      setNotice(translateText('Account created successfully.'));
      await loadAccounts();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to create account.'));
    }
  };

  const handleDeleteAccount = async (id: number) => {
    setError(null);
    try {
      await deleteFinanceAccountApi(id);
      await loadAccounts();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Cannot delete this account.'));
    }
  };

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createFinanceFixedAssetApi({
        ...assetForm,
        purchase_cost: Number(assetForm.purchase_cost),
        salvage_value: Number(assetForm.salvage_value || 0),
        useful_life_months: Number(assetForm.useful_life_months || 36),
      });
      setShowAssetForm(false);
      setAssetForm({ asset_code: '', name: '', category: 'equipment', acquisition_date: new Date().toISOString().slice(0, 10), purchase_cost: '', salvage_value: '0', useful_life_months: '36' });
      setNotice(translateText('Fixed asset registered.'));
      await loadAssets();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to register asset.'));
    }
  };

  const handleRunDepreciation = async () => {
    setError(null);
    setNotice(null);
    try {
      const res = await runFinanceDepreciationApi(depPeriod);
      const d = res?.data;
      setNotice(`${translateText('Depreciation run complete')}: ${d?.processed ?? 0} | $${Number(d?.total_depreciation ?? 0).toFixed(2)}`);
      await loadAssets();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : translateText('Failed to run depreciation.'));
    }
  };

  return (
    <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('coa')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${subTab === 'coa' ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            {translateText('Chart of Accounts')}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('assets')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${subTab === 'assets' ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            <Building2 className="w-3.5 h-3.5" />
            {translateText('Fixed Assets Register')}
          </button>
        </div>

        {subTab === 'coa' ? (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleImportGdt} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              {translateText('Import GDT Preset')}
            </button>
            <button type="button" onClick={() => setShowAccForm((v) => !v)} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white hover:bg-brand-hover flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" />
              {translateText('Add Account')}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <input type="month" value={depPeriod} onChange={(e) => setDepPeriod(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-xl" />
            <button type="button" onClick={handleRunDepreciation} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 flex items-center gap-1">
              <Play className="w-3.5 h-3.5" />
              {translateText('Run Monthly Depreciation')}
            </button>
            <button type="button" onClick={() => setShowAssetForm((v) => !v)} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white hover:bg-brand-hover flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" />
              {translateText('Add Fixed Asset')}
            </button>
          </div>
        )}
      </div>

      {error && <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">{error}</div>}
      {notice && <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">{notice}</div>}

      {subTab === 'coa' ? (
        <>
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={translateText('Search account code or name...')} className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl" />
            </div>
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-white">
              <option value="">{translateText('All Types')}</option>
              <option value="asset">{translateText('Asset')}</option>
              <option value="liability">{translateText('Liability')}</option>
              <option value="equity">{translateText('Equity')}</option>
              <option value="revenue">{translateText('Revenue')}</option>
              <option value="expense">{translateText('Expense')}</option>
            </select>
          </div>

          {showAccForm && (
            <form onSubmit={handleCreateAccount} className="grid grid-cols-1 md:grid-cols-5 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200">
              <input required placeholder={translateText('Code')} value={accForm.code} onChange={(e) => setAccForm({ ...accForm, code: e.target.value })} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-xl bg-white" />
              <input required placeholder={translateText('Account Name')} value={accForm.name} onChange={(e) => setAccForm({ ...accForm, name: e.target.value })} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-xl bg-white" />
              <input placeholder={translateText('Khmer Name')} value={accForm.name_km} onChange={(e) => setAccForm({ ...accForm, name_km: e.target.value })} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-xl bg-white" />
              <select value={accForm.type} onChange={(e) => setAccForm({ ...accForm, type: e.target.value as FinanceAccount['type'] })} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-xl bg-white">
                <option value="asset">{translateText('Asset')}</option>
                <option value="liability">{translateText('Liability')}</option>
                <option value="equity">{translateText('Equity')}</option>
                <option value="revenue">{translateText('Revenue')}</option>
                <option value="expense">{translateText('Expense')}</option>
              </select>
              <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white">{translateText('Save Account')}</button>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Code')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Account Name')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Type')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Normal Balance')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 uppercase">{translateText('Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingAccounts ? (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-400"><Loader2 className="w-4 h-4 animate-spin mx-auto" /></td></tr>
                ) : accounts.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-400">{translateText('No accounts found. Click Import GDT Preset to start.')}</td></tr>
                ) : accounts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono font-bold text-slate-900">{a.code}</td>
                    <td className="px-3 py-2 font-semibold text-slate-800">{language === 'km' && a.name_km ? `${a.name_km} (${a.name})` : a.name}</td>
                    <td className="px-3 py-2 capitalize"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">{translateText(a.type.charAt(0).toUpperCase() + a.type.slice(1))}</span></td>
                    <td className="px-3 py-2 uppercase text-[10px] font-bold text-slate-500">{translateText(a.normal_balance === 'debit' ? 'Debit' : 'Credit')}</td>
                    <td className="px-3 py-2 text-right">
                      {!a.is_system && (
                        <button type="button" onClick={() => handleDeleteAccount(a.id)} className="text-rose-500 hover:text-rose-700 p-1" title={translateText('Delete')}>
                          <Trash2 className="w-3.5 h-3.5" />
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
        <>
          {showAssetForm && (
            <form onSubmit={handleCreateAsset} className="grid grid-cols-1 md:grid-cols-6 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200">
              <input required placeholder={translateText('Asset Code')} value={assetForm.asset_code} onChange={(e) => setAssetForm({ ...assetForm, asset_code: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
              <input required placeholder={translateText('Asset Name')} value={assetForm.name} onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
              <input required type="date" value={assetForm.acquisition_date} onChange={(e) => setAssetForm({ ...assetForm, acquisition_date: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
              <input required type="number" step="0.01" min={0.01} placeholder={translateText('Purchase Cost')} value={assetForm.purchase_cost} onChange={(e) => setAssetForm({ ...assetForm, purchase_cost: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
              <input required type="number" min={1} max={600} placeholder={translateText('Life (Months)')} value={assetForm.useful_life_months} onChange={(e) => setAssetForm({ ...assetForm, useful_life_months: e.target.value })} className="px-2.5 py-1.5 text-xs border rounded-xl bg-white" />
              <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white">{translateText('Save Asset')}</button>
            </form>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Asset Code')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Asset Name')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 uppercase">{translateText('Purchase Cost')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 uppercase">{translateText('Accumulated Dep.')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 uppercase">{translateText('Net Book Value')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 uppercase">{translateText('Status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingAssets ? (
                  <tr><td colSpan={6} className="py-8 text-center text-slate-400"><Loader2 className="w-4 h-4 animate-spin mx-auto" /></td></tr>
                ) : assets.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-slate-400">{translateText('No fixed assets registered yet.')}</td></tr>
                ) : assets.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono font-bold">{a.asset_code}</td>
                    <td className="px-3 py-2 font-semibold">{a.name}</td>
                    <td className="px-3 py-2 text-right font-mono">${Number(a.purchase_cost).toFixed(2)}</td>
                    <td className="px-3 py-2 text-right font-mono text-amber-700">${Number(a.accumulated_depreciation).toFixed(2)}</td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-slate-900">${Number(a.net_book_value).toFixed(2)}</td>
                    <td className="px-3 py-2"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100">{translateText(a.status)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
