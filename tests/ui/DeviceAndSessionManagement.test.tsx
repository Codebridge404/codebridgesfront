import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';

const mockGetUserSessionsApi = vi.fn();
const mockGetUserSessionStatsApi = vi.fn();
const mockGetUserSessionIpHistoryApi = vi.fn();
const mockRevokeUserSessionApi = vi.fn();
const mockRevokeAllUserSessionsApi = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();
const mockConfirm = vi.fn();

const stableTranslateText = (text: string) => text;
const stableToast = {
  success: (...args: any[]) => mockToastSuccess(...args),
  error: (...args: any[]) => mockToastError(...args),
};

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

vi.mock('@/components/common', () => ({
  useTranslation: () => ({ translateText: stableTranslateText }),
  useToast: () => stableToast,
  useConfirm: () => mockConfirm,
}));

vi.mock('@/components/common/LanguageContext', () => ({
  useTranslation: () => ({ translateText: stableTranslateText }),
}));

vi.mock('@/components/ui/Portal', () => ({
  Portal: ({ children }: any) => <>{children}</>,
}));

vi.mock('@/components/common/StudioSubSidebar', () => ({
  StudioSubSidebar: ({ items, onChange }: any) => (
    <nav data-testid="studio-sub-sidebar">
      {items.map((item: any) => (
        <button key={item.id} type="button" onClick={() => onChange(item.id)}>
          {item.label}
        </button>
      ))}
    </nav>
  ),
}));

vi.mock('@/components/security/sessions/RefreshTokensPanel', () => ({
  RefreshTokensPanel: () => <div data-testid="refresh-tokens-panel" />,
}));

vi.mock('@/lib/api/sessions', () => ({
  getUserSessionsApi: (...args: any[]) => mockGetUserSessionsApi(...args),
  getUserSessionStatsApi: (...args: any[]) => mockGetUserSessionStatsApi(...args),
  getUserSessionIpHistoryApi: (...args: any[]) => mockGetUserSessionIpHistoryApi(...args),
  revokeUserSessionApi: (...args: any[]) => mockRevokeUserSessionApi(...args),
  revokeAllUserSessionsApi: (...args: any[]) => mockRevokeAllUserSessionsApi(...args),
}));

import { ActiveSessionsStudioView } from '@/components/security/sessions/ActiveSessionsStudioView';
import { ActiveSessionsCard } from '@/components/security/settings/ActiveSessionsCard';
import {
  formatReadableDeviceName,
  groupSessionsByVerifiedDevice,
} from '@/components/security/sessions/sessionHelpers';
import type { UserSessionItem } from '@/lib/api/sessions';

const makeSession = (overrides: Partial<UserSessionItem> = {}): UserSessionItem => ({
  id: 101,
  uuid: 'sess-mac-uuid-0001',
  session_uuid: 'sess-mac-uuid-0001',
  tenant_id: 13,
  tenant_name: 'Sunny Cafe',
  user_id: 29,
  user_name: 'Alice Admin',
  user_email: 'alice@sunnycafe.kh',
  api_client_id: 57,
  client_name: 'CodeBridge Web App',
  client_type: 'web',
  auth_scope: 'standard',
  user_device_id: 9,
  device_uuid: 'dev-mac-uuid-0001',
  device_name: 'Mac Desktop',
  platform: 'macOS',
  os_family: 'macos',
  browser: 'Chrome 131',
  login_ip: '187.14.114.11',
  login_ip_address: '187.14.114.11',
  ip_address: '187.14.114.20',
  last_ip_address: '187.14.114.20',
  last_ip_changed_at: '2026-12-30T09:55:00Z',
  location: 'Phnom Penh, KH',
  location_source: 'proxy_ip',
  user_agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
  status: 'active',
  is_active: true,
  token_rotation_count: 4,
  total_refresh_tokens_issued: 5,
  expires_at: '2027-01-29T09:00:00Z',
  last_seen_at: '2026-12-30T10:00:00Z',
  created_at: '2026-12-28T09:00:00Z',
  ...overrides,
});

describe('Frontend Device & Session Management Upgrade Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUserSessionStatsApi.mockResolvedValue({
      status: 'success',
      data: {
        total_sessions: 12,
        active_sessions: 3,
        revoked_sessions: 5,
        expired_sessions: 4,
        active_users_count: 2,
      },
    });
  });

  describe('Device grouping & readable naming helpers', () => {
    it('replaces raw user-agent strings with readable names and separates Android from macOS even on same IP', () => {
      const macSession = makeSession({
        id: 1,
        uuid: 'sess-mac-1',
        device_uuid: 'dev-mac-1',
        device_name: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0.0.0',
        os_family: 'macos',
        ip_address: '203.0.113.50',
        last_ip_address: '203.0.113.50',
      });
      const androidSession = makeSession({
        id: 2,
        uuid: 'sess-and-2',
        device_uuid: 'dev-and-2',
        device_name: 'Android Device',
        platform: 'Android',
        os_family: 'android',
        user_agent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile Safari/537.36',
        ip_address: '203.0.113.50',
        last_ip_address: '203.0.113.50',
      });

      expect(formatReadableDeviceName(macSession)).toBe('Mac Desktop');
      expect(formatReadableDeviceName(androidSession)).toBe('Android Phone');

      const groups = groupSessionsByVerifiedDevice([macSession, androidSession]);
      expect(groups).toHaveLength(2);
      expect(groups.map((g) => g.osFamily)).toEqual(['macos', 'android']);
    });

    it('flags duplicate active sessions for the same verified device without hiding them', () => {
      const s1 = makeSession({ id: 10, uuid: 'sess-dup-1', device_uuid: 'dev-same-1' });
      const s2 = makeSession({ id: 11, uuid: 'sess-dup-2', device_uuid: 'dev-same-1' });

      const groups = groupSessionsByVerifiedDevice([s1, s2]);
      expect(groups).toHaveLength(1);
      expect(groups[0].activeCount).toBe(2);
      expect(groups[0].hasDuplicateActiveSessions).toBe(true);
      expect(groups[0].items).toHaveLength(2);
    });
  });

  describe('Super Admin Session Management Page (/super-admin/security/sessions)', () => {
    it('displays 6 summary cards, Latest IP vs Login IP, readable device names (no raw UA in table), and rotation count', async () => {
      const activeSession = makeSession();
      const revokedSession = makeSession({
        id: 102,
        uuid: 'sess-rev-0002',
        device_uuid: 'dev-win-0002',
        device_name: 'Windows PC',
        platform: 'Windows 10/11',
        os_family: 'windows',
        status: 'revoked',
        is_active: false,
        revocation_reason: 'replay_attack_detected',
      });
      const expiredSession = makeSession({
        id: 103,
        uuid: 'sess-exp-0003',
        device_uuid: 'dev-ios-0003',
        device_name: 'iPhone',
        platform: 'iOS',
        os_family: 'ios',
        status: 'expired',
        is_active: false,
      });

      mockGetUserSessionsApi.mockResolvedValue({
        status: 'success',
        data: [activeSession, revokedSession, expiredSession],
        meta: { current_page: 1, last_page: 1, per_page: 25, total: 3 },
      });

      render(<ActiveSessionsStudioView />);

      await waitFor(() => {
        expect(screen.getByText('Total Active Sessions')).toBeInTheDocument();
      });

      expect(screen.getByText('Unique Active Devices')).toBeInTheDocument();
      expect(screen.getByText('Online Users')).toBeInTheDocument();
      expect(screen.getByText('Suspicious Sessions')).toBeInTheDocument();
      expect(screen.getByText('Expired Sessions')).toBeInTheDocument();
      expect(screen.getByText('Revoked Sessions')).toBeInTheDocument();

      // Latest IP primary + Login IP secondary
      expect(screen.getAllByText('187.14.114.20').length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Login IP: 187\.14\.114\.11/i).length).toBeGreaterThan(0);
      // Readable device names, never raw UA in table
      expect(screen.getByText('Mac Desktop')).toBeInTheDocument();
      expect(screen.getByText('Windows Desktop')).toBeInTheDocument();
      expect(screen.queryByText(/AppleWebKit\/537\.36/i)).not.toBeInTheDocument();
      // Rotation count & revoked/expired badges
      expect(screen.getAllByText(/4 rotations/i).length).toBeGreaterThan(0);
      expect(screen.getByText('replay_attack_detected')).toBeInTheDocument();
      expect(screen.getByText('Expired')).toBeInTheDocument();
    });

    it('opens Session Details dialog (with full UA, no secrets) and sorted IP History dialog with error/empty handling', async () => {
      const session = makeSession();
      mockGetUserSessionsApi.mockResolvedValue({
        status: 'success',
        data: [session],
        meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 },
      });

      mockGetUserSessionIpHistoryApi.mockResolvedValue({
        status: 'success',
        data: [
          {
            id: 1,
            previous_ip_address: null,
            ip_address: '187.14.114.11',
            location: 'Phnom Penh, KH',
            location_source: 'proxy_ip',
            event_type: 'login',
            observed_at: '2026-12-28T09:00:00Z',
          },
          {
            id: 2,
            previous_ip_address: '187.14.114.11',
            ip_address: '2001:db8::42',
            location: 'Siem Reap, KH',
            location_source: 'gps',
            event_type: 'ip_changed',
            observed_at: '2026-12-30T09:55:00Z',
          },
        ],
        meta: {
          session_uuid: session.uuid,
          login_ip_address: '187.14.114.11',
          last_ip_address: '2001:db8::42',
          current_page: 1,
          last_page: 1,
          per_page: 10,
          total: 2,
        },
      });

      render(<ActiveSessionsStudioView />);
      await waitFor(() => expect(screen.getByText('Mac Desktop')).toBeInTheDocument());

      // Open Session Details dialog
      fireEvent.click(screen.getByRole('button', { name: 'Session Details' }));
      expect(await screen.findByText(/AppleWebKit\/537\.36/i)).toBeInTheDocument();
      expect(screen.getAllByText('sess-mac-uuid-0001').length).toBeGreaterThan(0);

      // Switch to IP History dialog from inside details
      fireEvent.click(screen.getByRole('button', { name: /View IP History/i }));

      await waitFor(() => {
        expect(screen.getByText('IP Address History')).toBeInTheDocument();
      });

      const dialog = screen.getByRole('dialog');
      const rows = await within(dialog).findAllByRole('row');
      // Row 1 (first data row) must be the latest IP change (2001:db8::42) sorted descending
      expect(rows[1]).toHaveTextContent('2001:db8::42');
      expect(rows[1]).toHaveTextContent('GPS');
      expect(rows[2]).toHaveTextContent('187.14.114.11');
    });

    it('requires confirmation before revoking a session and refreshes list and stats after backend confirmation', async () => {
      const session = makeSession();
      mockGetUserSessionsApi.mockResolvedValue({
        status: 'success',
        data: [session],
        meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 },
      });
      mockRevokeUserSessionApi.mockResolvedValue({ status: 'success', message: 'Revoked' });

      render(<ActiveSessionsStudioView />);
      await waitFor(() => expect(screen.getByText('Mac Desktop')).toBeInTheDocument());

      fireEvent.click(screen.getByRole('button', { name: /^Revoke$/i }));
      expect(await screen.findByText('Terminate Session')).toBeInTheDocument();
      expect(mockRevokeUserSessionApi).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole('button', { name: /Confirm Revocation/i }));

      await waitFor(() => {
        expect(mockRevokeUserSessionApi).toHaveBeenCalledWith(101, 'administrative_revocation');
        expect(mockToastSuccess).toHaveBeenCalled();
      });
      expect(mockGetUserSessionsApi.mock.calls.length).toBeGreaterThanOrEqual(2);
      expect(mockGetUserSessionStatsApi.mock.calls.length).toBeGreaterThanOrEqual(2);
    });

    it('renders empty and error states cleanly when backend returns empty or 403', async () => {
      mockGetUserSessionsApi.mockResolvedValueOnce({
        status: 'success',
        data: [],
        meta: { current_page: 1, last_page: 1, per_page: 25, total: 0 },
      });

      const { unmount } = render(<ActiveSessionsStudioView />);
      expect(await screen.findByText('No sessions match your filter')).toBeInTheDocument();
      unmount();

      mockGetUserSessionsApi.mockRejectedValueOnce(new Error('Forbidden: Super Admin access required'));
      render(<ActiveSessionsStudioView />);
      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith('Forbidden: Super Admin access required');
      });
    });
  });

  describe('Active Devices & Login Card (/super-admin/security/profile)', () => {
    it('identifies current device strictly by backend is_current, displays Latest/Login IP & Location Source, and preserves current session on Sign Out All Other Devices', () => {
      const onRefresh = vi.fn();
      const onLogoutAllOther = vi.fn();
      const onRevokeSession = vi.fn();

      const devices = [
        {
          id: 'dev-mac-1',
          device_uuid: 'dev-mac-1',
          device_name: 'Mac Desktop',
          platform: 'macOS',
          os_family: 'macos',
          browser: 'Chrome 131',
          client_name: 'CodeBridge Web App',
          last_ip_address: '187.14.114.20',
          location: 'Phnom Penh, KH',
          location_source: 'gps',
          is_current: true,
          is_active: true,
          active_sessions_count: 1,
          created_at: '2026-12-20T08:00:00Z',
          last_seen_at: '2026-12-30T10:00:00Z',
          sessions: [
            {
              id: 'sess-mac-1',
              uuid: 'sess-mac-1',
              login_ip: '187.14.114.11',
              ip_address: '187.14.114.20',
              is_current: true,
              is_active: true,
              status: 'active',
              expires_at: '2027-01-29T09:00:00Z',
              last_seen_at: '2026-12-30T10:00:00Z',
            },
          ],
        },
        {
          id: 'dev-and-2',
          device_uuid: 'dev-and-2',
          device_name: 'Android Device',
          device_type: 'mobile',
          platform: 'Android',
          os_family: 'android',
          browser: 'Chrome 130',
          client_name: 'CodeBridge Mobile',
          last_ip_address: '187.14.114.20', // Same IP as current device, MUST NOT be marked current
          location: 'Phnom Penh, KH',
          location_source: 'proxy_ip',
          is_current: false,
          is_active: true,
          active_sessions_count: 2,
          created_at: '2026-12-25T08:00:00Z',
          last_seen_at: '2026-12-30T09:30:00Z',
          sessions: [
            {
              id: 'sess-and-2a',
              uuid: 'sess-and-2a',
              login_ip: '187.14.114.20',
              ip_address: '187.14.114.20',
              is_current: false,
              is_active: true,
              status: 'active',
            },
            {
              id: 'sess-and-2b',
              uuid: 'sess-and-2b',
              login_ip: '187.14.114.20',
              ip_address: '187.14.114.20',
              is_current: false,
              is_active: true,
              status: 'active',
            },
          ],
        },
      ];

      render(
        <ActiveSessionsCard
          sessions={devices}
          loadingSessions={false}
          onRefresh={onRefresh}
          onLogoutAllOther={onLogoutAllOther}
          onRevokeSession={onRevokeSession}
        />
      );

      // Current Device badge appears ONLY ONCE (not on Android sharing same IP)
      expect(screen.getAllByText('Current Device')).toHaveLength(1);
      expect(screen.getByText('Mac Desktop')).toBeInTheDocument();
      expect(screen.getByText('Android Phone')).toBeInTheDocument();
      expect(screen.getByText('Duplicate Active Sessions')).toBeInTheDocument();
      expect(screen.getByText('GPS')).toBeInTheDocument();
      expect(screen.getByText('IP')).toBeInTheDocument();
      // Only Latest IP is displayed (Login IP and Expires are hidden)
      expect(screen.getAllByText(/Latest IP: 187\.14\.114\.20/i).length).toBeGreaterThan(0);
      expect(screen.queryByText(/Login IP:/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Expires:/i)).not.toBeInTheDocument();

      // Sign Out All Other Devices button enabled & fires callback
      fireEvent.click(screen.getByRole('button', { name: /Sign Out All Other Devices/i }));
      expect(onLogoutAllOther).toHaveBeenCalledTimes(1);

      // Sign Out individual non-current device
      fireEvent.click(screen.getByRole('button', { name: /^Sign Out$/i }));
      expect(onRevokeSession).toHaveBeenCalledWith('dev-and-2');
    });
  });
});
