import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import RenewSubscriptionPage from '@/app/organization/billing/renew/page';
import { SubscriptionHubModal } from '@/components/ui/SubscriptionHubModal';
import { setAuthUser } from '@/lib/api/client';
import { baseUrl, mockGateway } from '../api/http';

vi.mock('@/components/common', () => ({
  useTranslation: () => ({ translateText: (text: string) => text }),
  useToast: () => ({ success: vi.fn() }),
}));
vi.mock('@/components/common/LanguageContext', () => ({
  useTranslation: () => ({ translateText: (text: string) => text }),
}));

const user = { role: 'organization', tenant_id: 13, tenant_name: 'Cafe' };
const plan = {
  id: 10, plan_type: 'module', name: 'POS Management', module_keys: ['pos-management'],
  priceMonthly: 5, priceAnnual: 50, currency: 'USD', maxOutlets: 1, maxStaff: 10,
};
const provider = { id: 3, name: 'Test provider', provider: 'bakong_khqr', environment: 'sandbox' };
const payment = { merchant_reference: 'ORDER-12', expected_currency: 'USD', expected_amount: '4.50' };

function setupBilling(providers = [provider]) {
  setAuthUser(user);
  const requests = mockGateway();
  const data: Record<string, unknown> = {
    '/tenants/subscription-plans?plan_type=family': [],
    '/tenants/subscription-plans?plan_type=module': [plan],
    '/billing/subscription': {
      subscription: null, subscriptions: [], payments: [], billing_events: [],
      module_access: [{ module_id: 'pos-management', name: 'POS Management', unlocked: false }],
    },
    '/billing/payments': [],
    '/billing/providers': providers,
  };
  requests.mockImplementation(async (url) => {
    if (!String(url).startsWith(baseUrl + '/')) throw new Error('Unexpected API base URL');
    const path = String(url).slice(baseUrl.length);
    if (path === '/billing/checkout') {
      return Response.json({ success: true, data: { tenant_subscription_id: 12, payment } }, { status: 201 });
    }
    if (!(path in data)) throw new Error('Unexpected request: ' + path);
    // Return fresh objects on each refresh, just like the real JSON API.
    return Response.json({ success: true, data: data[path] });
  });
  return requests;
}

async function openModuleCheckout() {
  render(<SubscriptionHubModal isOpen user={user} initialModuleId="pos-management" onClose={vi.fn()} />);
  return screen.findByRole('button', { name: 'Proceed to Payment' });
}

describe('Renewal page and real subscription modal', () => {
  it('does not claim everything is unlocked when billing is unavailable', async () => {
    mockGateway().mockResolvedValueOnce(Response.json({ message: 'Unavailable' }, { status: 503 }));
    render(<RenewSubscriptionPage />);
    await waitFor(() => expect(screen.queryByText(/Checking live subscription/)).not.toBeInTheDocument());
    expect(screen.queryByText(/All platform modules are currently unlocked/)).not.toBeInTheDocument();
  });

  it('opens the matching individual plan when Pay Again is clicked for locked POS', async () => {
    const requests = setupBilling();
    render(<RenewSubscriptionPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Pay Again' }));
    await waitFor(() => expect(screen.getByTitle('Refresh billing status')).toBeEnabled());
    expect(requests.mock.calls.map(([url]) => url)).toContain(baseUrl + '/tenants/subscription-plans?plan_type=module');
    expect(screen.queryByRole('button', { name: 'Proceed to Payment' })).toBeInTheDocument();
  });

  it('blocks payment when no provider is available', async () => {
    const requests = setupBilling([]);
    const submit = await openModuleCheckout();
    expect(screen.getByText(/No active platform payment providers/)).toBeInTheDocument();
    expect(submit).toBeDisabled();
    fireEvent.click(submit);
    expect(requests.mock.calls.map(([url]) => url)).not.toContain(baseUrl + '/billing/checkout');
  });

  it('keeps the form available after a rejected promo code', async () => {
    const requests = setupBilling();
    const submit = await openModuleCheckout();
    requests.mockResolvedValueOnce(Response.json({ success: false, message: 'Promo expired' }, { status: 422 }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: ' expired ' } });
    fireEvent.click(submit);
    expect(await screen.findByText('Promo expired')).toBeInTheDocument();
    expect(submit).toBeEnabled();
    expect(screen.queryByText('Checkout Order Created')).not.toBeInTheDocument();
    const checkout = requests.mock.calls.find(([url]) => url === baseUrl + '/billing/checkout');
    expect(JSON.parse(String(checkout?.[1]?.body))).toEqual({
      plan_id: 10, provider_account_id: 3, billing_cycle: 'monthly', module_id: 'pos-management', promo_code: 'EXPIRED',
    });
  });

  it('keeps the server payment reference visible after refreshing checkout data', async () => {
    const requests = setupBilling();
    fireEvent.click(await openModuleCheckout());
    await waitFor(() => {
      expect(requests.mock.calls.filter(([url]) => url === baseUrl + '/billing/checkout')).toHaveLength(1);
      const loads = requests.mock.calls.filter(([url]) => url === baseUrl + '/billing/subscription');
      expect(loads).toHaveLength(2);
      expect(screen.getByTitle('Refresh billing status')).toBeEnabled();
    });
    expect(screen.queryByText(payment.merchant_reference)).toBeInTheDocument();
    expect(screen.getByText('USD 4.50')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Proceed to Payment' })).not.toBeInTheDocument();
  });
});
