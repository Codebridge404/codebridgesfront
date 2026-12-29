/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */

'use client';

import React from 'react';
import { Package, Plus, Loader2, RotateCcw, FileSpreadsheet, Download, Coffee, Layers } from 'lucide-react';
import { ProductCatalogStats } from './ProductCatalogStats';
import { ProductCatalogToolbar } from './ProductCatalogToolbar';
import { ProductCatalogFilterChips } from './ProductCatalogFilterChips';
import { ProductCatalogTableHeader } from './ProductCatalogTableHeader';
import { ProductCatalogTableRow } from './ProductCatalogTableRow';
import { ProductCatalogPagination } from './ProductCatalogPagination';
import { useProductCatalog } from './useProductCatalog';
import { exportProductsToCsv } from './productCsvUtils';
import { useTranslation } from '@/components/common';

interface ProductCatalogTableProps {
  products: any[];
  categories?: any[];
  brands?: any[];
  loading: boolean;
  onOpenAddModal: () => void;
  onOpenImportModal?: () => void;
  onViewDetail?: (product: any) => void;
  onEditProduct?: (product: any) => void;
  onDeleteProduct?: (product: any) => void;
  onAdjustStock?: (product: any) => void;
  onViewMovements?: (product: any) => void;
}

export function ProductCatalogTable({
  products,
  categories = [],
  brands = [],
  loading,
  onOpenAddModal,
  onOpenImportModal,
  onViewDetail,
  onEditProduct,
  onDeleteProduct,
  onAdjustStock,
  onViewMovements,
}: ProductCatalogTableProps) {
  const { translateText } = useTranslation();
  const {
    search,
    setSearch,
    selectedCategory,
    setSelectedCategory,
    stockStatus,
    setStockStatus,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    categoryOptions,
    stats,
    handleSortPresetChange,
    handleResetFilters,
    hasActiveFilters,
    totalItems,
    totalPages,
    validCurrentPage,
    paginatedProducts,
    currentSortPreset,
    filteredProducts,
  } = useProductCatalog(products, categories);

  const [exporting, setExporting] = React.useState(false);

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const list = hasActiveFilters && filteredProducts?.length ? filteredProducts : products;
      await exportProductsToCsv(list, 'products_catalog', {
        search: search.trim() || undefined,
        categoryId: selectedCategory !== 'all' ? selectedCategory : undefined,
        stockStatus: stockStatus !== 'all' ? stockStatus : undefined,
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-slate-900 p-3 sm:p-4 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none font-sans gap-2.5 overflow-hidden">
      {/* 1. Executive Header & Title Bar */}
      <div className="relative overflow-hidden shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-blue-500/10 dark:bg-blue-500/5 blur-2xl"
        />
        <div className="relative flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200/80 dark:border-blue-800/60 flex items-center justify-center text-brand">
            <Package className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-black text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>{translateText('Products & SKUs Catalog')}</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 dark:bg-blue-950/50 text-brand dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60">
                {products.length} {translateText('SKUs')}
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {translateText('Real-time stock valuation, unit costs, selling prices, and reorder buffer thresholds')}
            </p>
          </div>
        </div>

        <div className="relative flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={products.length === 0 || exporting}
            className="px-3.5 py-2 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-40"
            title={translateText('Export catalog to CSV via API')}
          >
            {exporting ? (
              <Loader2 className="w-4 h-4 animate-spin text-brand" />
            ) : (
              <Download className="w-4 h-4 text-brand" />
            )}
            <span>{exporting ? translateText('Exporting...') : translateText('Export (CSV)')}</span>
          </button>

          {onOpenImportModal && (
            <button
              type="button"
              onClick={onOpenImportModal}
              className="px-3.5 py-2 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
              title={translateText('Bulk import products from CSV, Excel, or Google Sheets')}
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{translateText('Import (CSV)')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAddModal}
            className="px-4 py-2 bg-brand hover:bg-brand-hover text-white rounded-xl font-black text-xs shadow-md shadow-brand/20 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{translateText('Add Product')}</span>
          </button>
        </div>
      </div>

      {/* 2. Interactive KPI Filter Badges */}
      <div className="shrink-0">
        <ProductCatalogStats
          stats={stats}
          currentStatus={stockStatus}
          onSelectStatus={(status) => {
            setStockStatus(status);
            setCurrentPage(1);
          }}
        />
      </div>

      {/* 3. Search, Filter & Sort Toolbar */}
      <div className="shrink-0">
        <ProductCatalogToolbar
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setCurrentPage(1);
          }}
          onClearSearch={() => {
            setSearch('');
            setCurrentPage(1);
          }}
          categories={categoryOptions}
          selectedCategory={selectedCategory}
          onSelectCategory={(cat) => {
            setSelectedCategory(cat);
            setCurrentPage(1);
          }}
          totalProductsCount={products.length}
          stockStatus={stockStatus}
          onSelectStockStatus={(status) => {
            setStockStatus(status);
            setCurrentPage(1);
          }}
          stats={stats}
          currentSortPreset={currentSortPreset}
          onSortPresetChange={handleSortPresetChange}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleResetFilters}
        />
      </div>

      {/* 4. Active Filter Chips */}
      {hasActiveFilters && (
        <div className="shrink-0">
          <ProductCatalogFilterChips
            search={search}
            onClearSearch={() => {
              setSearch('');
              setCurrentPage(1);
            }}
            selectedCategory={selectedCategory}
            onClearCategory={() => {
              setSelectedCategory('all');
              setCurrentPage(1);
            }}
            stockStatus={stockStatus}
            onClearStockStatus={() => {
              setStockStatus('all');
              setCurrentPage(1);
            }}
            totalFiltered={totalItems}
            totalProducts={products.length}
          />
        </div>
      )}

      {/* 5. Products Data Grid Table with Pinned Columns */}
      <div className="flex-1 min-h-0 flex flex-col gap-1 overflow-hidden">
        <div className="shrink-0 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 font-semibold px-1">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-brand/60 inline-block"></span>
            {translateText('Pinned columns:')}{' '}
            <strong className="text-slate-600 dark:text-slate-300">{translateText('Product & SKU')}</strong>{' '}
            {translateText('and')}{' '}
            <strong className="text-slate-600 dark:text-slate-300">{translateText('Category')}</strong>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 text-slate-400 dark:text-slate-500">
            <span>{translateText('↔ Scroll horizontally to view all product metrics')}</span>
          </span>
        </div>

        <div className="flex-1 min-h-0 relative overflow-auto border border-slate-200/80 dark:border-slate-800 rounded-xl">
          <table className="w-full min-w-[1550px] border-separate border-spacing-0 text-xs">
          <ProductCatalogTableHeader />

          <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 bg-transparent">
            {loading ? (
              <tr>
                <td colSpan={12} className="py-14 text-center text-slate-400 dark:text-slate-500 font-medium">
                  <Loader2 className="w-7 h-7 animate-spin mx-auto text-brand mb-2.5" />
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    {translateText('Loading live catalog products & SKUs...')}
                  </span>
                </td>
              </tr>
            ) : paginatedProducts.length === 0 ? (
              <tr>
                <td colSpan={12} className="py-14 text-center text-slate-400 dark:text-slate-500 font-medium space-y-2">
                  <Package className="w-9 h-9 mx-auto text-slate-300 dark:text-slate-700 mb-1" />
                  <p className="font-extrabold text-slate-700 dark:text-slate-300 text-sm">
                    {translateText('No Matching Products Found')}
                  </p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm mx-auto">
                    {hasActiveFilters
                      ? translateText('No products matched your search query or filter criteria. Try adjusting or clearing your filters.')
                      : translateText('No catalog products available yet. Click "Add Product" above to create your first item.')}
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-brand dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 font-bold text-xs transition-colors cursor-pointer border border-blue-200/80 dark:border-blue-800/60"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{translateText('Clear All Filters')}</span>
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              paginatedProducts.map((p: any) => (
                <ProductCatalogTableRow
                  key={p.id}
                  product={p}
                  onViewDetail={onViewDetail}
                  onEdit={onEditProduct}
                  onDelete={onDeleteProduct}
                  onAdjustStock={onAdjustStock}
                  onViewMovements={onViewMovements}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
      </div>

      {/* 6. Pagination & Row Limits */}
      <div className="shrink-0 pt-1.5 border-t border-slate-200/80 dark:border-slate-800 mt-auto">
        <ProductCatalogPagination
          pageSize={pageSize}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          currentPage={validCurrentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          onPageChange={(page) => setCurrentPage(page)}
        />
      </div>
    </div>
  );
}
