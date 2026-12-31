import React, { useState } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SubscriptionPlansTab } from '@/components/ui/subscription-hub/SubscriptionPlansTab';
import { SubscriptionCapacityTab } from '@/components/ui/subscription-hub/SubscriptionCapacityTab';
import { SubscriptionInvoicesTab } from '@/components/ui/subscription-hub/SubscriptionInvoicesTab';
import { RefundRequestsPanel } from '@/components/finance/billing/RefundRequestsPanel';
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
const mockCancelPlatformSubscription = vi.fn();
const mockResumePlatformSubscription = vi.fn();
const mockGetTenantRefundRequests = vi.fn();
const mockRequestPlatformRefund = vi.fn();
const mockGetSuperAdminRefundRequests = vi.fn();
const mockReviewSuperAdminRefundRequest = vi.fn();
const mockGetAuthUser = vi.fn();
const mockGetPlatformModules = vi.fn();
const mockUpdateTenantModules = vi.fn();

vi.mock('@/lib/api', () => ({
  initiatePlatformCheckoutApi: (...args: any[]) => mockCreateCheckout(...args),
  getPlatformBillingSubscriptionApi: (...args: any[]) => mockGetPlatformBillingSubscription(...args),
  cancelPlatformSubscriptionApi: (...args: any[]) => mockCancelPlatformSubscription(...args),
  resumePlatformSubscriptionApi: (...args: any[]) => mockResumePlatformSubscription(...args),
  getTenantRefundRequestsApi: (...args: any[]) => mockGetTenantRefundRequests(...args),
  requestPlatformRefundApi: (...args: any[]) => mockRequestPlatformRefund(...args),
  getSuperAdminRefundRequestsApi: (...args: any[]) => mockGetSuperAdminRefundRequests(...args),
  reviewSuperAdminRefundRequestApi: (...args: any[]) => mockReviewSuperAdminRefundRequest(...args),
  getAuthUser: (...args: any[]) => mockGetAuthUser(...args),
}));

vi.mock('@/lib/api/billing', () => ({
  cancelPlatformSubscriptionApi: (...args: any[]) => mockCancelPlatformSubscription(...args),
  resumePlatformSubscriptionApi: (...args: any[]) => mockResumePlatformSubscription(...args),
  getSubscriptionRefundPreviewApi: vi.fn().mockResolvedValue({ success: true, data: { eligible: false } }),
  getTenantRefundRequestsApi: (...args: any[]) => mockGetTenantRefundRequests(...args),
  requestPlatformRefundApi: (...args: any[]) => mockRequestPlatformRefund(...args),
  getSuperAdminRefundRequestsApi: (...args: any[]) => mockGetSuperAdminRefundRequests(...args),
  reviewSuperAdminRefundRequestApi: (...args: any[]) => mockReviewSuperAdminRefundRequest(...args),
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

  it('SubscriptionPlansTab shows Prorated Upgrade preview and server-verified proration credit after checkout', async () => {
    const starterFamilyPlan: SubscriptionPlan = {
      ...sampleModulePlan,
      id: 101,
      name: 'Starter Family',
      slug: 'starter-family',
      plan_type: 'family',
      priceMonthly: 19,
      priceAnnual: 190,
      module_keys: [],
    };
    const businessFamilyPlan: SubscriptionPlan = {
      ...sampleModulePlan,
      id: 102,
      name: 'Business Family',
      slug: 'business-family',
      plan_type: 'family',
      priceMonthly: 39,
      priceAnnual: 390,
      module_keys: [],
    };

    mockCreateCheckout.mockResolvedValueOnce({
      success: true,
      data: {
        tenant_subscription_id: 202,
        change_type: 'upgrade',
        proration_credit: 190,
        scheduled_starts_at: null,
        payment: {
          id: 901,
          uuid: 'pay-901',
          merchant_reference: 'CB-SUB-UPG-200',
          expected_amount: '200.00',
          expected_currency: 'USD',
          status: 'pending',
        },
      },
    });

    render(
      <SubscriptionPlansTab
        plans={[starterFamilyPlan, businessFamilyPlan]}
        activeSubscription={{
          id: 201,
          uuid: 'sub-201',
          tenant_id: 13,
          plan_id: 101,
          plan_name: 'Starter Family',
          plan_type: 'family',
          billing_cycle: 'annual',
          agreed_price: 190,
          currency: 'USD',
          status: 'active',
          starts_at: '2026-12-31T09:00:00Z',
          expires_at: '2027-12-31T09:00:00Z',
        }}
        subscriptions={[
          {
            id: 201,
            uuid: 'sub-201',
            tenant_id: 13,
            plan_id: 101,
            plan_name: 'Starter Family',
            plan_type: 'family',
            billing_cycle: 'annual',
            agreed_price: 190,
            currency: 'USD',
            status: 'active',
            starts_at: '2026-12-31T09:00:00Z',
            expires_at: '2027-12-31T09:00:00Z',
          },
        ]}
        providers={sampleProviders}
        billingPeriod="annual"
        onToggleBillingPeriod={vi.fn()}
        onCheckoutCompleted={vi.fn().mockResolvedValue(undefined)}
        onViewInvoices={vi.fn()}
        initialSelectedPlan={businessFamilyPlan}
      />
    );

    expect(screen.getByText('Prorated Upgrade')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Proceed to Payment/i }));

    await waitFor(() => {
      expect(screen.getByText(/Proration Credit Applied/i)).toBeInTheDocument();
      expect(screen.getByText('-USD 190.00')).toBeInTheDocument();
      expect(screen.getByText('USD 200.00')).toBeInTheDocument();
    });
  });

  it('SubscriptionPlansTab shows Scheduled Downgrade preview and start date after checkout', async () => {
    const starterFamilyPlan: SubscriptionPlan = {
      ...sampleModulePlan,
      id: 101,
      name: 'Starter Family',
      slug: 'starter-family',
      plan_type: 'family',
      priceMonthly: 19,
      priceAnnual: 190,
      module_keys: [],
    };
    const businessFamilyPlan: SubscriptionPlan = {
      ...sampleModulePlan,
      id: 102,
      name: 'Business Family',
      slug: 'business-family',
      plan_type: 'family',
      priceMonthly: 39,
      priceAnnual: 390,
      module_keys: [],
    };

    mockCreateCheckout.mockResolvedValueOnce({
      success: true,
      data: {
        tenant_subscription_id: 203,
        change_type: 'downgrade',
        proration_credit: 0,
        scheduled_starts_at: '2027-12-31T09:00:00Z',
        payment: {
          id: 902,
          uuid: 'pay-902',
          merchant_reference: 'CB-SUB-DOWN-190',
          expected_amount: '190.00',
          expected_currency: 'USD',
          status: 'pending',
        },
      },
    });

    render(
      <SubscriptionPlansTab
        plans={[starterFamilyPlan, businessFamilyPlan]}
        activeSubscription={{
          id: 202,
          uuid: 'sub-202',
          tenant_id: 13,
          plan_id: 102,
          plan_name: 'Business Family',
          plan_type: 'family',
          billing_cycle: 'annual',
          agreed_price: 390,
          currency: 'USD',
          status: 'active',
          starts_at: '2026-12-31T09:00:00Z',
          expires_at: '2027-12-31T09:00:00Z',
        }}
        subscriptions={[
          {
            id: 202,
            uuid: 'sub-202',
            tenant_id: 13,
            plan_id: 102,
            plan_name: 'Business Family',
            plan_type: 'family',
            billing_cycle: 'annual',
            agreed_price: 390,
            currency: 'USD',
            status: 'active',
            starts_at: '2026-12-31T09:00:00Z',
            expires_at: '2027-12-31T09:00:00Z',
          },
        ]}
        providers={sampleProviders}
        billingPeriod="annual"
        onToggleBillingPeriod={vi.fn()}
        onCheckoutCompleted={vi.fn().mockResolvedValue(undefined)}
        onViewInvoices={vi.fn()}
        initialSelectedPlan={starterFamilyPlan}
      />
    );

    expect(screen.getByText('Scheduled Downgrade')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Proceed to Payment/i }));

    await waitFor(() => {
      expect(screen.getByText(/Scheduled Downgrade/i)).toBeInTheDocument();
      expect(screen.getByText(/Your current Family plan remains active until then/i)).toBeInTheDocument();
    });
  });

  it('SubscriptionCapacityTab supports Cancel Plan modal, Undo Cancellation, and Cancelled state actions', async () => {
    const onUpdated = vi.fn().mockResolvedValue(undefined);
    const onPlans = vi.fn();
    const onInvoices = vi.fn();

    mockCancelPlatformSubscription.mockResolvedValueOnce({
      success: true,
      message: 'Subscription cancellation scheduled.',
      data: { status: 'active', cancel_at_period_end: true },
    });

    const activeSub = {
      id: 301,
      uuid: 'sub-uuid-301',
      tenant_id: 13,
      plan_id: 102,
      plan_name: 'Business Family',
      plan_type: 'family' as const,
      billing_cycle: 'annual',
      agreed_price: 390,
      currency: 'USD',
      status: 'active',
      starts_at: '2026-12-31T09:00:00Z',
      expires_at: '2027-12-31T09:00:00Z',
      cancel_at_period_end: false,
      available_actions: { can_cancel: true, can_resume: false, can_resubscribe: false },
    };

    const { rerender } = render(
      <SubscriptionCapacityTab
        subscription={activeSub}
        subscriptions={[activeSub]}
        usage={null}
        pendingPayment={null}
        onNavigateToPlans={onPlans}
        onNavigateToInvoices={onInvoices}
        onSubscriptionUpdated={onUpdated}
      />
    );

    // 1. Active state: click Cancel Plan -> modal opens -> submit cancellation
    fireEvent.click(screen.getByRole('button', { name: /Cancel Plan/i }));
    expect(screen.getByText('Cancel your subscription?')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Missing features'));
    fireEvent.change(screen.getByLabelText(/Additional feedback/i), {
      target: { value: 'Switching next year' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Cancellation/i }));

    await waitFor(() => {
      expect(mockCancelPlatformSubscription).toHaveBeenCalledWith('sub-uuid-301', {
        reason: 'missing_features',
        feedback: 'Switching next year',
        confirm: true,
      });
      expect(onUpdated).toHaveBeenCalled();
    });

    // 2. Scheduled cancellation state: shows Cancellation Scheduled + Undo Cancellation
    mockResumePlatformSubscription.mockResolvedValueOnce({
      success: true,
      message: 'Subscription cancellation reversed.',
      data: { status: 'active', cancel_at_period_end: false },
    });

    const scheduledSub = {
      ...activeSub,
      cancel_at_period_end: true,
      available_actions: { can_cancel: false, can_resume: true, can_resubscribe: false },
    };

    rerender(
      <SubscriptionCapacityTab
        subscription={scheduledSub}
        subscriptions={[scheduledSub]}
        usage={null}
        pendingPayment={null}
        onNavigateToPlans={onPlans}
        onNavigateToInvoices={onInvoices}
        onSubscriptionUpdated={onUpdated}
      />
    );

    expect(screen.getByText('Cancellation Scheduled')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Undo Cancellation/i }));

    await waitFor(() => {
      expect(mockResumePlatformSubscription).toHaveBeenCalledWith('sub-uuid-301');
    });

    // 3. Cancelled state: shows Cancelled, Your subscription has ended, Resubscribe & View Receipts
    const cancelledSub = {
      ...activeSub,
      status: 'cancelled',
      cancel_at_period_end: false,
      cancelled_at: '2027-12-31T09:00:00Z',
      available_actions: { can_cancel: false, can_resume: false, can_resubscribe: true },
    };

    rerender(
      <SubscriptionCapacityTab
        subscription={cancelledSub}
        subscriptions={[]}
        usage={null}
        pendingPayment={null}
        onNavigateToPlans={onPlans}
        onNavigateToInvoices={onInvoices}
        onSubscriptionUpdated={onUpdated}
      />
    );

    expect(screen.getByText('Your subscription has ended.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Resubscribe/i }));
    expect(onPlans).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /View Receipts/i }));
    expect(onInvoices).toHaveBeenCalled();
  });

  it('SubscriptionInvoicesTab submits refund request within 14 days and RefundRequestsPanel approves with provider reference', async () => {
    mockGetTenantRefundRequests.mockResolvedValue({ success: true, data: [] });
    mockRequestPlatformRefund.mockResolvedValueOnce({
      success: true,
      message: 'Refund request submitted.',
      data: { uuid: 'ref-req-1', status: 'pending' },
    });

    const recentPaidAt = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    render(
      <SubscriptionInvoicesTab
        payments={[
          {
            id: 501,
            uuid: 'pay-uuid-501',
            tenant_subscription_id: 301,
            provider_account_id: 1,
            merchant_reference: 'CB-SUB-REFUND-501',
            expected_amount: '390.00',
            expected_currency: 'USD',
            paid_amount: '390.00',
            paid_currency: 'USD',
            status: 'paid',
            paid_at: recentPaidAt,
          },
        ]}
        activeOrgName="Sok Enterprise"
        onRefresh={vi.fn()}
      />
    );

    const requestBtn = await screen.findByRole('button', { name: /Request Refund/i });
    fireEvent.click(requestBtn);
    expect(screen.getByText('Request a Refund')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Submit Refund Request/i }));

    await waitFor(() => {
      expect(mockRequestPlatformRefund).toHaveBeenCalledWith('pay-uuid-501', {
        refund_type: 'full',
        requested_amount: undefined,
        reason: 'accidental_purchase',
        details: undefined,
      });
    });

    // Super Admin Refund Approval Queue
    mockGetSuperAdminRefundRequests.mockResolvedValue({
      success: true,
      data: [
        {
          id: 1,
          uuid: 'ref-req-1',
          tenant_id: 14,
          tenant_name: 'Sok Enterprise',
          tenant_subscription_id: 301,
          subscription_payment_id: 501,
          merchant_reference: 'CB-SUB-REFUND-501',
          payment_paid_amount: '390.00',
          plan_name: 'Business Family',
          refund_type: 'full',
          requested_amount: '390.00',
          currency: 'USD',
          reason: 'accidental_purchase',
          status: 'pending',
        },
      ],
    });
    mockReviewSuperAdminRefundRequest.mockResolvedValueOnce({
      success: true,
      message: 'Refund approved and recorded.',
      data: { uuid: 'ref-req-1', status: 'approved' },
    });

    render(<RefundRequestsPanel />);

    const approveBtn = await screen.findByRole('button', { name: /^Approve$/i });
    fireEvent.click(approveBtn);

    fireEvent.change(screen.getByPlaceholderText('e.g. BAKONG-TXN-12345'), {
      target: { value: 'BAKONG-TXN-999' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Approval/i }));

    await waitFor(() => {
      expect(mockReviewSuperAdminRefundRequest).toHaveBeenCalledWith('ref-req-1', {
        approve: true,
        approved_amount: 390,
        provider_reference: 'BAKONG-TXN-999',
        admin_notes: undefined,
        revoke_access: true,
      });
    });
  });
});
