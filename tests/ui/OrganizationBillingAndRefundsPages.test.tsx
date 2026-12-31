import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import OrganizationBillingPage from '@/app/organization/billing/page';
import OrganizationBillingRefundsPage from '@/app/organization/billing/refunds/page';
import SuperAdminBillingRefundsPage from '@/app/super-admin/billing/refunds/page';

vi.mock('@/components/common', () => ({
  useTranslation: () => ({ translateText: (text: string) => text }),
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
  }),
}));

const mockGetSummary = vi.fn();
const mockGetHistory = vi.fn();
const mockGetTenantRefunds = vi.fn();
const mockGetSub = vi.fn();
const mockWithdraw = vi.fn();
const mockGetSuperAdminRefunds = vi.fn();
const mockReviewRefund = vi.fn();

vi.mock('@/lib/api/billing', () => ({
  getBillingSummaryApi: (...args: any[]) => mockGetSummary(...args),
  getBillingHistoryApi: (...args: any[]) => mockGetHistory(...args),
  getTenantRefundRequestsApi: (...args: any[]) => mockGetTenantRefunds(...args),
  getPlatformBillingSubscriptionApi: (...args: any[]) => mockGetSub(...args),
  withdrawRefundRequestApi: (...args: any[]) => mockWithdraw(...args),
  getSuperAdminRefundRequestsApi: (...args: any[]) => mockGetSuperAdminRefunds(...args),
  reviewSuperAdminRefundRequestApi: (...args: any[]) => mockReviewRefund(...args),
}));

describe('Organization Billing & Refunds Pages + Super Admin Refunds Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetSummary.mockResolvedValue({
      success: true,
      data: {
        currencies: [{ currency: 'USD', total_paid: 1370, total_refunded: 0, refund_pending: 790, net_paid: 1370 }],
        primary: { currency: 'USD', total_paid: 1370, total_refunded: 0, refund_pending: 790, net_paid: 1370 },
      },
    });
    mockGetHistory.mockResolvedValue({
      success: true,
      data: [
        {
          id: 1,
          uuid: 'p-1',
          merchant_reference: 'CB-SUB-001',
          expected_amount: '790.00',
          paid_amount: '790.00',
          expected_currency: 'USD',
          paid_currency: 'USD',
          payment_status: 'paid',
          paid_at: '2026-12-31T09:00:00Z',
          subscription_id: 10,
          plan_name: 'Professional Family',
          refund_status: 'pending',
          refunded_amount: 0,
          remaining_refundable_amount: 790,
        },
      ],
    });
    mockGetTenantRefunds.mockResolvedValue({
      success: true,
      data: [
        {
          id: 1,
          uuid: 'ref-uuid-1',
          refund_reference: 'REF-0001',
          tenant_id: 14,
          tenant_subscription_id: 10,
          subscription_payment_id: 1,
          plan_name: 'Professional Family',
          refund_type: 'prorated',
          original_amount: '790.00',
          requested_amount: '592.50',
          currency: 'USD',
          reason: 'too_expensive',
          status: 'pending',
        },
      ],
    });
    mockGetSub.mockResolvedValue({
      success: true,
      data: {
        subscription: { plan_name: 'Professional Family', status: 'active', cancel_at_period_end: true },
        usage: { outlets_used: 1, max_outlets: 10, staff_used: 1, max_staff: 50, max_registers: 20, enabled_modules_count: 8 },
        billing_events: [],
      },
    });
    mockGetSuperAdminRefunds.mockResolvedValue({ success: true, data: [] });
  });

  it('renders /organization/billing summary totals and Invoices & Receipts history', async () => {
    render(<OrganizationBillingPage />);

    expect(await screen.findByText('Billing History & Payment Receipts')).toBeInTheDocument();
    expect(screen.getAllByText('$1370.00').length).toBeGreaterThanOrEqual(2); // Total Paid & Net Paid
    expect(screen.getByText('$790.00')).toBeInTheDocument(); // Refund Pending

    fireEvent.click(screen.getByRole('button', { name: /Invoices & Receipts/i }));
    expect(await screen.findByText('CB-SUB-001')).toBeInTheDocument();
  });

  it('renders /organization/billing/refunds and allows withdrawing a pending refund request', async () => {
    mockWithdraw.mockResolvedValueOnce({ success: true, message: 'Refund request withdrawn.' });

    render(<OrganizationBillingRefundsPage />);

    expect(await screen.findByText('REF-0001')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Withdraw/i }));

    await waitFor(() => {
      expect(mockWithdraw).toHaveBeenCalledWith('ref-uuid-1');
    });
  });

  it('renders /super-admin/billing/refunds queue', async () => {
    render(<SuperAdminBillingRefundsPage />);
    expect(await screen.findByText('Customer Refund Approval Queue')).toBeInTheDocument();
  });
});
