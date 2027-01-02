'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Layers, Loader2, Plus, Power, RefreshCw } from 'lucide-react';
import {
  CategoryTemplateRecord,
  createAdminCategoryTemplateApi,
  createAdminProductTemplateApi,
  getCatalogCategoryTemplatesApi,
  getCatalogIndustriesApi,
  getCatalogProductTemplatesApi,
  IndustryTypeRecord,
  ProductTemplateRecord,
  updateAdminCategoryTemplateApi,
  updateAdminProductTemplateApi,
} from '@/lib/api/catalog';
import { useToast, useTranslation } from '@/components/common';

export function SuperAdminCatalogTemplatesView() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const toastRef = useRef(toast);
  const translateRef = useRef(translateText);
  useEffect(() => {
    toastRef.current = toast;
    translateRef.current = translateText;
  }, [toast, translateText]);

  const [industries, setIndustries] = useState<IndustryTypeRecord[]>([]);
  const [selectedIndustryId, setSelectedIndustryId] = useState<number>(0);
  const [categories, setCategories] = useState<CategoryTemplateRecord[]>([]);
  const [products, setProducts] = useState<ProductTemplateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryParentId, setNewCategoryParentId] = useState<string>('');

  const [newItemName, setNewItemName] = useState('');
  const [newItemCatId, setNewItemCatId] = useState<string>('');
  const [newItemType, setNewItemType] = useState<'product' | 'service'>('product');

  useEffect(() => {
    getCatalogIndustriesApi(true)
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : [];
        setIndustries(list);
        if (list.length > 0) setSelectedIndustryId(list[0].id);
      })
      .catch((err: any) => toast.error(err?.message || 'Failed to load industries.'))
      .finally(() => setLoading(false));
  }, []);

  const loadTemplates = useCallback(async () => {
    if (!selectedIndustryId) return;
    setLoading(true);
    try {
      const [catRes, prodRes] = await Promise.all([
        getCatalogCategoryTemplatesApi({ industry_type_id: selectedIndustryId, include_inactive: true }),
        getCatalogProductTemplatesApi({
          industry_type_id: selectedIndustryId,
          include_inactive: true,
          per_page: 100,
        }),
      ]);
      const catList = Array.isArray(catRes?.data) ? catRes.data : [];
      setCategories(catList);
      setProducts(Array.isArray(prodRes?.data) ? prodRes.data : []);
      if (catList.length > 0) {
        const firstSub = catList[0].subcategories?.[0]?.id ?? catList[0].id;
        setNewItemCatId((prev) => prev || String(firstSub));
      }
    } catch (err: any) {
      toastRef.current.error(err?.message || translateRef.current('Failed to load master catalog.'));
    } finally {
      setLoading(false);
    }
  }, [selectedIndustryId]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIndustryId || !newCategoryName.trim()) return;
    setSaving(true);
    try {
      await createAdminCategoryTemplateApi({
        industry_type_id: selectedIndustryId,
        parent_id: newCategoryParentId ? Number(newCategoryParentId) : null,
        name: newCategoryName.trim(),
      });
      toast.success(translateText('Category template created.'));
      setNewCategoryName('');
      await loadTemplates();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to create category template.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemCatId || !newItemName.trim()) return;
    setSaving(true);
    try {
      await createAdminProductTemplateApi({
        category_template_id: Number(newItemCatId),
        name: newItemName.trim(),
        item_type: newItemType,
      });
      toast.success(translateText('Item template created.'));
      setNewItemName('');
      await loadTemplates();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to create item template.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCategory = async (uuid: string, currentActive: boolean) => {
    try {
      await updateAdminCategoryTemplateApi(uuid, { is_active: !currentActive });
      toast.success(translateText('Category template status updated.'));
      await loadTemplates();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to update status.'));
    }
  };

  const handleToggleProduct = async (item: ProductTemplateRecord) => {
    try {
      await updateAdminProductTemplateApi(item.uuid, { is_active: !item.is_active });
      toast.success(translateText('Item template status updated.'));
      await loadTemplates();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to update status.'));
    }
  };

  const allCategoryOptions = categories.flatMap((c) => [
    { id: c.id, label: c.name },
    ...(c.subcategories || []).map((s) => ({ id: s.id, label: `${c.name} › ${s.name}` })),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#111827] p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-brand/10 text-brand flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900 dark:text-slate-50">
              {translateText('Master Catalog Templates')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {translateText('Manage predefined industry categories, subcategories, and starter items.')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadTemplates}
          className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{translateText('Refresh')}</span>
        </button>
      </div>

      {/* Industry Tabs */}
      <div className="flex flex-wrap gap-2">
        {industries.map((ind) => (
          <button
            key={ind.uuid}
            type="button"
            onClick={() => {
              setSelectedIndustryId(ind.id);
              setNewItemCatId('');
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              selectedIndustryId === ind.id
                ? 'bg-brand text-white border-brand'
                : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {ind.name} ({ind.items_count})
          </button>
        ))}
      </div>

      {/* Quick Create Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form
          onSubmit={handleCreateCategory}
          className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 space-y-3"
        >
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-500">
            {translateText('Add Category / Subcategory Template')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              required
              placeholder="Category or Subcategory name"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
            />
            <select
              value={newCategoryParentId}
              onChange={(e) => setNewCategoryParentId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
            >
              <option value="">Top-Level Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  Subcategory of {c.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-brand text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{translateText('Add Category')}</span>
            </button>
          </div>
        </form>

        <form
          onSubmit={handleCreateProduct}
          className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 space-y-3"
        >
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-500">
            {translateText('Add Master Item Template')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="text"
              required
              placeholder="Item name (e.g. Iced Mocha)"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
            />
            <select
              value={newItemCatId}
              onChange={(e) => setNewItemCatId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
            >
              {allCategoryOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <select
              value={newItemType}
              onChange={(e) => setNewItemType(e.target.value as 'product' | 'service')}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
            >
              <option value="product">Product</option>
              <option value="service">Service</option>
            </select>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-brand text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{translateText('Add Item')}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Master Items Table */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{translateText('Loading master catalog...')}</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200/80 dark:border-slate-800 text-[10px] font-extrabold uppercase text-slate-500">
                <tr>
                  <th className="p-3.5">{translateText('Item')}</th>
                  <th className="p-3.5">{translateText('Category')}</th>
                  <th className="p-3.5">{translateText('Type')}</th>
                  <th className="p-3.5">{translateText('Status')}</th>
                  <th className="p-3.5 text-right">{translateText('Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {products.map((item) => (
                  <tr key={item.uuid}>
                    <td className="p-3.5 font-bold text-slate-900 dark:text-slate-100">{item.name}</td>
                    <td className="p-3.5 text-slate-600 dark:text-slate-300">
                      {item.parent_category_name ? `${item.parent_category_name} › ` : ''}
                      {item.category_name}
                    </td>
                    <td className="p-3.5 uppercase font-bold text-[10px]">{item.item_type}</td>
                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          item.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {item.is_active ? translateText('Published') : translateText('Disabled')}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleProduct(item)}
                        title={translateText('Toggle Template Status')}
                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Category Templates Summary */}
      {categories.length > 0 && (
        <div className="bg-white dark:bg-[#111827] p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
            {translateText('Category Templates')} ({categories.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {categories.map((cat) => (
              <div
                key={cat.uuid}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-slate-100">{cat.name}</p>
                  <p className="text-[10px] text-slate-500">
                    {(cat.subcategories || []).map((s) => s.name).join(', ')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleCategory(cat.uuid, cat.is_active)}
                  title={translateText('Toggle Category Status')}
                  className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Power className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
