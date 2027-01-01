import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SuperAdminStoresView } from '@/components/security/stores/SuperAdminStoresView';
import OrganizationStaffPage from '@/app/organization/staff/page';

vi.mock('@/components/ui/SubscriptionHubModal', () => ({
  SubscriptionHubModal: ({ isOpen, initialTab }: any) =>
    isOpen ? <div data-testid="upgrade-modal">Subscription Hub Open (tab: {initialTab})</div> : null,
}));

vi.mock('@/components/common', () => ({
  useTranslation: () => ({ translateText: (text: string) => text }),
  useConfirm: () => ({ confirm: vi.fn().mockResolvedValue(true) }),
  useToast: () => ({ success: vi.fn(), error: vi.fn() }),
}));

vi.mock('@/components/ui/Portal', () => ({
  Portal: ({ children }: any) => <>{children}</>,
}));

vi.mock('@/components/security/stores/StoreModal', () => ({
  StoreModal: () => null,
}));

vi.mock('@/components/security/stores/StoreCardGrid', () => ({
  StoreCardGrid: ({ stores }: any) => <div data-testid="store-grid">Stores: {stores.length}</div>,
}));

vi.mock('@/components/security/users', () => ({
  UserFormModal: () => null,
  PermissionsMatrixModal: () => null,
}));

vi.mock('@/components/launchpad/staff/WorkspaceStaffDirectory', () => ({
  WorkspaceStaffDirectory: ({ staff }: any) => <div data-testid="staff-list">Staff: {staff.length}</div>,
}));

vi.mock('@/components/launchpad/staff/WorkspaceStaffInviteSearch', () => ({
  WorkspaceStaffInviteSearch: () => null,
}));

vi.mock('@/components/launchpad/staff/WorkspaceStaffCreateForm', () => ({
  WorkspaceStaffCreateForm: () => null,
  AVAILABLE_ROLES: [],
}));

vi.mock('@/components/organization/staff/PendingInvitationsCard', () => ({
  PendingInvitationsCard: () => null,
}));

vi.mock('@/components/organization/suite/OrgStaffTransferPanel', () => ({
  OrgStaffTransferPanel: () => null,
}));

const mockGetOutlets = vi.fn();
const mockGetUsers = vi.fn();
const mockGetRoles = vi.fn();
const mockGetBilling = vi.fn();

vi.mock('@/lib/api', () => ({
  getOutletsApi: (...args: any[]) => mockGetOutlets(...args),
  createOutletApi: vi.fn(),
  updateOutletApi: vi.fn(),
  deleteOutletApi: vi.fn(),
  getUsersApi: (...args: any[]) => mockGetUsers(...args),
  updateUserApi: vi.fn(),
  deleteUserApi: vi.fn(),
  getRolePermissionsApi: vi.fn(),
  getRolesApi: (...args: any[]) => mockGetRoles(...args),
  getAuthUser: () => ({ id: 1, name: 'Sok', role: 'organization', tenant_id: 14 }),
  getPlatformBillingSubscriptionApi: (...args: any[]) => mockGetBilling(...args),
}));

describe('Outlets & Staff Directory Subscription Quota Limits', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetOutlets.mockResolvedValue({
      data: [{ id: 1, name: 'Sok Main', code: 'MAIN', is_active: true, registers_count: 0 }],
    });
    mockGetRoles.mockResolvedValue({ data: [] });
  });

  it('SuperAdminStoresView shows 1 / 1 Stores, 0 / 1 Registers, disables Create New Store, and shows Upgrade banner at limit', async () => {
    mockGetBilling.mockResolvedValue({
      success: true,
      data: {
        usage: {
          outlets_used: 1,
          max_outlets: 1,
          staff_used: 1,
          max_staff: 2,
          max_registers: 1,
          enabled_modules_count: 0,
        },
      },
    });

    render(<SuperAdminStoresView />);

    expect(await screen.findByText('1 / 1')).toBeInTheDocument();
    expect(screen.getByText('0 / 1')).toBeInTheDocument();
    expect(screen.getByText(/Store Outlet Quota Reached/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Store Limit Reached/i })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /Upgrade Plan/i }));
    expect(screen.getByTestId('upgrade-modal')).toHaveTextContent('tab: plans');
  });

  it('OrganizationStaffPage shows 1 / 2 Users when under limit and locks Add Staff Member at 2 / 2', async () => {
    mockGetUsers.mockResolvedValue({
      data: [{ id: 1, name: 'Sok Owner', role: 'organization', is_active: true }],
    });
    mockGetBilling.mockResolvedValueOnce({
      success: true,
      data: {
        usage: {
          outlets_used: 1,
          max_outlets: 1,
          staff_used: 1,
          max_staff: 2,
          max_registers: 1,
          enabled_modules_count: 0,
        },
      },
    });

    const { unmount } = render(<OrganizationStaffPage />);
    expect(await screen.findByText('1 / 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Add Staff Member/i })).toBeEnabled();
    unmount();

    // Now simulate 2 / 2 seats reached
    mockGetUsers.mockResolvedValue({
      data: [
        { id: 1, name: 'Sok Owner', role: 'organization', is_active: true },
        { id: 2, name: 'Cashier 1', role: 'cashier', is_active: true },
      ],
    });
    mockGetBilling.mockResolvedValueOnce({
      success: true,
      data: {
        usage: {
          outlets_used: 1,
          max_outlets: 1,
          staff_used: 2,
          max_staff: 2,
          max_registers: 1,
          enabled_modules_count: 0,
        },
      },
    });

    render(<OrganizationStaffPage />);
    expect(await screen.findByText('2 / 2')).toBeInTheDocument();
    expect(screen.getByText(/Staff Seat Limit Reached/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Seat Limit Reached/i })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /Upgrade Plan/i }));
    expect(screen.getByTestId('upgrade-modal')).toHaveTextContent('tab: plans');
  });
});
