import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SuperAdminAuditLogsView } from '@/components/security/audit-logs/SuperAdminAuditLogsView';

const mockGetAuditLogsApi = vi.fn();
const mockToast = {
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
};

vi.mock('@/lib/api', () => ({
  getAuditLogsApi: (...args: unknown[]) => mockGetAuditLogsApi(...args),
}));

vi.mock('@/components/common', () => ({
  useToast: () => mockToast,
  useTranslation: () => ({
    translateText: (text: string) => text,
  }),
}));

vi.mock('@/components/ui/Portal', () => ({
  Portal: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('SuperAdminAuditLogsView UI & CSV Export', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads catalog operations audit logs and exports CSV with entity & payload details', async () => {
    mockGetAuditLogsApi.mockResolvedValue({
      status: 'success',
      data: [
        {
          id: 'ops-1',
          user_id: 29,
          user_name: 'CodeBridges',
          action: 'catalog.product_template.created',
          module: 'catalog',
          ip_address: '192.168.65.1',
          created_at: '2027-01-02 10:55:00',
          payload: {
            auditable_type: 'ProductTemplate',
            auditable_id: '361',
            old_values: null,
            new_values: {
              name: 'jh,vhk',
              module: 'catalog',
              source: 'operations-service',
              item_type: 'product',
              tenant_id: null,
              user_name: 'CodeBridges',
            },
            source: 'operations-service',
          },
        },
      ],
    });

    let capturedCsv = '';
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;

    URL.createObjectURL = vi.fn((blob: Blob) => {
      blob.text().then((txt) => {
        capturedCsv = txt;
      });
      return 'blob:mock-csv';
    });
    URL.revokeObjectURL = vi.fn();

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    try {
      render(<SuperAdminAuditLogsView />);

      await waitFor(() => {
        expect(screen.getByText('catalog.product_template.created')).toBeTruthy();
      });

      // Switch to Catalog tab
      fireEvent.click(screen.getByRole('button', { name: 'catalog' }));
      await waitFor(() => {
        expect(mockGetAuditLogsApi).toHaveBeenCalledWith('catalog');
      });

      // Export CSV
      fireEvent.click(screen.getByRole('button', { name: /Export CSV/i }));

      await waitFor(() => {
        expect(capturedCsv).toContain(
          'Date & Time,User,Module,Action,Item / Record,Before (Old Values),After (New Values),Summary,Service,IP Address,Reference ID'
        );
      });

      expect(capturedCsv).toContain('Catalog Product Template Created');
      expect(capturedCsv).toContain('Product Template #361');
      expect(capturedCsv).toContain('Name: jh,vhk | Item Type: product');
      expect(capturedCsv).toContain('Operations Service');
      expect(capturedCsv).not.toContain('{"');
      expect(mockToast.success).toHaveBeenCalled();
    } finally {
      clickSpy.mockRestore();
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
    }
  });
});
