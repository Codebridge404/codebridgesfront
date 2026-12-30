import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LoginForm } from '@/components/auth/LoginForm';
import { getAuthToken, getAuthUser } from '@/lib/api/client';
import { baseUrl, mockGateway } from '../api/http';
import { router } from '../setup';

const mockGetPasskeyAssertion = vi.fn();
vi.mock('@/lib/webauthn', () => ({
  isWebAuthnSupported: () => true,
  getPasskeyAssertion: (...args: any[]) => mockGetPasskeyAssertion(...args),
}));
vi.mock('@/components/common', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/components/auth/QuickFillSection', () => ({ QuickFillSection: () => null }));
vi.mock('@/lib/sessionLocation', () => ({ syncBrowserSessionLocation: vi.fn() }));

function submitLogin(redirect = '/pos/dashboard') {
  window.history.replaceState(null, '', '/login?redirect=' + encodeURIComponent(redirect));
  render(<LoginForm />);
  fireEvent.change(screen.getByPlaceholderText('name@company.com'), { target: { value: 'user@example.test' } });
  fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'test-input' } });
  fireEvent.click(screen.getByRole('button', { name: 'auth.signIn' }));
}

describe('Sign in through the API client', () => {
  it('waits for the second factor before creating a session and returning to POS', async () => {
    const requests = mockGateway();
    const user = { id: 17, tenant_name: 'Cafe', preferred_language: 'km' };
    requests.mockResolvedValueOnce(Response.json({
      status: 'requires_mfa', code: 'TWO_FACTOR_REQUIRED', challenge_id: 'test-challenge',
    }, { status: 403 })).mockResolvedValueOnce(Response.json({ status: 'success', access_token: 'test-session', user }));

    submitLogin();
    const verify = await screen.findByRole('button', { name: 'auth.verifyAndSignIn' });
    expect(verify).toBeDisabled();
    expect(router.push).not.toHaveBeenCalled();
    expect(getAuthToken()).toBeNull();
    expect(getAuthUser()).toBeNull();

    fireEvent.change(screen.getByPlaceholderText('123456'), { target: { value: ' 654321 ' } });
    fireEvent.click(verify);
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/pos/dashboard'));
    expect(requests.mock.calls.map(([url]) => url)).toEqual([baseUrl + '/auth/login', baseUrl + '/auth/2fa/challenge']);
    expect(JSON.parse(String(requests.mock.calls[1][1]?.body))).toEqual({ challenge_id: 'test-challenge', code: '654321' });
    expect(getAuthUser()).toEqual(user);
    expect(getAuthToken()).toBe('test-session');
    expect(localStorage.getItem('cb_pos_lang')).toBe('km');
  });

  it('shows the server error and allows retry after rejected credentials', async () => {
    mockGateway().mockResolvedValueOnce(Response.json({ message: 'Login rejected' }, { status: 401 }));
    submitLogin();
    expect(await screen.findByText('Login rejected')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'auth.signIn' })).toBeEnabled();
    expect(router.push).not.toHaveBeenCalled();
    expect(getAuthToken()).toBeNull();
  });

  it('uses the launchpad for a redirect outside the application', async () => {
    mockGateway().mockResolvedValueOnce(Response.json({ access_token: 'test-session' }));
    submitLogin('https://elsewhere.test');
    await waitFor(() => expect(router.push).toHaveBeenCalledExactlyOnceWith('/launchpad'));
  });

  it('shows a user-friendly message when the browser passkey prompt is cancelled', async () => {
    mockGateway().mockResolvedValueOnce(
      Response.json({
        data: { challenge_id: 'pk-1', options: { challenge: 'abc' } },
      })
    );
    const webauthnErr = new Error(
      'The operation either timed out or was not allowed. See: https://www.w3.org/TR/webauthn-2/#sctn-privacy-considerations-client.'
    );
    webauthnErr.name = 'NotAllowedError';
    mockGetPasskeyAssertion.mockRejectedValueOnce(webauthnErr);

    render(<LoginForm />);
    fireEvent.click(await screen.findByRole('button', { name: 'auth.passkeyLogin' }));

    expect(await screen.findByText('auth.passkeyCancelled')).toBeInTheDocument();
    expect(screen.queryByText(/w3\.org\/TR\/webauthn/i)).not.toBeInTheDocument();
  });
});
