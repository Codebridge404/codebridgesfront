'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Layers,
  Loader2,
  PackagePlus,
  Search,
  Sparkles,
  Store,
  Tags,
} from 'lucide-react';
import {
  bulkEnableCatalogTemplatesApi,
  CategoryTemplateRecord,
  enableCatalogTemplateApi,
  getCatalogCategoryTemplatesApi,
  getCatalogIndustriesApi,
  getCatalogProductTemplatesApi,
  IndustryTypeRecord,
  ProductTemplateRecord,
} from '@/lib/api/catalog';
import { useToast, useTranslation } from '@/components/common';

export function CatalogLibraryView() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const toastRef = useRef(toast);
  const translateRef = useRef(translateText);
  useEffect(() => {
    toastRef.current = toast;
    translateRef.current = translateText;
  }, [toast, translateText]);

  const [industries, setIndustries] = useState<IndustryTypeRecord[]>([]);
  const [selectedIndustryCode, setSelectedIndustryCode] = useState<string>('');
  const [categories, setCategories] = useState<CategoryTemplateRecord[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [products, setProducts] = useState<ProductTemplateRecord[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingItems, setLoadingItems] = useState(false);

  // Per-item selection, price, and initial stock
  const [selectedIds, setSelectedIds] = useState<Record<number, boolean>>({});
  const [prices, setPrices] = useState<Record<number, string>>({});
  const [stocks, setStocks] = useState<Record<number, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getCatalogIndustriesApi()
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        setIndustries(list);
        if (list.length > 0 && !selectedIndustryCode) {
          setSelectedIndustryCode(list[0].code);
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          toast.error(err?.message || translateText('Failed to load industry templates.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const loadIndustryCatalog = useCallback(async () => {
    if (!selectedIndustryCode) return;
    setLoadingItems(true);
    try {
      const [catRes, prodRes] = await Promise.all([
        getCatalogCategoryTemplatesApi({ industry_code: selectedIndustryCode }),
        getCatalogProductTemplatesApi({
          industry_code: selectedIndustryCode,
          category_template_id: selectedCategoryId ?? undefined,
          q: search.trim() || undefined,
          per_page: 100,
        }),
      ]);
      setCategories(Array.isArray(catRes?.data) ? catRes.data : []);
      setProducts(Array.isArray(prodRes?.data) ? prodRes.data : []);
    } catch (err: any) {
      toastRef.current.error(err?.message || translateRef.current('Failed to load catalog templates.'));
    } finally {
      setLoadingItems(false);
    }
  }, [selectedIndustryCode, selectedCategoryId, search]);

  useEffect(() => {
    loadIndustryCatalog();
  }, [loadIndustryCatalog]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleSelectAll = () => {
    const selectable = products.filter((p) => !p.already_enabled);
    const allSelected = selectable.length > 0 && selectable.every((p) => selectedIds[p.id]);
    const next = { ...selectedIds };
    selectable.forEach((p) => {
      next[p.id] = !allSelected;
    });
    setSelectedIds(next);
  };

  const selectedCount = products.filter((p) => selectedIds[p.id]).length;

  const handleBulkEnable = async () => {
    const chosen = products.filter((p) => selectedIds[p.id]);
    if (chosen.length === 0) return;

    setSubmitting(true);
    try {
      const payload = chosen.map((item) => ({
        product_template_id: item.id,
        selling_price: prices[item.id] !== undefined && prices[item.id] !== '' ? Number(prices[item.id]) : 0,
        stock: stocks[item.id] !== undefined && stocks[item.id] !== '' ? Number(stocks[item.id]) : 0,
      }));
      const res = await bulkEnableCatalogTemplatesApi(payload);
      toast.success(
        res?.message || `${chosen.length} ${translateText('item(s) enabled in your catalog.')}`
      );
      setSelectedIds({});
      await loadIndustryCatalog();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to enable selected items.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEnableSingle = async (item: ProductTemplateRecord) => {
    setSubmitting(true);
    try {
      const res = await enableCatalogTemplateApi({
        product_template_id: item.id,
        selling_price: prices[item.id] !== undefined && prices[item.id] !== '' ? Number(prices[item.id]) : 0,
        stock: stocks[item.id] !== undefined && stocks[item.id] !== '' ? Number(stocks[item.id]) : 0,
      });
      toast.success(res?.message || `${item.name} ${translateText('enabled in your catalog.')}`);
      await loadIndustryCatalog();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to enable item.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#111827] p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-brand/10 text-brand flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900 dark:text-slate-50">
              {translateText('Industry Catalog Library')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {translateText(
                'Select your industry, set selling prices and stock, and enable predefined products into your own catalog.'
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/inventory/products"
            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Store className="w-3.5 h-3.5" />
            <span>{translateText('My Products')}</span>
          </Link>
          <Link
            href="/inventory/categories"
            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Tags className="w-3.5 h-3.5" />
            <span>{translateText('My Categories')}</span>
          </Link>
        </div>
      </div>

      {/* Industry Selector */}
      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{translateText('Loading industries...')}</span>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {industries.map((ind) => {
            const active = ind.code === selectedIndustryCode;
            return (
              <button
                key={ind.uuid}
                type="button"
                onClick={() => {
                  setSelectedIndustryCode(ind.code);
                  setSelectedCategoryId(null);
                  setSelectedIds({});
                }}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-brand/10 border-brand text-brand dark:text-blue-300 shadow-xs'
                    : 'bg-white dark:bg-[#111827] border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-brand/40'
                }`}
              >
                <p className="text-xs font-black truncate">{ind.name}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                  {ind.categories_count} {translateText('Categories')} · {ind.items_count}{' '}
                  {translateText('Items')}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Categories & Subcategories Filter */}
      {categories.length > 0 && (
        <div className="bg-white dark:bg-[#111827] p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-brand" />
              <span>{translateText('Categories & Subcategories')}</span>
            </h2>
            {selectedCategoryId !== null && (
              <button
                type="button"
                onClick={() => setSelectedCategoryId(null)}
                className="text-[11px] font-bold text-brand hover:underline cursor-pointer"
              >
                {translateText('Show All Categories')}
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const isSelected = selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.uuid}
                  type="button"
                  onClick={() => setSelectedCategoryId(isSelected ? null : cat.id)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-brand text-white border-brand'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {cat.name}{' '}
                  <span className="opacity-70 text-[10px]">({cat.items_count})</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Items Table */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={translateText('Search template items...')}
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSelectAll}
              className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
            >
              {translateText('Select All')}
            </button>
            <button
              type="button"
              onClick={handleBulkEnable}
              disabled={selectedCount === 0 || submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <PackagePlus className="w-3.5 h-3.5" />
              )}
              <span>
                {translateText('Enable Selected Items')} ({selectedCount})
              </span>
            </button>
          </div>
        </div>

        {loadingItems ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{translateText('Loading catalog items...')}</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200/80 dark:border-slate-800 text-[10px] font-extrabold uppercase text-slate-500">
                <tr>
                  <th className="p-3.5 w-10">{translateText('Select')}</th>
                  <th className="p-3.5">{translateText('Item')}</th>
                  <th className="p-3.5">{translateText('Category')}</th>
                  <th className="p-3.5">{translateText('Selling Price ($)')}</th>
                  <th className="p-3.5">{translateText('Stock')}</th>
                  <th className="p-3.5 text-right">{translateText('Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {products.map((item) => (
                  <tr key={item.uuid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="p-3.5">
                      <input
                        type="checkbox"
                        aria-label={`Select ${item.name}`}
                        checked={Boolean(selectedIds[item.id])}
                        disabled={Boolean(item.already_enabled)}
                        onChange={() => toggleSelect(item.id)}
                        className="rounded border-slate-300 cursor-pointer"
                      />
                    </td>
                    <td className="p-3.5">
                      <p className="font-bold text-slate-900 dark:text-slate-100">{item.name}</p>
                      <span className="text-[10px] uppercase font-bold text-slate-400">
                        {item.item_type}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-600 dark:text-slate-300">
                      {item.parent_category_name ? `${item.parent_category_name} › ` : ''}
                      {item.category_name}
                    </td>
                    <td className="p-3.5">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        aria-label={`Price for ${item.name}`}
                        placeholder="0.00"
                        value={
                          prices[item.id] ??
                          (item.tenant_selling_price !== null && item.tenant_selling_price !== undefined
                            ? String(item.tenant_selling_price)
                            : '')
                        }
                        onChange={(e) => setPrices({ ...prices, [item.id]: e.target.value })}
                        className="w-24 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                      />
                    </td>
                    <td className="p-3.5">
                      <input
                        type="number"
                        min="0"
                        aria-label={`Stock for ${item.name}`}
                        placeholder="0"
                        value={stocks[item.id] ?? ''}
                        onChange={(e) => setStocks({ ...stocks, [item.id]: e.target.value })}
                        className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                      />
                    </td>
                    <td className="p-3.5 text-right">
                      {item.already_enabled ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{translateText('Enabled')}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleEnableSingle(item)}
                          disabled={submitting}
                          className="px-3 py-1.5 rounded-lg bg-brand/10 hover:bg-brand text-brand hover:text-white text-[11px] font-extrabold transition-colors cursor-pointer"
                        >
                          {translateText('Enable')}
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
    </div>
  );
}
