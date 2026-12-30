import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

const mockReplace = vi.fn();
let mockPathname = '/login';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: mockReplace,
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => mockPathname,
}));

const mockGetAuthToken = vi.fn();
const mockGetAuthUser = vi.fn();

vi.mock('@/lib/api/client', () => ({
  getAuthToken: () => mockGetAuthToken(),
  getAuthUser: () => mockGetAuthUser(),
}));

import AuthGuestLayout from '@/app/(auth)/layout';

describe('AuthGuestLayout (Prevent Logged-In Users Returning to Login/Register)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = '/login';
    window.history.replaceState(null, '', '/login');
  });

  it('redirects already logged-in organization user away from /login to /launchpad', async () => {
    mockGetAuthToken.mockReturnValue('live-in-memory-jwt');
    mockGetAuthUser.mockReturnValue({ id: 10, role: 'organization', email: 'owner@cafe.test' });

    render(
      <AuthGuestLayout>
        <div>Login Form Content</div>
      </AuthGuestLayout>
    );

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/launchpad');
    });
    expect(screen.queryByText('Login Form Content')).not.toBeInTheDocument();
  });

  it('redirects already logged-in super_admin away from /register to /super-admin/dashboard', async () => {
    mockPathname = '/register';
    window.history.replaceState(null, '', '/register');
    mockGetAuthToken.mockReturnValue('live-super-admin-jwt');
    mockGetAuthUser.mockReturnValue({ id: 1, role: 'super_admin', email: 'admin@codebridge.test' });

    render(
      <AuthGuestLayout>
        <div>Register Form Content</div>
      </AuthGuestLayout>
    );

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/super-admin/dashboard');
    });
    expect(screen.queryByText('Register Form Content')).not.toBeInTheDocument();
  });

  it('redirects already logged-in user away from /register-tenant', async () => {
    mockPathname = '/register-tenant';
    window.history.replaceState(null, '', '/register-tenant');
    mockGetAuthToken.mockReturnValue('live-jwt');
    mockGetAuthUser.mockReturnValue({ id: 12, role: 'organization' });

    render(
      <AuthGuestLayout>
        <div>Register Tenant Form</div>
      </AuthGuestLayout>
    );

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/launchpad');
    });
  });

  it('allows logged-in user to access /accept-invite without redirecting', () => {
    mockPathname = '/accept-invite';
    window.history.replaceState(null, '', '/accept-invite');
    mockGetAuthToken.mockReturnValue('live-jwt');
    mockGetAuthUser.mockReturnValue({ id: 12, role: 'organization' });

    render(
      <AuthGuestLayout>
        <div>Accept Invite Page</div>
      </AuthGuestLayout>
    );

    expect(mockReplace).not.toHaveBeenCalled();
    expect(screen.getByText('Accept Invite Page')).toBeInTheDocument();
  });

  it('allows unauthenticated guest to view /login normally', () => {
    mockGetAuthToken.mockReturnValue(null);
    mockGetAuthUser.mockReturnValue(null);

    render(
      <AuthGuestLayout>
        <div>Login Form Content</div>
      </AuthGuestLayout>
    );

    expect(mockReplace).not.toHaveBeenCalled();
    expect(screen.getByText('Login Form Content')).toBeInTheDocument();
  });
});
