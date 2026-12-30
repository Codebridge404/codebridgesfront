import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';

const mockGetPublicStatusApi = vi.fn();
const mockGetAuthUser = vi.fn();
const mockFetchAndSyncModulesForOrg = vi.fn();
const mockGetEnabledModulesForOrg = vi.fn();
const mockGetReconciliationExceptionsApi = vi.fn();
const mockRunReconciliationApi = vi.fn();
const mockClassifyReconciliationApi = vi.fn();
const mockResolveReconciliationExceptionApi = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('framer-motion', () => ({
  motion: new Proxy(
    {},
    {
      get: (_target, prop: string) => {
        return ({ children, initial, animate, exit, transition, whileHover, whileTap, layoutId, ...props }: any) =>
          React.createElement(prop, props, children);
      },
    }
  ),
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

const stableTranslateText = (text: string) => text;

vi.mock('@/components/common', () => ({
  useTranslation: () => ({ translateText: stableTranslateText }),
  useToast: () => ({
    success: (...args: any[]) => mockToastSuccess(...args),
    error: (...args: any[]) => mockToastError(...args),
  }),
}));

vi.mock('@/lib/api', () => ({
  getPublicStatusApi: (...args: any[]) => mockGetPublicStatusApi(...args),
  getAuthUser: (...args: any[]) => mockGetAuthUser(...args),
  getReconciliationExceptionsApi: (...args: any[]) => mockGetReconciliationExceptionsApi(...args),
  runReconciliationApi: (...args: any[]) => mockRunReconciliationApi(...args),
  classifyReconciliationApi: (...args: any[]) => mockClassifyReconciliationApi(...args),
  resolveReconciliationExceptionApi: (...args: any[]) => mockResolveReconciliationExceptionApi(...args),
}));

vi.mock('@/lib/modules', () => ({
  getEnabledModulesForOrg: (...args: any[]) => mockGetEnabledModulesForOrg(...args),
  fetchAndSyncModulesForOrg: (...args: any[]) => mockFetchAndSyncModulesForOrg(...args),
}));

vi.mock('@/components/organization/dashboard/OrgModuleFleetCard', () => ({
  OrgModuleFleetCard: ({ orgName, enabledModules }: { orgName: string; enabledModules: string[] }) => (
    <div data-testid="org-module-fleet-card">
      <span>Fleet Org: {orgName}</span>
      <span>Fleet Count: {enabledModules.length}</span>
    </div>
  ),
}));

import AccessBlockedPage from '@/app/access-blocked/page';
import PublicStatusPage from '@/app/status/page';
import OrganizationModulesPage from '@/app/organization/modules/page';
import AdminReconciliationPage from '@/app/super-admin/finance/reconciliation/page';

describe('Core Pages UI Tests (Access Blocked, Status, Organization Modules, Reconciliation)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  describe('AccessBlockedPage (/access-blocked)', () => {
    it('renders default IP access rule block details and login link', () => {
      render(<AccessBlockedPage />);

      expect(screen.getByText('Access Blocked')).toBeInTheDocument();
      expect(screen.getByText('IP Access Rule')).toBeInTheDocument();
      expect(screen.getByText(/Code: IP_RULE_BLOCKED/i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Return to Login/i })).toHaveAttribute('href', '/login');
    });

    it('renders WAF auto-ban details and expiration when stored in sessionStorage', async () => {
      sessionStorage.setItem(
        'cb_access_blocked_info',
        JSON.stringify({
          code: 'IP_AUTO_BANNED',
          message: 'Too many failed authentication attempts from this IP.',
          expires_at: '2027-01-15T10:30:00Z',
        })
      );

      render(<AccessBlockedPage />);

      await waitFor(() => {
        expect(screen.getByText('WAF Auto-Ban')).toBeInTheDocument();
      });
      expect(screen.getByText('Too many failed authentication attempts from this IP.')).toBeInTheDocument();
      expect(screen.getByText(/Restriction expires at:/i)).toBeInTheDocument();
      expect(screen.getByText(/Code: IP_AUTO_BANNED/i)).toBeInTheDocument();
    });
  });

  describe('PublicStatusPage (/status)', () => {
    it('loads and displays operational status and service telemetry', async () => {
      mockGetPublicStatusApi.mockResolvedValue({
        data: {
          overall_status: 'operational',
          updated_at: '2026-12-30T09:00:00Z',
          services: [
            { id: 'auth', name: 'Auth Service', status: 'operational', latency_ms: 18, uptime_pct: 99.98 },
            { id: 'ops', name: 'Operations Service', status: 'operational', latency_ms: 24, uptime_pct: 99.95 },
          ],
          incidents: [],
        },
      });

      render(<PublicStatusPage />);

      await waitFor(() => {
        expect(screen.getByText('All Systems Operational')).toBeInTheDocument();
      });
      expect(screen.getByText('Auth Service')).toBeInTheDocument();
      expect(screen.getByText('Operations Service')).toBeInTheDocument();
      expect(mockGetPublicStatusApi).toHaveBeenCalledTimes(1);
    });

    it('displays error message when status endpoint fails', async () => {
      mockGetPublicStatusApi.mockRejectedValue(new Error('Status gateway timeout'));

      render(<PublicStatusPage />);

      await waitFor(() => {
        expect(screen.getByText('Status gateway timeout')).toBeInTheDocument();
      });
    });
  });

  describe('OrganizationModulesPage (/organization/modules)', () => {
    it('renders Subscribed Modules Hub and syncs live enabled modules for the active workspace', async () => {
      mockGetAuthUser.mockReturnValue({
        id: 10,
        role: 'organization',
        tenant_id: 13,
        tenant_name: 'Sunny Cafe',
      });
      mockGetEnabledModulesForOrg.mockReturnValue(['pos-management']);
      mockFetchAndSyncModulesForOrg.mockResolvedValue(['pos-management', 'inventory-suite', 'bill-subscription']);

      render(<OrganizationModulesPage />);

      expect(screen.getByText('Subscribed Modules Hub')).toBeInTheDocument();
      expect(screen.getByText('Sunny Cafe')).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByText(/3 Active Cloud Services/i)).toBeInTheDocument();
      });
      expect(mockFetchAndSyncModulesForOrg).toHaveBeenCalledWith('Sunny Cafe');
      expect(screen.getByTestId('org-module-fleet-card')).toHaveTextContent('Fleet Count: 3');
    });
  });

  describe('AdminReconciliationPage (/super-admin/finance/reconciliation)', () => {
    it('loads reconciliation exceptions and triggers auto-classify and batch audit actions', async () => {
      mockGetReconciliationExceptionsApi.mockResolvedValue({
        data: {
          exceptions: [
            {
              id: 101,
              batch_code: 'BATCH-2026-12',
              merchant_reference: 'KHQR-998877',
              exception_type: 'amount_mismatch',
              expected_amount: 45.0,
              actual_amount: 42.5,
              discrepancy_amount: 2.5,
              status: 'pending',
              created_at: '2026-12-30T08:00:00Z',
            },
          ],
          summary: {
            pending_count: 1,
            resolved_count: 4,
            total_pending_discrepancy: 2.5,
          },
        },
      });
      mockClassifyReconciliationApi.mockResolvedValue({ message: 'Classified 1 exception.' });
      mockRunReconciliationApi.mockResolvedValue({ success: true });

      render(<AdminReconciliationPage />);

      await waitFor(() => {
        expect(screen.getByText('KHQR-998877')).toBeInTheDocument();
      });
      expect(screen.getByText('BATCH-2026-12')).toBeInTheDocument();

      const classifyBtn = screen.getByRole('button', { name: /Auto-Classify Exceptions/i });
      fireEvent.click(classifyBtn);
      await waitFor(() => {
        expect(mockClassifyReconciliationApi).toHaveBeenCalledTimes(1);
        expect(mockToastSuccess).toHaveBeenCalledWith('Classified 1 exception.');
      });

      const batchBtn = screen.getByRole('button', { name: /Run Batch Reconciliation Audit/i });
      fireEvent.click(batchBtn);
      await waitFor(() => {
        expect(mockRunReconciliationApi).toHaveBeenCalledTimes(1);
        expect(mockToastSuccess).toHaveBeenCalledWith('Batch reconciliation audit completed.');
      });
    });
  });
});
