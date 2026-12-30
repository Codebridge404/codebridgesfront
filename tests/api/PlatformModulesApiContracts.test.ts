import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockApiFetch = vi.fn();

vi.mock('@/lib/api/client', () => ({
  apiFetch: (...args: any[]) => mockApiFetch(...args),
  ensureCsrfCookie: vi.fn().mockResolvedValue(undefined),
  getAuthUser: () => ({ id: 1, role: 'super_admin', tenant_id: 13 }),
  getAuthToken: () => 'in-memory-token',
  setAuthToken: vi.fn(),
  setRefreshToken: vi.fn(),
  setAuthUser: vi.fn(),
  removeAuthToken: vi.fn(),
}));

import {
  runReconciliationApi,
  getReconciliationExceptionsApi,
  resolveReconciliationExceptionApi,
  classifyReconciliationApi,
  generateBakongKhqrApi,
  checkBakongPaymentStatusApi,
  getExpensesApi,
  createExpenseApi,
} from '@/lib/api/payments';
import {
  getPublicMaintenanceStatusApi,
  getSuperAdminMaintenanceApi,
  updateSuperAdminMaintenanceApi,
  forceLogoutAllApi,
  toggleFreezeCheckoutsApi,
  sendEmergencyBroadcastApi,
} from '@/lib/api/maintenance';
import {
  getInfrastructureTelemetryApi,
  getStorageConfigApi,
  testStorageConnectionApi,
} from '@/lib/api/infrastructure';

describe('Platform Modules API Contract Tests (Payments, Reconciliation, Maintenance, Infrastructure)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApiFetch.mockResolvedValue({ success: true, data: {} });
  });

  it('connects Payment Reconciliation and Bakong KHQR endpoints with exact methods and headers', async () => {
    await runReconciliationApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/reconciliation/run', { method: 'POST' });

    await getReconciliationExceptionsApi('pending', 'amount_mismatch');
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/reconciliation/exceptions?status=pending&type=amount_mismatch'
    );

    await classifyReconciliationApi({ settlement_records: [] });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/reconciliation/classify',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ settlement_records: [] }),
      })
    );

    await resolveReconciliationExceptionApi(101, { status: 'resolved', notes: 'Bank fee verified' });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/reconciliation/exceptions/101/resolve',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ status: 'resolved', notes: 'Bank fee verified' }),
      })
    );

    await generateBakongKhqrApi({ amount: 19, currency: 'USD', bill_number: 'INV-1001' });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/payments/khqr/generate',
      expect.objectContaining({ method: 'POST' })
    );

    await checkBakongPaymentStatusApi('pay-uuid-1', { token: 'bakong-secret-token', amount: 19, currency: 'USD' });
    expect(mockApiFetch).toHaveBeenCalledWith(
      expect.stringContaining('/payments/pay-uuid-1/status?'),
      expect.objectContaining({
        headers: { 'X-Bakong-Token': 'bakong-secret-token' },
      })
    );

    await getExpensesApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/expenses');

    await createExpenseApi({
      category: 'Utilities',
      description: 'Electricity bill',
      amount: 120,
      date_paid: '2026-12-30',
    });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/expenses',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('connects Maintenance Mode & Emergency Lockdown endpoints', async () => {
    await getPublicMaintenanceStatusApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/maintenance/status');

    await getSuperAdminMaintenanceApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/super-admin/maintenance');

    await updateSuperAdminMaintenanceApi({
      enabled: true,
      message: 'Scheduled DB maintenance',
      block_mutations: true,
    });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/super-admin/maintenance',
      expect.objectContaining({ method: 'PUT' })
    );

    await forceLogoutAllApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/super-admin/lockdown/force-logout', { method: 'POST' });

    await toggleFreezeCheckoutsApi(true, 'Emergency freeze');
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/super-admin/lockdown/freeze-checkouts',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ freeze: true, message: 'Emergency freeze' }),
      })
    );

    await sendEmergencyBroadcastApi('Maintenance starts in 5 minutes', true);
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/super-admin/lockdown/broadcast',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ message: 'Maintenance starts in 5 minutes', block_mutations: true }),
      })
    );
  });

  it('connects Super Admin Infrastructure & Storage Telemetry endpoints', async () => {
    await getInfrastructureTelemetryApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/super-admin/infrastructure/telemetry');

    await getStorageConfigApi();
    expect(mockApiFetch).toHaveBeenCalledWith('/super-admin/infrastructure/storage');

    await testStorageConnectionApi({ endpoint: 'https://minio.local' });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/super-admin/infrastructure/storage/test',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ endpoint: 'https://minio.local' }),
      })
    );
  });
});
