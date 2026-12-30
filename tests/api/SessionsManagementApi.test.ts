import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockApiFetch = vi.fn();

vi.mock('@/lib/api/client', () => ({
  apiFetch: (...args: any[]) => mockApiFetch(...args),
}));

import {
  getUserSessionsApi,
  getUserSessionStatsApi,
  getUserSessionDetailApi,
  getUserSessionIpHistoryApi,
  revokeUserSessionApi,
  revokeAllUserSessionsApi,
} from '@/lib/api/sessions';

describe('Sessions & IP History API Contract Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApiFetch.mockResolvedValue({ status: 'success', data: [] });
  });

  it('calls user-sessions list, stats, detail, and paginated ip-history endpoints with exact query params and AbortSignal', async () => {
    const controller = new AbortController();

    await getUserSessionsApi(
      { status: 'active', search: '187.14.114.20', page: 2, per_page: 25 },
      { signal: controller.signal }
    );
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/user-sessions?status=active&search=187.14.114.20&per_page=25&page=2',
      { signal: controller.signal }
    );

    await getUserSessionStatsApi(13);
    expect(mockApiFetch).toHaveBeenCalledWith('/user-sessions/stats?tenant_id=13');

    await getUserSessionDetailApi('sess-uuid-1');
    expect(mockApiFetch).toHaveBeenCalledWith('/user-sessions/sess-uuid-1');

    await getUserSessionIpHistoryApi('sess-uuid-1', { page: 2, per_page: 10 }, { signal: controller.signal });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/user-sessions/sess-uuid-1/ip-history?page=2&per_page=10',
      { signal: controller.signal }
    );
  });

  it('sends POST payloads for single session revocation and bulk revocation', async () => {
    await revokeUserSessionApi('sess-uuid-9', 'suspicious_ip');
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/user-sessions/sess-uuid-9/revoke',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ reason: 'suspicious_ip' }),
      })
    );

    await revokeAllUserSessionsApi({ tenant_id: 13, reason: 'incident_response' });
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/user-sessions/revoke-all',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          user_id: undefined,
          tenant_id: 13,
          reason: 'incident_response',
        }),
      })
    );
  });

  it('preserves 401, 403, 419, and 429 errors without swallowing them', async () => {
    for (const status of [401, 403, 419, 429]) {
      const err: any = new Error(`HTTP ${status}`);
      err.status = status;
      mockApiFetch.mockRejectedValueOnce(err);

      await expect(getUserSessionIpHistoryApi('cross-tenant-uuid')).rejects.toMatchObject({
        status,
      });
    }
  });
});
