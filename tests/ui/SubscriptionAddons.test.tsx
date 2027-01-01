import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SubscriptionAddonsTab } from '@/components/ui/subscription-hub/SubscriptionAddonsTab';
import { SuperAdminAddonsPanel } from '@/components/finance/billing/SuperAdminAddonsPanel';

const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock('@/components/common', () => ({
  useTranslation: () => ({ translateText: (text: string) => text }),
  useToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
  }),
}));

const mockGetBillingAddons = vi.fn();
const mockGetActiveBillingAddons = vi.fn();
const mockPreviewBillingAddons = vi.fn();
const mockCheckoutBillingAddons = vi.fn();
const mockCancelBillingAddon = vi.fn();
const mockGetSuperAdminAddons = vi.fn();
const mockCreateSuperAdminAddon = vi.fn();
const mockToggleSuperAdminAddonStatus = vi.fn();

vi.mock('@/lib/api', () => ({
  getBillingAddonsApi: (...args: any[]) => mockGetBillingAddons(...args),
  getActiveBillingAddonsApi: (...args: any[]) => mockGetActiveBillingAddons(...args),
  previewBillingAddonsApi: (...args: any[]) => mockPreviewBillingAddons(...args),
  checkoutBillingAddonsApi: (...args: any[]) => mockCheckoutBillingAddons(...args),
  cancelBillingAddonApi: (...args: any[]) => mockCancelBillingAddon(...args),
}));

vi.mock('@/lib/api/billing', () => ({
  getSuperAdminAddonsApi: (...args: any[]) => mockGetSuperAdminAddons(...args),
  createSuperAdminAddonApi: (...args: any[]) => mockCreateSuperAdminAddon(...args),
  toggleSuperAdminAddonStatusApi: (...args: any[]) => mockToggleSuperAdminAddonStatus(...args),
}));

const sampleCatalog = [
  {
    id: 1,
    uuid: 'addon-outlet-uuid',
    name: 'Extra Store Outlet',
    code: 'addon_outlet',
    resource_type: 'outlet' as const,
    units_per_quantity: 1,
    monthly_price: '5.00',
    annual_price: '50.00',
    currency: 'USD',
    is_active: true,
  },
  {
    id: 2,
    uuid: 'addon-staff-uuid',
    name: 'Extra Staff Member',
    code: 'addon_staff',
    resource_type: 'staff' as const,
    units_per_quantity: 1,
    monthly_price: '1.00',
    annual_price: '10.00',
    currency: 'USD',
    is_active: true,
  },
];

const sampleActiveAddons = [
  {
    id: 11,
    uuid: 'tenant-addon-uuid-1',
    tenant_subscription_id: 50,
    subscription_addon_id: 1,
    quantity: 2,
    unit_price: '50.00',
    total_amount: '100.00',
    currency: 'USD',
    billing_cycle: 'annual',
    status: 'active',
    cancel_at_period_end: false,
    expires_at: '2028-01-01T00:00:00Z',
    addon: sampleCatalog[0],
  },
];

describe('Subscription Add-ons UI Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetBillingAddons.mockResolvedValue({ success: true, data: sampleCatalog });
    mockGetActiveBillingAddons.mockResolvedValue({ success: true, data: sampleActiveAddons });
    mockPreviewBillingAddons.mockResolvedValue({
      success: true,
      data: {
        billing_cycle: 'annual',
        currency: 'USD',
        proration_ratio: 0.5,
        amount_due_now: 50,
        full_cycle_addon_total: 100,
        current_plan_price: 790,
        next_renewal_total: 890,
        items: [],
      },
    });
    mockCheckoutBillingAddons.mockResolvedValue({
      success: true,
      message: 'Add-on checkout created.',
      data: {
        payment: {
          id: 901,
          uuid: 'pay-addon-901',
          merchant_reference: 'CB-ADDON-901',
          expected_amount: '50.00',
          expected_currency: 'USD',
          status: 'pending',
        },
        addons: [],
      },
    });
    mockCancelBillingAddon.mockResolvedValue({
      success: true,
      message: 'Add-on scheduled for cancellation.',
    });
    mockGetSuperAdminAddons.mockResolvedValue({ success: true, data: sampleCatalog });
    mockCreateSuperAdminAddon.mockResolvedValue({ success: true, message: 'Add-on created.' });
    mockToggleSuperAdminAddonStatus.mockResolvedValue({ success: true });
  });

  it('SubscriptionAddonsTab previews server-calculated proration, submits checkout, and cancels active add-ons', async () => {
    const onCheckoutCompleted = vi.fn().mockResolvedValue(undefined);
    const onViewInvoices = vi.fn();

    render(
      <SubscriptionAddonsTab
        activeSubscription={{
          id: 50,
          uuid: 'sub-50',
          tenant_id: 13,
          plan_id: 19,
          plan_name: 'Professional Family',
          billing_cycle: 'annual',
          status: 'active',
          agreed_price: 790,
          currency: 'USD',
          starts_at: '2026-12-31T00:00:00Z',
          expires_at: '2027-12-31T00:00:00Z',
        }}
        providers={[
          {
            id: 3,
            uuid: 'prov-aba-3',
            name: 'ABA PayWay',
            provider: 'aba_payway',
            environment: 'sandbox',
          },
        ]}
        onCheckoutCompleted={onCheckoutCompleted}
        onViewInvoices={onViewInvoices}
      />
    );

    expect(await screen.findByText('Extra Store Outlet')).toBeInTheDocument();
    expect(screen.getByText('Extra Staff Member')).toBeInTheDocument();
    expect(screen.getByText('Extra Store Outlet × 2')).toBeInTheDocument();

    // Increment Extra Store Outlet quantity twice
    const plusOutletBtn = screen.getByLabelText('Increase Extra Store Outlet');
    fireEvent.click(plusOutletBtn);
    fireEvent.click(plusOutletBtn);

    await waitFor(() => {
      expect(mockPreviewBillingAddons).toHaveBeenCalledWith([{ addon_id: 1, quantity: 2 }]);
    });

    expect(await screen.findByText('USD 50.00')).toBeInTheDocument();
    expect(screen.getByText('USD 890.00')).toBeInTheDocument();

    // Submit checkout
    fireEvent.click(screen.getByText('Continue to Payment'));

    await waitFor(() => {
      expect(mockCheckoutBillingAddons).toHaveBeenCalledWith({
        provider_account_id: 3,
        items: [{ addon_id: 1, quantity: 2 }],
      });
    });

    expect(await screen.findByText(/CB-ADDON-901/)).toBeInTheDocument();
    expect(onCheckoutCompleted).toHaveBeenCalledTimes(1);

    // Cancel existing active add-on
    fireEvent.click(screen.getByText('Cancel Add-on'));
    await waitFor(() => {
      expect(mockCancelBillingAddon).toHaveBeenCalledWith('tenant-addon-uuid-1');
    });
  });

  it('SuperAdminAddonsPanel lists add-ons, creates a new add-on, and toggles active status', async () => {
    const onToast = vi.fn();

    render(<SuperAdminAddonsPanel onToast={onToast} />);

    expect(await screen.findByText('Subscription Add-on Pricing Catalog')).toBeInTheDocument();
    expect(screen.getByText('Extra Store Outlet')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Extra Store Outlet'), {
      target: { value: 'Extra POS Register' },
    });
    fireEvent.change(screen.getByPlaceholderText('addon_outlet_pack'), {
      target: { value: 'addon_register' },
    });
    fireEvent.click(screen.getByText('Add'));

    await waitFor(() => {
      expect(mockCreateSuperAdminAddon).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Extra POS Register',
          code: 'addon_register',
          currency: 'USD',
        })
      );
    });

    const toggleButtons = screen.getAllByTitle('Toggle Active');
    fireEvent.click(toggleButtons[0]);

    await waitFor(() => {
      expect(mockToggleSuperAdminAddonStatus).toHaveBeenCalledWith('addon-outlet-uuid', false);
    });
  });
});
