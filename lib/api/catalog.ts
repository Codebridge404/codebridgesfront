import { apiFetch, apiFetchRaw } from './client';

export async function getProductsApi(
  outletId?: string | number,
  categoryId?: string,
  search?: string,
  stockStatus?: string,
  sortBy?: string,
  sortOrder?: string
) {
  let url = `/products`;
  const params: string[] = [];
  if (outletId) params.push(`outlet_id=${outletId}`);
  if (categoryId) params.push(`category_id=${categoryId}`);
  if (search) params.push(`q=${encodeURIComponent(search)}`);
  if (stockStatus) params.push(`stock_status=${stockStatus}`);
  if (sortBy) params.push(`sort_by=${sortBy}`);
  if (sortOrder) params.push(`sort_order=${sortOrder}`);
  if (params.length > 0) url += `?${params.join('&')}`;
  return await apiFetch(url);
}

export async function exportProductsCsvApi(filters?: {
  outletId?: string | number;
  categoryId?: string;
  brandId?: string;
  search?: string;
  stockStatus?: string;
}) {
  const params: string[] = [];
  if (filters?.outletId) params.push(`outlet_id=${filters.outletId}`);
  if (filters?.categoryId && filters.categoryId !== 'all') params.push(`category_id=${filters.categoryId}`);
  if (filters?.brandId && filters.brandId !== 'all') params.push(`brand_id=${filters.brandId}`);
  if (filters?.search) params.push(`q=${encodeURIComponent(filters.search)}`);
  if (filters?.stockStatus && filters.stockStatus !== 'all') params.push(`stock_status=${filters.stockStatus}`);

  const queryStr = params.length > 0 ? `?${params.join('&')}` : '';
  const res = await apiFetchRaw(`/products/export${queryStr}`, {
    headers: { Accept: 'text/csv' },
  });

  if (!res.ok) {
    throw new Error('Failed to export products from server.');
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `products_catalog_export_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function getBarcodeProductApi(code: string) {
  return await apiFetch(`/barcodes/${encodeURIComponent(code)}`);
}

export async function createProductApi(data: any) {
  return await apiFetch('/products', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function bulkCreateProductsApi(items: any[]) {
  return await apiFetch('/products/bulk', {
    method: 'POST',
    body: JSON.stringify({ items }),
  });
}

export async function updateProductApi(id: number, data: any) {
  return await apiFetch(`/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteProductApi(id: number) {
  return await apiFetch(`/products/${id}`, {
    method: 'DELETE',
  });
}

export async function uploadProductImageApi(id: number | string, file: File | Blob) {
  const formData = new FormData();
  formData.append('image', file);

  return await apiFetch(`/products/${id}/image`, {
    method: 'POST',
    body: formData,
  });
}

// Categories & Sub Categories
export async function getCategoriesApi(type?: string, search?: string) {
  let url = '/categories';
  const params: string[] = [];
  if (type) params.push(`type=${type}`);
  if (search) params.push(`q=${encodeURIComponent(search)}`);
  if (params.length > 0) url += `?${params.join('&')}`;
  return await apiFetch(url);
}

export async function createCategoryApi(data: any) {
  return await apiFetch('/categories', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateCategoryApi(id: number, data: any) {
  return await apiFetch(`/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteCategoryApi(id: number) {
  return await apiFetch(`/categories/${id}`, {
    method: 'DELETE',
  });
}

// Brands
export async function getBrandsApi(search?: string) {
  let url = '/brands';
  if (search) url += `?q=${encodeURIComponent(search)}`;
  return await apiFetch(url);
}

export async function createBrandApi(data: any) {
  return await apiFetch('/brands', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateBrandApi(id: number, data: any) {
  return await apiFetch(`/brands/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteBrandApi(id: number) {
  return await apiFetch(`/brands/${id}`, {
    method: 'DELETE',
  });
}

// Coupons & Discounts
export async function validateCouponApi(code: string, subtotal: number) {
  return await apiFetch('/coupons/validate', {
    method: 'POST',
    body: JSON.stringify({ code, subtotal }),
  });
}

export async function getDiscountsApi() {
  return await apiFetch('/discounts');
}

// Restaurant Tables
export async function getTablesApi() {
  return await apiFetch('/tables');
}

export async function updateTableStatusApi(id: string, status: string) {
  return await apiFetch(`/tables/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function createTableApi(data: { name: string; zone?: string; capacity?: number }) {
  return await apiFetch('/tables', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export interface SplitBillPayload {
  table_id?: string | number;
  sale_id?: string | number;
  split_type: 'equal' | 'itemized';
  splits_count?: number;
  default_tender_type?: string;
  splits?: Array<{
    customer_name?: string;
    tender_type?: string;
    customer_id?: string;
    items?: Array<{
      product_id: string;
      name?: string;
      quantity: number;
      price?: number;
    }>;
  }>;
}

export async function splitBillApi(data: SplitBillPayload) {
  return await apiFetch('/sales/split-bill', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ---------------------------------------------------------------------------
// Industry-Based Catalog Templates & Status Toggles
// ---------------------------------------------------------------------------

export interface IndustryTypeRecord {
  id: number;
  uuid: string;
  code: string;
  name: string;
  description?: string | null;
  icon?: string | null;
  is_active: boolean;
  sort_order: number;
  categories_count: number;
  subcategories_count: number;
  items_count: number;
}

export interface CategoryTemplateSubRecord {
  id: number;
  uuid: string;
  parent_id: number | null;
  name: string;
  slug: string;
  image_url?: string | null;
  is_active: boolean;
  items_count: number;
  already_enabled?: boolean;
}

export interface CategoryTemplateRecord {
  id: number;
  uuid: string;
  industry_type_id: number;
  name: string;
  slug: string;
  image_url?: string | null;
  is_active: boolean;
  items_count: number;
  already_enabled?: boolean;
  subcategories: CategoryTemplateSubRecord[];
}

export interface ProductTemplateRecord {
  id: number;
  uuid: string;
  category_template_id: number;
  category_name?: string | null;
  parent_category_name?: string | null;
  industry_code?: string | null;
  name: string;
  slug: string;
  item_type: 'product' | 'service' | string;
  description?: string | null;
  image_url?: string | null;
  suggested_price: number | null;
  currency: string;
  barcode?: string | null;
  is_active: boolean;
  already_enabled?: boolean;
  tenant_product_id?: number | null;
  tenant_selling_price?: number | null;
  tenant_is_active?: boolean | null;
}

export async function getCatalogIndustriesApi(includeInactive = false): Promise<{
  status: string;
  data: IndustryTypeRecord[];
}> {
  const qs = includeInactive ? '?include_inactive=1' : '';
  return await apiFetch(`/catalog/industries${qs}`);
}

export async function getCatalogCategoryTemplatesApi(params: {
  industry_type_id?: number;
  industry_code?: string;
  include_inactive?: boolean;
}): Promise<{ status: string; data: CategoryTemplateRecord[] }> {
  const qs = new URLSearchParams();
  if (params.industry_type_id) qs.set('industry_type_id', String(params.industry_type_id));
  if (params.industry_code) qs.set('industry_code', params.industry_code);
  if (params.include_inactive) qs.set('include_inactive', '1');
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return await apiFetch(`/catalog/templates/categories${suffix}`);
}

export async function getCatalogProductTemplatesApi(params: {
  industry_type_id?: number;
  industry_code?: string;
  category_template_id?: number;
  q?: string;
  per_page?: number;
  page?: number;
  include_inactive?: boolean;
}): Promise<{
  status: string;
  data: ProductTemplateRecord[];
  meta?: { current_page: number; last_page: number; per_page: number; total: number };
}> {
  const qs = new URLSearchParams();
  if (params.industry_type_id) qs.set('industry_type_id', String(params.industry_type_id));
  if (params.industry_code) qs.set('industry_code', params.industry_code);
  if (params.category_template_id) qs.set('category_template_id', String(params.category_template_id));
  if (params.q) qs.set('q', params.q);
  if (params.per_page) qs.set('per_page', String(params.per_page));
  if (params.page) qs.set('page', String(params.page));
  if (params.include_inactive) qs.set('include_inactive', '1');
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return await apiFetch(`/catalog/templates/products${suffix}`);
}

export async function enableCatalogTemplateApi(payload: {
  product_template_id: number;
  name?: string;
  selling_price?: number;
  cost_price?: number;
  stock?: number;
  outlet_id?: number;
  sku?: string;
  barcode?: string;
}) {
  return await apiFetch('/catalog/templates/enable', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function bulkEnableCatalogTemplatesApi(
  items: Array<{
    product_template_id: number;
    selling_price?: number;
    cost_price?: number;
    stock?: number;
    outlet_id?: number;
  }>
) {
  return await apiFetch('/catalog/templates/bulk-enable', {
    method: 'POST',
    body: JSON.stringify({ items }),
  });
}

export async function updateProductStatusApi(id: number, isActive: boolean) {
  return await apiFetch(`/products/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active: isActive }),
  });
}

export async function updateCategoryStatusApi(id: number, isActive: boolean) {
  return await apiFetch(`/categories/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active: isActive }),
  });
}

export async function createAdminCategoryTemplateApi(payload: {
  industry_type_id: number;
  parent_id?: number | null;
  name: string;
  slug?: string;
  is_active?: boolean;
}) {
  return await apiFetch('/catalog/admin/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateAdminCategoryTemplateApi(
  uuid: string,
  payload: { name?: string; is_active?: boolean; sort_order?: number }
) {
  return await apiFetch(`/catalog/admin/categories/${encodeURIComponent(uuid)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function createAdminProductTemplateApi(payload: {
  category_template_id: number;
  name: string;
  item_type?: 'product' | 'service';
  description?: string;
  suggested_price?: number | null;
  currency?: string;
  is_active?: boolean;
}) {
  return await apiFetch('/catalog/admin/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateAdminProductTemplateApi(
  uuid: string,
  payload: {
    name?: string;
    item_type?: 'product' | 'service';
    description?: string;
    suggested_price?: number | null;
    is_active?: boolean;
  }
) {
  return await apiFetch(`/catalog/admin/products/${encodeURIComponent(uuid)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

