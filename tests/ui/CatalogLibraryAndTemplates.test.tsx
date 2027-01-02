import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CatalogLibraryView } from '@/components/inventory/CatalogLibraryView';
import { SuperAdminCatalogTemplatesView } from '@/components/finance/catalog/SuperAdminCatalogTemplatesView';

const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock('@/components/common', () => ({
  useTranslation: () => ({ translateText: (text: string) => text }),
  useToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
  }),
}));

const mockGetIndustries = vi.fn();
const mockGetCategories = vi.fn();
const mockGetProducts = vi.fn();
const mockEnableTemplate = vi.fn();
const mockBulkEnableTemplates = vi.fn();
const mockCreateAdminCategory = vi.fn();
const mockUpdateAdminCategory = vi.fn();
const mockCreateAdminProduct = vi.fn();
const mockUpdateAdminProduct = vi.fn();

vi.mock('@/lib/api/catalog', () => ({
  getCatalogIndustriesApi: (...args: any[]) => mockGetIndustries(...args),
  getCatalogCategoryTemplatesApi: (...args: any[]) => mockGetCategories(...args),
  getCatalogProductTemplatesApi: (...args: any[]) => mockGetProducts(...args),
  enableCatalogTemplateApi: (...args: any[]) => mockEnableTemplate(...args),
  bulkEnableCatalogTemplatesApi: (...args: any[]) => mockBulkEnableTemplates(...args),
  createAdminCategoryTemplateApi: (...args: any[]) => mockCreateAdminCategory(...args),
  updateAdminCategoryTemplateApi: (...args: any[]) => mockUpdateAdminCategory(...args),
  createAdminProductTemplateApi: (...args: any[]) => mockCreateAdminProduct(...args),
  updateAdminProductTemplateApi: (...args: any[]) => mockUpdateAdminProduct(...args),
}));

const sampleIndustries = [
  {
    id: 2,
    uuid: 'ind-rest-uuid',
    code: 'restaurant_cafe_bar',
    name: 'Restaurant, Cafe & Bar',
    is_active: true,
    sort_order: 2,
    categories_count: 5,
    subcategories_count: 15,
    items_count: 60,
  },
];

const sampleCategories = [
  {
    id: 10,
    uuid: 'cat-bev-uuid',
    industry_type_id: 2,
    name: 'Beverages',
    slug: 'beverages',
    is_active: true,
    items_count: 12,
    subcategories: [
      {
        id: 11,
        uuid: 'sub-coffee-uuid',
        parent_id: 10,
        name: 'Coffee',
        slug: 'beverages-coffee',
        is_active: true,
        items_count: 4,
      },
    ],
  },
];

const sampleProducts = [
  {
    id: 101,
    uuid: 'prod-latte-uuid',
    category_template_id: 11,
    category_name: 'Coffee',
    parent_category_name: 'Beverages',
    name: 'Iced Latte',
    slug: 'iced-latte',
    item_type: 'product',
    suggested_price: null,
    currency: 'USD',
    is_active: true,
    already_enabled: false,
  },
];

describe('Industry-Based Catalog Templates UI Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetIndustries.mockResolvedValue({ status: 'success', data: sampleIndustries });
    mockGetCategories.mockResolvedValue({ status: 'success', data: sampleCategories });
    mockGetProducts.mockResolvedValue({ status: 'success', data: sampleProducts });
    mockEnableTemplate.mockResolvedValue({ status: 'success', message: 'Enabled.' });
    mockBulkEnableTemplates.mockResolvedValue({ status: 'success', message: '1 item(s) enabled.' });
    mockCreateAdminCategory.mockResolvedValue({ status: 'success' });
    mockUpdateAdminCategory.mockResolvedValue({ status: 'success' });
    mockCreateAdminProduct.mockResolvedValue({ status: 'success' });
    mockUpdateAdminProduct.mockResolvedValue({ status: 'success' });
  });

  it('CatalogLibraryView loads industries/items, lets customer set price & stock, and bulk-enables templates', async () => {
    render(<CatalogLibraryView />);

    expect(await screen.findByText('Restaurant, Cafe & Bar')).toBeInTheDocument();
    expect(await screen.findByText('Iced Latte')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Price for Iced Latte'), { target: { value: '2.50' } });
    fireEvent.change(screen.getByLabelText('Stock for Iced Latte'), { target: { value: '100' } });
    fireEvent.click(screen.getByLabelText('Select Iced Latte'));
    fireEvent.click(screen.getByText(/Enable Selected Items/i));

    await waitFor(() => {
      expect(mockBulkEnableTemplates).toHaveBeenCalledWith([
        { product_template_id: 101, selling_price: 2.5, stock: 100 },
      ]);
    });
  });

  it('SuperAdminCatalogTemplatesView creates category/item templates and toggles template status', async () => {
    render(<SuperAdminCatalogTemplatesView />);

    expect(await screen.findByText('Master Catalog Templates')).toBeInTheDocument();
    expect(await screen.findByText('Iced Latte')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Category or Subcategory name'), {
      target: { value: 'Specialty Tea' },
    });
    fireEvent.click(screen.getByText('Add Category'));

    await waitFor(() => {
      expect(mockCreateAdminCategory).toHaveBeenCalledWith(
        expect.objectContaining({ industry_type_id: 2, name: 'Specialty Tea' })
      );
    });

    fireEvent.change(screen.getByPlaceholderText('Item name (e.g. Iced Mocha)'), {
      target: { value: 'Iced Mocha' },
    });
    fireEvent.click(screen.getByText('Add Item'));

    await waitFor(() => {
      expect(mockCreateAdminProduct).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Iced Mocha', item_type: 'product' })
      );
    });

    fireEvent.click(screen.getByTitle('Toggle Template Status'));
    await waitFor(() => {
      expect(mockUpdateAdminProduct).toHaveBeenCalledWith('prod-latte-uuid', { is_active: false });
    });
  });
});
