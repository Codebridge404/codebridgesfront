import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useTenantsManager } from '@/components/tenant/useTenantsManager';

const mockApiFetch = vi.fn();
const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock('@/lib/api', () => ({
  apiFetch: (...args: unknown[]) => mockApiFetch(...args),
  getAuthUser: () => ({ id: 1, role: 'super_admin', email: 'sa@codebridge.test' }),
}));

vi.mock('@/components/tenant/useTenantActions', () => ({
  useTenantActions: () => ({
    handleStartImpersonate: vi.fn(),
    handleOpenEditModal: vi.fn(),
    handleSaveEditTenant: vi.fn(),
    handleSuspendToggle: vi.fn(),
    handleDeleteTenant: vi.fn(),
  }),
}));

function TestHarness() {
  const { tenants, search, setSearch } = useTenantsManager();
  return (
    <div>
      <input
        aria-label="search-orgs"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <ul>
        {tenants.map((t) => (
          <li key={t.id}>{t.company_code} - {t.name}</li>
        ))}
      </ul>
    </div>
  );
}

describe('useTenantsManager fast auto-filter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('instantly filters by company_code (CB-GRYPMK) as user types and auto-syncs with backend', async () => {
    const initialTenants = [
      { id: 1, company_code: 'CB-GRYPMK', name: '+85570890621', slug: '85570890621', status: 'trial', client_tier: 'business_runner' },
      { id: 2, company_code: 'CB-1OK35S', name: 'Sok', slug: 'sok', status: 'active', client_tier: 'free_personal' },
    ];

    mockApiFetch
      .mockResolvedValueOnce({ success: true, data: initialTenants })
      .mockResolvedValueOnce({ success: true, data: [initialTenants[0]] });

    render(<TestHarness />);

    await waitFor(() => {
      expect(screen.getByText('CB-GRYPMK - +85570890621')).toBeTruthy();
      expect(screen.getByText('CB-1OK35S - Sok')).toBeTruthy();
    });

    // Typing CB-GRYPMK filters immediately (0ms client filter) without pressing Enter
    fireEvent.change(screen.getByLabelText('search-orgs'), { target: { value: 'CB-GRYPMK' } });

    expect(screen.getByText('CB-GRYPMK - +85570890621')).toBeTruthy();
    expect(screen.queryByText('CB-1OK35S - Sok')).toBeNull();

    // Debounced backend call automatically runs with q=CB-GRYPMK
    await waitFor(() => {
      expect(mockApiFetch).toHaveBeenCalledWith('/super-admin/tenants?q=CB-GRYPMK');
    });
  });
});
