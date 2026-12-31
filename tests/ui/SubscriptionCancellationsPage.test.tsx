import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import SuperAdminCancellationsPage from '@/app/super-admin/finance/cancellations/page';

vi.mock('@/components/common', () => ({
  useTranslation: () => ({ translateText: (text: string) => text }),
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
  }),
}));

const mockGetCancellations = vi.fn();
const mockCancelSub = vi.fn();
const mockResumeSub = vi.fn();
const mockRestoreDefault = vi.fn();

vi.mock('@/lib/api/billing', () => ({
  getSuperAdminCancellationsApi: (...args: any[]) => mockGetCancellations(...args),
  superAdminCancelSubscriptionApi: (...args: any[]) => mockCancelSub(...args),
  superAdminResumeSubscriptionApi: (...args: any[]) => mockResumeSub(...args),
  superAdminRestoreDefaultPlanApi: (...args: any[]) => mockRestoreDefault(...args),
}));

describe('Super Admin Cancel Subscription Page (/super-admin/finance/cancellations)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders scheduled cancellations, executes Cancel Immediately with confirmation, and supports Undo Cancellation', async () => {
    mockGetCancellations.mockResolvedValue({
      success: true,
      data: [
        {
          id: 40,
          uuid: 'sub-sok-uuid',
          tenant_id: 14,
          tenant_name: 'Sok',
          tenant_code: 'CB-SOK',
          client_tier: 'free_personal',
          workspace_status: 'active',
          plan_id: 5,
          plan_name: 'family_professional',
          plan_type: 'family',
          status: 'active',
          billing_cycle: 'annual',
          agreed_price: '790.00',
          currency: 'USD',
          expires_at: '2030-12-31T09:00:00Z',
          cancel_at_period_end: true,
          cancellation_reason: 'too_expensive',
          outlets_used: 1,
          max_outlets: 10,
          users_used: 1,
          max_users: 50,
          max_registers: 20,
          licensed_modules: ['pos-management', 'inventory-suite'],
          licensed_modules_count: 8,
        },
      ],
    });

    mockCancelSub.mockResolvedValueOnce({
      success: true,
      message: 'Subscription cancelled immediately and default plan quotas restored.',
      data: {
        subscription: { status: 'cancelled' },
        quotas: { max_outlets: 1, max_users: 1, max_registers: 0 },
        enabled_modules: [],
      },
    });

    render(<SuperAdminCancellationsPage />);

    expect(await screen.findByText('Sok')).toBeInTheDocument();
    expect(screen.getByText('family_professional')).toBeInTheDocument();
    expect(screen.getByText('8 Modules')).toBeInTheDocument();

    // Click Cancel Immediately -> opens confirmation modal
    fireEvent.click(screen.getByRole('button', { name: /Cancel Immediately/i }));
    expect(screen.getByText('Cancel Subscription Immediately?')).toBeInTheDocument();

    // Check confirmation checkbox and submit
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Immediate Cancellation/i }));

    await waitFor(() => {
      expect(mockCancelSub).toHaveBeenCalledWith('sub-sok-uuid', {
        mode: 'immediate',
        reason: 'immediate_admin_cancellation',
        feedback: undefined,
        confirm: true,
      });
    });

    // Click Undo Cancellation after reload finishes
    mockResumeSub.mockResolvedValueOnce({ success: true, message: 'Reversed.' });
    fireEvent.click(await screen.findByRole('button', { name: /Undo Cancellation/i }));
    await waitFor(() => {
      expect(mockResumeSub).toHaveBeenCalledWith('sub-sok-uuid');
    });
  });

  it('supports Restore Default Plan on already cancelled subscriptions', async () => {
    mockGetCancellations.mockResolvedValue({
      success: true,
      data: [
        {
          id: 41,
          uuid: 'sub-ended-uuid',
          tenant_id: 14,
          tenant_name: 'Sok',
          tenant_code: 'CB-SOK',
          client_tier: 'free_personal',
          workspace_status: 'active',
          plan_id: 5,
          plan_name: 'family_professional',
          plan_type: 'family',
          status: 'cancelled',
          billing_cycle: 'annual',
          agreed_price: '790.00',
          currency: 'USD',
          cancelled_at: '2026-12-31T10:00:00Z',
          cancel_at_period_end: false,
          outlets_used: 1,
          max_outlets: 1,
          users_used: 1,
          max_users: 1,
          max_registers: 0,
          licensed_modules: [],
          licensed_modules_count: 0,
        },
      ],
    });
    mockRestoreDefault.mockResolvedValueOnce({ success: true, data: {} });

    render(<SuperAdminCancellationsPage />);

    const restoreBtn = await screen.findByRole('button', { name: /Restore Default Plan/i });
    fireEvent.click(restoreBtn);

    await waitFor(() => {
      expect(mockRestoreDefault).toHaveBeenCalledWith(
        14,
        'Super Admin manual default plan restoration'
      );
    });
  });
});
