import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { Store } from 'lucide-react';

const mockReplace = vi.fn();
const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => '/organization/dashboard',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/components/common', () => ({
  useTranslation: () => ({ translateText: (text: string) => text }),
  useConfirm: () => ({ moduleToggle: vi.fn().mockResolvedValue(true) }),
  useToast: () => ({ success: vi.fn(), error: vi.fn() }),
  ConfirmDialog: () => null,
  SidebarResizeHandle: () => null,
  useResizableSidebar: () => ({
    isDragging: false,
    sidebarStyle: {},
    handleMouseDown: vi.fn(),
    resetWidth: vi.fn(),
  }),
}));

vi.mock('@/components/common/LanguageContext', () => ({
  useTranslation: () => ({ translateText: (text: string) => text }),
}));

vi.mock('framer-motion', () => ({
  motion: new Proxy(
    {},
    {
      get: (_target, prop: string) => {
        return ({ children, ...props }: any) => React.createElement(prop, props, children);
      },
    }
  ),
  AnimatePresence: ({ children }: any) => <>{children}</>,
  useReducedMotion: () => true,
}));

const mockGetAuthUser = vi.fn();
const mockGetAuthToken = vi.fn();
const mockGetPlatformBillingSubscription = vi.fn();
const mockGetSubscriptionPlans = vi.fn();
const mockGetSuperAdminTenants = vi.fn();
const mockGetClientTiers = vi.fn();
const mockFetchAndSyncModules = vi.fn();

vi.mock('@/lib/api', () => ({
  getAuthUser: (...args: any[]) => mockGetAuthUser(...args),
  getAuthToken: (...args: any[]) => mockGetAuthToken(...args),
  isModuleEnabledForOrg: () => true,
  enableModuleForOrg: vi.fn(),
  getModuleDefaultLogo: () => '/module/Workspace.svg',
  getPlatformBillingSubscriptionApi: (...args: any[]) => mockGetPlatformBillingSubscription(...args),
  getTenantModuleEntitlementsApi: (...args: any[]) => mockGetPlatformBillingSubscription(...args),
  getSubscriptionPlansApi: (...args: any[]) => mockGetSubscriptionPlans(...args),
  getSuperAdminTenantsApi: (...args: any[]) => mockGetSuperAdminTenants(...args),
  getClientTiersApi: (...args: any[]) => mockGetClientTiers(...args),
  createSubscriptionPlanApi: vi.fn(),
  updateSubscriptionPlanApi: vi.fn(),
  deleteSubscriptionPlanApi: vi.fn(),
  createClientTierApi: vi.fn(),
  updateClientTierApi: vi.fn(),
  deleteClientTierApi: vi.fn(),
  assignTenantSubscriptionApi: vi.fn(),
}));

vi.mock('@/lib/modules', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/modules')>();
  return {
    ...actual,
    getEnabledModulesForOrg: () => ['pos-management', 'inventory-suite'],
    fetchAndSyncModulesForOrg: (...args: any[]) => mockFetchAndSyncModules(...args),
  };
});

vi.mock('@/components/module-shell/ModuleSuiteHeader', () => ({
  ModuleSuiteHeader: () => <div data-testid="module-header" />,
}));
vi.mock('@/components/module-shell/UniversalModuleSidebar', () => ({
  UniversalModuleSidebar: () => <div data-testid="module-sidebar" />,
}));
vi.mock('@/components/ui', () => ({
  ImpersonationBanner: () => null,
  PlatformAnnouncementBanner: () => null,
  CreateOrgCalloutBanner: () => null,
}));
vi.mock('@/components/ui/SubscriptionHubModal', () => ({
  SubscriptionHubModal: () => null,
}));
vi.mock('@/components/pos/onboarding/PosBusinessProfileModal', () => ({
  PosBusinessProfileModal: () => null,
}));

import { UniversalModuleLayout } from '@/components/module-shell/UniversalModuleLayout';
import CashierLayout from '@/app/(modules)/cashier/layout';
import { OrganizationSidebar } from '@/components/sidebars/OrganizationSidebar';
import { SuperAdminBillingView } from '@/components/finance/billing/SuperAdminBillingView';

describe('All Pages & Route Guard UI Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetAuthToken.mockReturnValue('valid-jwt');
    mockFetchAndSyncModules.mockResolvedValue(['pos-management', 'inventory-suite']);
    mockGetAuthUser.mockReturnValue({
      id: 31,
      role: 'organization',
      tenant_id: 13,
      tenant_name: 'sdq',
    });
  });

  it('UniversalModuleLayout blocks expired module content and redirects Org Admin to /organization/billing/renew', async () => {
    mockGetPlatformBillingSubscription.mockResolvedValue({
      success: true,
      data: {
        subscription: { id: 25, status: 'suspended' },
        subscriptions: [{ id: 25, status: 'suspended' }],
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
      },
    });

    render(
      <UniversalModuleLayout currentModuleId="pos" moduleTitle="POS Management" moduleIcon={Store}>
        <div data-testid="secret-pos-content">POS Dashboard Content</div>
      </UniversalModuleLayout>
    );

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/organization/billing/renew?module=pos');
    });
    expect(screen.queryByTestId('secret-pos-content')).not.toBeInTheDocument();
  });

  it('UniversalModuleLayout shows 14-day grace period warning banner when subscription is past_due', async () => {
    mockGetPlatformBillingSubscription.mockResolvedValue({
      success: true,
      data: {
        subscription: { id: 25, status: 'past_due' },
        subscriptions: [{ id: 25, status: 'past_due' }],
        module_access: [
          {
            module_id: 'pos-management',
            name: 'POS Management',
            category: 'Core Commerce',
            unlocked: true,
            access_source: 'family',
            covered_by_family: true,
            status: 'past_due',
            expires_at: '2026-12-27T00:00:00Z',
            grace_period_ends_at: '2027-01-10T00:00:00Z',
          },
        ],
      },
    });

    render(
      <UniversalModuleLayout currentModuleId="pos" moduleTitle="POS Management" moduleIcon={Store}>
        <div data-testid="pos-content">POS Dashboard Content</div>
      </UniversalModuleLayout>
    );

    await waitFor(() => {
      expect(screen.getByTestId('pos-content')).toBeInTheDocument();
      expect(screen.getByText(/14-day grace period/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Pay Again \/ Renew Now/i })).toBeInTheDocument();
    });
  });

  it('CashierLayout blocks expired POS terminal for cashiers with lock screen', async () => {
    mockGetAuthUser.mockReturnValue({
      id: 40,
      role: 'cashier',
      tenant_id: 13,
      tenant_name: 'sdq',
    });

    mockGetPlatformBillingSubscription.mockResolvedValue({
      success: true,
      data: {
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
      },
    });

    render(
      <CashierLayout>
        <div data-testid="cashier-terminal">POS Terminal</div>
      </CashierLayout>
    );

    await waitFor(() => {
      expect(screen.getByText('POS Subscription Expired')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('cashier-terminal')).not.toBeInTheDocument();
  });

  it('CashierLayout admits a paid cashier via staff-accessible entitlements endpoint', async () => {
    mockGetAuthUser.mockReturnValue({
      id: 40,
      role: 'cashier',
      tenant_id: 13,
      tenant_name: 'sdq',
    });

    mockGetPlatformBillingSubscription.mockResolvedValue({
      success: true,
      data: {
        module_access: [
          {
            module_id: 'pos-management',
            name: 'POS Management',
            category: 'Core Commerce',
            unlocked: true,
            access_source: 'module',
            covered_by_family: true,
            status: 'active',
            expires_at: '2027-12-29T00:00:00Z',
            grace_period_ends_at: '2028-01-12T00:00:00Z',
          },
        ],
      },
    });

    render(
      <CashierLayout>
        <div data-testid="cashier-terminal">POS Terminal</div>
      </CashierLayout>
    );

    await waitFor(() => {
      expect(screen.getByTestId('cashier-terminal')).toBeInTheDocument();
    });
  });

  it('UniversalModuleLayout immediately shows Access Restricted for unassigned staff without endless loading', async () => {
    mockGetAuthUser.mockReturnValue({
      id: 55,
      role: 'employee',
      tenant_id: 13,
      tenant_name: 'sdq',
      assigned_modules: ['inventory'],
    });

    render(
      <UniversalModuleLayout currentModuleId="crm" moduleTitle="Customer CRM" moduleIcon={Store}>
        <div data-testid="crm-content">CRM</div>
      </UniversalModuleLayout>
    );

    await waitFor(() => {
      expect(screen.getByText('Access Restricted')).toBeInTheDocument();
    });
    expect(screen.queryByText(/Verifying workspace permissions/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId('crm-content')).not.toBeInTheDocument();
  });

  it('OrganizationSidebar renders Renew & Billing link and synced Apps & Modules count', async () => {
    render(<OrganizationSidebar sidebarOpen={true} />);

    await waitFor(() => {
      expect(screen.getByText('Renew & Billing')).toBeInTheDocument();
      expect(screen.getByText('Apps & Modules')).toBeInTheDocument();
    });

    const renewLink = screen.getByText('Renew & Billing').closest('a');
    expect(renewLink).toHaveAttribute('href', '/organization/billing/renew');
  });

  it('SuperAdminBillingView renders live Active Plans, Subscribed Organizations, MRR, and ARR from API', async () => {
    mockGetSubscriptionPlans.mockResolvedValue({
      success: true,
      data: [
        {
          id: 19,
          uuid: 'plan-19',
          slug: 'family_business',
          tier_code: 'business',
          plan_type: 'family',
          name: 'Business Family',
          priceMonthly: 39,
          priceAnnual: 390,
          currency: 'USD',
          popular: true,
          is_active: true,
          maxOutlets: 3,
          maxRegisters: 6,
          maxStaff: 20,
          modulesIncluded: ['All Business Modules'],
          module_keys: [],
          activeTenantsCount: 2,
        },
      ],
      summary: {
        total_plans: 12,
        active_plans: 12,
        total_subscribers: 2,
        estimated_mrr: 71.5,
        estimated_arr: 858,
      },
      currencies: ['USD', 'KHR'],
      available_modules: [],
    });
    mockGetSuperAdminTenants.mockResolvedValue({ success: true, data: [] });
    mockGetClientTiers.mockResolvedValue({ success: true, data: [] });

    render(<SuperAdminBillingView />);

    await waitFor(() => {
      expect(screen.getByText('$71.50')).toBeInTheDocument();
      expect(screen.getByText('$858.00')).toBeInTheDocument();
      expect(screen.getByText('Business Family')).toBeInTheDocument();
    });
  });
});
