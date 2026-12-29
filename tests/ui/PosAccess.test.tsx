import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import CashierLayout from '@/app/(modules)/cashier/layout';
import PosLayout from '@/app/(modules)/pos/layout';
import { setAuthToken, setAuthUser } from '@/lib/api/client';
import { baseUrl, mockGateway } from '../api/http';
import { router } from '../setup';

vi.mock('@/components/module-shell', () => ({ UniversalModuleLayout: () => null }));
vi.mock('@/components/sidebars/POSSidebar', () => ({ POSSidebar: () => null }));

function openTerminal(path: string, role?: string) {
  window.history.replaceState(null, '', path);
  if (role) {
    setAuthToken('test-session');
    setAuthUser({ role, tenant_name: 'Cafe', assigned_modules: ['pos'] });
    localStorage.setItem('cb_enabled_modules_Cafe', JSON.stringify(['pos-management']));
  }
  const Layout = path.startsWith('/cashier/') ? CashierLayout : PosLayout;
  render(<Layout>Terminal content</Layout>);
}

function billingResponse(unlocked: boolean) {
  return Response.json({
    success: true,
    data: { module_access: [{ module_id: 'pos-management', unlocked, status: unlocked ? 'active' : 'locked' }] },
  });
}

describe('Standalone POS access', () => {
  it.each(['/cashier/pos-terminal', '/pos/pos-terminal'])('sends guests back to %s after login', (path) => {
    const requests = mockGateway();
    openTerminal(path);
    expect(router.replace).toHaveBeenCalledWith('/login?redirect=' + encodeURIComponent(path));
    expect(screen.queryByText('Terminal content')).not.toBeInTheDocument();
    expect(requests).not.toHaveBeenCalled();
  });

  it.each(['/cashier/pos-terminal', '/pos/pos-terminal'])('admits a paid organization at %s', async (path) => {
    const requests = mockGateway();
    const pending = Promise.withResolvers<Response>();
    requests.mockReturnValueOnce(pending.promise);
    openTerminal(path, 'organization');
    expect(requests.mock.calls[0][0]).toBe(baseUrl + '/billing/subscription');
    expect(screen.queryByText('Terminal content')).not.toBeInTheDocument();
    await act(async () => pending.resolve(billingResponse(true)));
    expect(router.replace).not.toHaveBeenCalled();
    expect(screen.getByText('Terminal content')).toBeInTheDocument();
  });

  it('routes a locked organization to POS renewal without rendering the register', async () => {
    mockGateway().mockResolvedValueOnce(billingResponse(false));
    openTerminal('/pos/pos-terminal', 'organization');
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/organization/billing/renew?module=pos-management'));
    expect(screen.queryByText('Terminal content')).not.toBeInTheDocument();
  });

  it('keeps a locked cashier out and offers the launchpad', async () => {
    mockGateway().mockResolvedValueOnce(billingResponse(false));
    openTerminal('/cashier/pos-terminal', 'cashier');
    expect(await screen.findByRole('link', { name: 'Return to Launchpad' })).toHaveAttribute('href', '/launchpad');
    expect(screen.queryByText('Terminal content')).not.toBeInTheDocument();
  });

  it('does not diagnose an expired subscription from a cashier permission denial', async () => {
    mockGateway().mockResolvedValueOnce(Response.json({ message: 'Forbidden' }, { status: 403 }));
    openTerminal('/cashier/pos-terminal', 'cashier');
    await waitFor(() => expect(screen.queryByText(/Verifying POS/)).not.toBeInTheDocument());
    expect(screen.queryByText('Terminal content')).not.toBeInTheDocument();
    expect(screen.queryByText('POS Subscription Expired')).not.toBeInTheDocument();
  });

  it('does not call tenant billing for a super admin', () => {
    const requests = mockGateway();
    openTerminal('/cashier/pos-terminal', 'super_admin');
    expect(screen.getByText('Terminal content')).toBeInTheDocument();
    expect(requests).not.toHaveBeenCalled();
  });
});
