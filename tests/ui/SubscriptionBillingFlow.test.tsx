import React, { useState } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SubscriptionPlansTab } from '@/components/ui/subscription-hub/SubscriptionPlansTab';
import { OrgModuleFleetCard } from '@/components/organization/dashboard/OrgModuleFleetCard';
import RenewSubscriptionPage from '@/app/organization/billing/renew/page';
import { SubscriptionPlan } from '@/components/finance/billing/types';

// ---- Common mocks ----
vi.mock('@/components/common', () => ({
  useTranslation: () => ({ translateText: (text: string) => text }),
  useConfirm: () => ({
    moduleToggle: vi.fn().mockResolvedValue(true),
  }),
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
  }),
}));

vi.mock('@/components/common/LanguageContext', () => ({
  useTranslation: () => ({ translateText: (text: string) => text }),
}));

const mockCreateCheckout = vi.fn();
const mockGetPlatformBillingSubscription = vi.fn();
const mockGetAuthUser = vi.fn();
const mockGetPlatformModules = vi.fn();
const mockUpdateTenantModules = vi.fn();

vi.mock('@/lib/api', () => ({
  initiatePlatformCheckoutApi: (...args: any[]) => mockCreateCheckout(...args),
  getPlatformBillingSubscriptionApi: (...args: any[]) => mockGetPlatformBillingSubscription(...args),
  getAuthUser: (...args: any[]) => mockGetAuthUser(...args),
}));

vi.mock('@/lib/api/modules', () => ({
  getPlatformModulesApi: (...args: any[]) => mockGetPlatformModules(...args),
}));

vi.mock('@/lib/api/tenants', () => ({
  updateTenantModulesApi: (...args: any[]) => mockUpdateTenantModules(...args),
}));

vi.mock('@/components/ui/SubscriptionHubModal', () => ({
  SubscriptionHubModal: ({ isOpen, initialModuleId }: any) =>
    isOpen ? (
      <div data-testid="subscription-hub-modal">
        Modal Open (module: {initialModuleId ?? 'family'})
      </div>
    ) : null,
}));

const sampleModulePlan: SubscriptionPlan = {
  id: 10,
  uuid: 'plan-pos-uuid',
  slug: 'module_pos_management',
  tier_code: 'pos-management',
  plan_type: 'module',
  name: 'POS Management',
  priceMonthly: 5,
  priceAnnual: 50,
  currency: 'USD',
  popular: false,
  is_active: true,
  maxOutlets: 1,
  maxRegisters: 2,
  maxStaff: 10,
  modulesIncluded: ['POS Management'],
  module_keys: ['pos-management'],
  activeTenantsCount: 0,
};

const sampleProviders = [
  {
    id: 3,
    uuid: 'prov-khqr',
    name: 'Bakong KHQR Sandbox',
    provider: 'bakong_khqr',
    environment: 'sandbox',
  },
];

describe('Subscription & Billing UI Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetAuthUser.mockReturnValue({
      id: 31,
      role: 'organization',
      tenant_id: 13,
      tenant_name: 'sdq',
    });
  });

  it('SubscriptionPlansTab shows Monthly & Yearly toggle on single-module checkout and updates price', async () => {
    mockCreateCheckout.mockResolvedValue({
      success: true,
      data: {
        payment: {
          merchant_reference: 'CB-SUB-13-TEST01',
          expected_amount: '50.00',
          expected_currency: 'USD',
          expires_at: null,
        },
      },
    });

    function Wrapper() {
      const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'annual'>('monthly');
      return (
        <SubscriptionPlansTab
          plans={[]}
          activeSubscription={null}
          subscriptions={[]}
          providers={sampleProviders}
          billingPeriod={billingPeriod}
          onToggleBillingPeriod={setBillingPeriod}
          onCheckoutCompleted={vi.fn()}
          onViewInvoices={vi.fn()}
          initialSelectedPlan={sampleModulePlan}
        />
      );
    }

    render(<Wrapper />);

    // Step 2 opens directly with Monthly price ($5.00)
    expect(screen.getByText('POS Management')).toBeInTheDocument();
    expect(screen.getByText('$5.00')).toBeInTheDocument();
    expect(screen.getByText('Monthly')).toBeInTheDocument();
    expect(screen.getByText('Yearly')).toBeInTheDocument();
    expect(screen.getByText('Save')).toBeInTheDocument();

    // Switch to Yearly -> price updates to $50.00
    fireEvent.click(screen.getByText('Yearly'));
    expect(screen.getByText('$50.00')).toBeInTheDocument();

    // Submit checkout -> sends billing_cycle: 'annual'
    fireEvent.click(screen.getByRole('button', { name: /Proceed to Payment/i }));

    await waitFor(() => {
      expect(mockCreateCheckout).toHaveBeenCalledWith(
        expect.objectContaining({
          plan_id: 10,
          billing_cycle: 'annual',
          provider_account_id: 3,
        })
      );
    });

    // Security check: frontend must ONLY send IDs/cycle, NEVER price/total/amount
    const sentPayload = mockCreateCheckout.mock.calls[0][0];
    expect(sentPayload).not.toHaveProperty('price');
    expect(sentPayload).not.toHaveProperty('total');
    expect(sentPayload).not.toHaveProperty('amount');
    expect(sentPayload).not.toHaveProperty('expected_amount');
    expect(sentPayload).not.toHaveProperty('status');
  });

  it('OrgModuleFleetCard locks unpaid paid modules (including Bill-Subscription) and opens subscribe modal', async () => {
    const onOpenModal = vi.fn();
    mockGetPlatformModules.mockResolvedValue([
      {
        id: 'pos-management',
        name: 'POS Management',
        monogram: 'POS',
        category: 'Core Commerce',
        description: 'POS suite',
        icon: 'Store',
        href: '/pos/dashboard',
        is_core: false,
        is_active: true,
      },
      {
        id: 'bill-subscription',
        name: 'Bill-Subscription',
        monogram: 'BILL',
        category: 'Finance',
        description: 'Customer recurring bills',
        icon: 'CreditCard',
        href: '/subscription',
        is_core: false,
        is_active: true,
      },
    ]);

    mockGetPlatformBillingSubscription.mockResolvedValue({
      success: true,
      data: {
        subscription: null,
        subscriptions: [],
        module_access: [
          {
            module_id: 'pos-management',
            name: 'POS Management',
            category: 'Core Commerce',
            unlocked: false,
            access_source: 'locked',
            covered_by_family: true,
            status: 'locked',
            expires_at: null,
            grace_period_ends_at: null,
          },
          {
            module_id: 'bill-subscription',
            name: 'Bill-Subscription',
            category: 'Finance',
            unlocked: false,
            access_source: 'locked',
            covered_by_family: true,
            status: 'locked',
            expires_at: null,
            grace_period_ends_at: null,
          },
        ],
        payments: [],
        billing_events: [],
      },
    });

    render(
      <OrgModuleFleetCard
        orgName="sdq"
        enabledModules={['pos-management', 'bill-subscription']}
        onModulesUpdated={vi.fn()}
        onOpenSubscriptionModal={onOpenModal}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('POS Management')).toBeInTheDocument();
      expect(screen.getByText('Bill-Subscription')).toBeInTheDocument();
    });

    // Neither module should show Launch or Built-in Core when unpaid
    expect(screen.queryByText('Launch')).not.toBeInTheDocument();
    expect(screen.queryByText('Built-in Core')).not.toBeInTheDocument();

    // Clicking Subscribe opens SubscriptionHubModal for that specific module
    const subscribeButtons = screen.getAllByRole('button', { name: /Subscribe/i });
    expect(subscribeButtons.length).toBe(2);
    fireEvent.click(subscribeButtons[0]);
    expect(onOpenModal).toHaveBeenCalledWith('pos-management');
  });

  it('OrgModuleFleetCard unlocks paid modules and shows Launch + accurate subscribed count', async () => {
    mockGetPlatformModules.mockResolvedValue([
      {
        id: 'pos-management',
        name: 'POS Management',
        monogram: 'POS',
        category: 'Core Commerce',
        description: 'POS suite',
        icon: 'Store',
        href: '/pos/dashboard',
        is_core: false,
        is_active: true,
      },
    ]);

    mockGetPlatformBillingSubscription.mockResolvedValue({
      success: true,
      data: {
        subscription: { id: 25, status: 'active' },
        subscriptions: [{ id: 25, status: 'active' }],
        module_access: [
          {
            module_id: 'pos-management',
            name: 'POS Management',
            category: 'Core Commerce',
            unlocked: true,
            access_source: 'family',
            covered_by_family: true,
            status: 'active',
            expires_at: '2027-12-29T00:00:00Z',
            grace_period_ends_at: '2028-01-12T00:00:00Z',
          },
        ],
        payments: [],
        billing_events: [],
      },
    });

    render(
      <OrgModuleFleetCard
        orgName="Coffee"
        enabledModules={['pos', 'pos-management']}
        onModulesUpdated={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Launch')).toBeInTheDocument();
    });
    expect(screen.getByText('1 Subscribed')).toBeInTheDocument();
  });

  it('RenewSubscriptionPage shows expired contracts & locked modules and opens SubscriptionHubModal on Pay Again', async () => {
    mockGetPlatformBillingSubscription.mockResolvedValue({
      success: true,
      data: {
        subscription: {
          id: 25,
          plan_name: 'family_business',
          plan_type: 'family',
          status: 'suspended',
          expires_at: '2026-12-14T10:00:00Z',
        },
        subscriptions: [
          {
            id: 25,
            plan_name: 'family_business',
            plan_type: 'family',
            status: 'suspended',
            expires_at: '2026-12-14T10:00:00Z',
          },
        ],
        module_access: [
          {
            module_id: 'pos-management',
            name: 'POS Management',
            category: 'Core Commerce',
            unlocked: false,
            access_source: 'locked',
            covered_by_family: true,
            status: 'locked',
            expires_at: null,
            grace_period_ends_at: null,
          },
        ],
        payments: [],
        billing_events: [],
      },
    });

    render(<RenewSubscriptionPage />);

    await waitFor(() => {
      expect(screen.getByText('Renew & Pay Subscription')).toBeInTheDocument();
      expect(screen.getByText('family_business')).toBeInTheDocument();
      expect(screen.getByText('POS Management')).toBeInTheDocument();
    });

    // Click Pay Again on the locked module -> opens SubscriptionHubModal with pos-management
    const payAgainButtons = screen.getAllByRole('button', { name: /^Pay Again$/i });
    fireEvent.click(payAgainButtons[payAgainButtons.length - 1]);

    expect(screen.getByTestId('subscription-hub-modal')).toHaveTextContent(
      'Modal Open (module: pos)'
    );
  });

  it('SubscriptionPlansTab submits exact matched module_id on multi-key plan and revalidates removed provider', async () => {
    mockCreateCheckout.mockResolvedValue({
      success: true,
      data: {
        payment: {
          merchant_reference: 'CB-SUB-13-INV01',
          expected_amount: '5.00',
          expected_currency: 'USD',
          expires_at: null,
        },
      },
    });

    const multiKeyPlan: SubscriptionPlan = {
      ...sampleModulePlan,
      id: 44,
      name: 'Selectable Module Plan',
      module_keys: ['pos-management', 'inventory-suite'],
    };

    const { rerender } = render(
      <SubscriptionPlansTab
        plans={[]}
        activeSubscription={null}
        subscriptions={[]}
        providers={sampleProviders}
        billingPeriod="monthly"
        onToggleBillingPeriod={vi.fn()}
        onCheckoutCompleted={vi.fn()}
        onViewInvoices={vi.fn()}
        initialSelectedPlan={multiKeyPlan}
        initialModuleKey="inventory-suite"
      />
    );

    // Refresh providers: remove provider 3, replace with only provider 7
    rerender(
      <SubscriptionPlansTab
        plans={[]}
        activeSubscription={null}
        subscriptions={[]}
        providers={[
          {
            id: 7,
            uuid: 'prov-aba',
            name: 'ABA PayWay',
            provider: 'aba_payway',
            environment: 'sandbox',
          },
        ]}
        billingPeriod="monthly"
        onToggleBillingPeriod={vi.fn()}
        onCheckoutCompleted={vi.fn()}
        onViewInvoices={vi.fn()}
        initialSelectedPlan={multiKeyPlan}
        initialModuleKey="inventory-suite"
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Proceed to Payment/i }));

    await waitFor(() => {
      expect(mockCreateCheckout).toHaveBeenCalledWith(
        expect.objectContaining({
          plan_id: 44,
          provider_account_id: 7,
          module_id: 'inventory-suite',
        })
      );
    });
  });

  it('SubscriptionPlansTab disables checkout and never falls back to another module when catalog refresh drops the requested key', () => {
    const multiKeyPlan: SubscriptionPlan = {
      ...sampleModulePlan,
      id: 44,
      name: 'Selectable Module Plan',
      module_keys: ['pos-management', 'inventory-suite'],
    };

    const { rerender } = render(
      <SubscriptionPlansTab
        plans={[]}
        activeSubscription={null}
        subscriptions={[]}
        providers={sampleProviders}
        billingPeriod="monthly"
        onToggleBillingPeriod={vi.fn()}
        onCheckoutCompleted={vi.fn()}
        onViewInvoices={vi.fn()}
        initialSelectedPlan={multiKeyPlan}
        initialModuleKey="inventory-suite"
      />
    );

    // Simulate catalog refresh dropping inventory-suite -> initialSelectedPlan and initialModuleKey become null
    rerender(
      <SubscriptionPlansTab
        plans={[]}
        activeSubscription={null}
        subscriptions={[]}
        providers={sampleProviders}
        billingPeriod="monthly"
        onToggleBillingPeriod={vi.fn()}
        onCheckoutCompleted={vi.fn()}
        onViewInvoices={vi.fn()}
        initialSelectedPlan={null}
        initialModuleKey={null}
      />
    );

    const submitBtn = screen.getByRole('button', { name: /Proceed to Payment/i });
    expect(submitBtn).toBeDisabled();
    fireEvent.click(submitBtn);
    expect(mockCreateCheckout).not.toHaveBeenCalled();
  });
});
