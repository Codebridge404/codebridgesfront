import { describe, expect, it } from 'vitest';
import { getInfrastructureTelemetryApi } from '@/lib/api/infrastructure';
import { setAuthToken } from '@/lib/api/client';
import { baseUrl, mockGateway } from './http';

describe('Infrastructure Telemetry API Contract', () => {
  it('fetches /super-admin/infrastructure/telemetry with credentials and preserves fpmWorkers and connectionsAvailable', async () => {
    const requests = mockGateway();
    setAuthToken('super-admin-token');

    requests.mockResolvedValueOnce(
      Response.json({
        success: true,
        data: {
          services: [
            {
              id: 'operations-service',
              name: 'Operations, Inventory & Commerce Engine',
              port: 8003,
              container: 'codebridge-operations-service',
              database: 'codebridge_operations',
              status: 'healthy',
              latency: 18.2,
              uptime: '2h',
              memory: '128 MB',
              cpu: '1.1%',
              fpmWorkers: 4,
              connections: 1,
              connectionsAvailable: true,
              version: 'Laravel 11',
            },
          ],
          authDb: {
            name: 'codebridge_auth',
            connected: true,
            version: 'MySQL 8.0',
            latency: 1.2,
            sizeMb: 10,
            threadsConnected: 2,
            connectionsAvailable: true,
            tables: [],
          },
          operationsDb: {
            name: 'codebridge_operations',
            connected: true,
            version: 'MySQL 8.0',
            latency: 1.5,
            sizeMb: 20,
            threadsConnected: 1,
            connectionsAvailable: true,
            tables: [],
          },
          dbLatency: 1.2,
          memUsageMb: 32,
          memPeakMb: 48,
          entityCounts: { tenants: 1, users: 1, outlets: 1, roles: 1, meetings: 0, audit_logs: 0 },
          timestamp: '2027-01-02T11:00:00Z',
        },
      })
    );

    const res = await getInfrastructureTelemetryApi();

    expect(requests).toHaveBeenCalledTimes(1);
    expect(requests.mock.calls[0][0]).toBe(`${baseUrl}/super-admin/infrastructure/telemetry`);
    expect(requests.mock.calls[0][1]?.credentials).toBe('include');
    expect(res.success).toBe(true);
    expect(res.data.services[0].fpmWorkers).toBe(4);
    expect(res.data.services[0].connections).toBe(1);
    expect(res.data.services[0].connectionsAvailable).toBe(true);
    expect(res.data.operationsDb?.connectionsAvailable).toBe(true);
  });

  it('propagates 403 Forbidden for non-super-admin callers', async () => {
    const requests = mockGateway();
    setAuthToken('tenant-admin-token');

    requests.mockResolvedValueOnce(
      Response.json(
        { status: 'error', code: 'FORBIDDEN', message: 'Super Admin role required.' },
        { status: 403 }
      )
    );

    await expect(getInfrastructureTelemetryApi()).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    });
  });
});
