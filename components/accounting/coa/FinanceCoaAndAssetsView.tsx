/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Financial Suite Redesign
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { BookOpen, Plus, Search, Sparkles, Trash2, Building2, Play, Loader2 } from 'lucide-react';
import { useTranslation, useConfirm, useToast } from '@/components/common';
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
  const confirm = useConfirm();
  const toast = useToast();
  const [subTab, setSubTab] = useState<'coa' | 'assets'>('coa');
  const [accounts, setAccounts] = useState<FinanceAccount[]>([]);
  const [assets, setAssets] = useState<FinanceFixedAsset[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [loadingAssets, setLoadingAssets] = useState(true);
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [error, setError] = useState<string | null>(null);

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
    try {
      const res = await importFinanceGdtPresetApi();
      toast.success(`${translateText('Imported GDT COA accounts')}: ${res?.inserted ?? 0}`);
      await loadAccounts();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : translateText('Failed to import GDT preset.');
      setError(msg);
      toast.error(msg);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createFinanceAccountApi(accForm);
      setAccForm({ code: '', name: '', name_km: '', type: 'expense' });
      setShowAccForm(false);
      toast.success(translateText('Account created successfully.'));
      await loadAccounts();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to create account.');
      setError(msg);
      toast.error(msg);
    }
  };

  const handleDeleteAccount = async (id: number) => {
    const ok = await confirm({
      title: translateText('Delete Account?'),
      description: translateText('Are you sure you want to delete this account? This action cannot be undone.'),
      variant: 'danger',
      confirmText: translateText('Delete'),
      cancelText: translateText('Cancel'),
    });
    if (!ok) return;

    setError(null);
    try {
      await deleteFinanceAccountApi(id);
      toast.success(translateText('Account deleted.'));
      await loadAccounts();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Cannot delete this account.');
      setError(msg);
      toast.error(msg);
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
      setAssetForm({
        asset_code: '',
        name: '',
        category: 'equipment',
        acquisition_date: new Date().toISOString().slice(0, 10),
        purchase_cost: '',
        salvage_value: '0',
        useful_life_months: '36',
      });
      toast.success(translateText('Fixed asset registered.'));
      await loadAssets();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to register asset.');
      setError(msg);
      toast.error(msg);
    }
  };

  const handleRunDepreciation = async () => {
    setError(null);
    try {
      const res = await runFinanceDepreciationApi(depPeriod);
      const d = res?.data;
      toast.success(
        `${translateText('Depreciation run complete')}: ${d?.processed ?? 0} | $${Number(d?.total_depreciation ?? 0).toFixed(2)}`
      );
      await loadAssets();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : translateText('Failed to run depreciation.');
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
            onClick={() => setSubTab('coa')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
              subTab === 'coa'
                ? 'bg-brand text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            {translateText('Chart of Accounts')}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('assets')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
              subTab === 'assets'
                ? 'bg-brand text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            {translateText('Fixed Assets Register')}
          </button>
        </div>

        {subTab === 'coa' ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleImportGdt}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 hover:bg-amber-100 dark:hover:bg-amber-900/50 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {translateText('Import GDT Preset')}
            </button>
            <button
              type="button"
              onClick={() => setShowAccForm((v) => !v)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white hover:bg-brand-hover flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              {translateText('Add Account')}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="month"
              value={depPeriod}
              onChange={(e) => setDepPeriod(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleRunDepreciation}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              {translateText('Run Monthly Depreciation')}
            </button>
            <button
              type="button"
              onClick={() => setShowAssetForm((v) => !v)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand text-white hover:bg-brand-hover flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              {translateText('Add Fixed Asset')}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          {error}
        </div>
      )}

      {subTab === 'coa' ? (
        <>
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={translateText('Search account code or name...')}
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100"
            >
              <option value="">{translateText('All Types')}</option>
              <option value="asset">{translateText('Asset')}</option>
              <option value="liability">{translateText('Liability')}</option>
              <option value="equity">{translateText('Equity')}</option>
              <option value="revenue">{translateText('Revenue')}</option>
              <option value="expense">{translateText('Expense')}</option>
            </select>
          </div>

          {showAccForm && (
            <form onSubmit={handleCreateAccount} className="grid grid-cols-1 md:grid-cols-5 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
              <input
                required
                placeholder={translateText('Code')}
                value={accForm.code}
                onChange={(e) => setAccForm({ ...accForm, code: e.target.value })}
                className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <input
                required
                placeholder={translateText('Account Name')}
                value={accForm.name}
                onChange={(e) => setAccForm({ ...accForm, name: e.target.value })}
                className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <input
                placeholder={translateText('Khmer Name')}
                value={accForm.name_km}
                onChange={(e) => setAccForm({ ...accForm, name_km: e.target.value })}
                className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <select
                value={accForm.type}
                onChange={(e) => setAccForm({ ...accForm, type: e.target.value as FinanceAccount['type'] })}
                className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              >
                <option value="asset">{translateText('Asset')}</option>
                <option value="liability">{translateText('Liability')}</option>
                <option value="equity">{translateText('Equity')}</option>
                <option value="revenue">{translateText('Revenue')}</option>
                <option value="expense">{translateText('Expense')}</option>
              </select>
              <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer transition-colors">
                {translateText('Save Account')}
              </button>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Code')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Account Name')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Type')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Normal Balance')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loadingAccounts ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                    </td>
                  </tr>
                ) : accounts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400 dark:text-slate-500">
                      {translateText('No accounts found. Click Import GDT Preset to start.')}
                    </td>
                  </tr>
                ) : (
                  accounts.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-3 py-2 font-mono font-bold text-slate-900 dark:text-slate-100">{a.code}</td>
                      <td className="px-3 py-2 font-semibold text-slate-800 dark:text-slate-200">
                        {language === 'km' && a.name_km ? `${a.name_km} (${a.name})` : a.name}
                      </td>
                      <td className="px-3 py-2 capitalize">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {translateText(a.type.charAt(0).toUpperCase() + a.type.slice(1))}
                        </span>
                      </td>
                      <td className="px-3 py-2 uppercase text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        {translateText(a.normal_balance === 'debit' ? 'Debit' : 'Credit')}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {!a.is_system && (
                          <button
                            type="button"
                            onClick={() => handleDeleteAccount(a.id)}
                            className="text-rose-500 hover:text-rose-700 dark:hover:text-rose-400 p-1 cursor-pointer transition-colors"
                            title={translateText('Delete')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
        <>
          {showAssetForm && (
            <form onSubmit={handleCreateAsset} className="grid grid-cols-1 md:grid-cols-6 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
              <input
                required
                placeholder={translateText('Asset Code')}
                value={assetForm.asset_code}
                onChange={(e) => setAssetForm({ ...assetForm, asset_code: e.target.value })}
                className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <input
                required
                placeholder={translateText('Asset Name')}
                value={assetForm.name}
                onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })}
                className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <input
                required
                type="date"
                value={assetForm.acquisition_date}
                onChange={(e) => setAssetForm({ ...assetForm, acquisition_date: e.target.value })}
                className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <input
                required
                type="number"
                step="0.01"
                min={0.01}
                placeholder={translateText('Purchase Cost')}
                value={assetForm.purchase_cost}
                onChange={(e) => setAssetForm({ ...assetForm, purchase_cost: e.target.value })}
                className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <input
                required
                type="number"
                min={1}
                max={600}
                placeholder={translateText('Life (Months)')}
                value={assetForm.useful_life_months}
                onChange={(e) => setAssetForm({ ...assetForm, useful_life_months: e.target.value })}
                className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand hover:bg-brand-hover text-white cursor-pointer transition-colors">
                {translateText('Save Asset')}
              </button>
            </form>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Asset Code')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Asset Name')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Purchase Cost')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Accumulated Dep.')}</th>
                  <th className="px-3 py-2 text-right font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Net Book Value')}</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-500 dark:text-slate-400 uppercase">{translateText('Status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loadingAssets ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                    </td>
                  </tr>
                ) : assets.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400 dark:text-slate-500">
                      {translateText('No fixed assets registered yet.')}
                    </td>
                  </tr>
                ) : (
                  assets.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-3 py-2 font-mono font-bold text-slate-900 dark:text-slate-100">{a.asset_code}</td>
                      <td className="px-3 py-2 font-semibold text-slate-800 dark:text-slate-200">{a.name}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">${Number(a.purchase_cost).toFixed(2)}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">${Number(a.accumulated_depreciation).toFixed(2)}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">${Number(a.net_book_value).toFixed(2)}</td>
                      <td className="px-3 py-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {translateText(a.status)}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
