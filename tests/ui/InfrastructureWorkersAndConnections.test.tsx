import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { SuperAdminInfrastructureView } from '@/components/infrastructure/SuperAdminInfrastructureView';
import type { TelemetryData } from '@/lib/api/infrastructure';

const mockGetInfrastructureTelemetryApi = vi.fn();
const mockToast = {
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
};

vi.mock('@/lib/api', () => ({
  getInfrastructureTelemetryApi: () => mockGetInfrastructureTelemetryApi(),
}));

const translateText = (text: string) => text;

vi.mock('@/components/common', () => ({
  useToast: () => mockToast,
  useTranslation: () => ({
    translateText,
  }),
}));

vi.mock('framer-motion', () => ({
  motion: new Proxy(
    {},
    {
      get: (_target, prop: string) =>
        ({ children, ...rest }: any) => {
          const { initial, animate, transition, whileHover, whileTap, ...domProps } = rest;
          return React.createElement(prop, domProps, children);
        },
    }
  ),
}));

function buildTelemetry(overrides?: {
  authWorkers?: number | null;
  opsWorkers?: number | null;
  authDbConns?: number;
  authDbAvailable?: boolean;
  opsDbConns?: number;
  opsDbAvailable?: boolean;
  legacyPayload?: boolean;
}): TelemetryData {
  const {
    authWorkers = 3,
    opsWorkers = 4,
    authDbConns = 2,
    authDbAvailable = true,
    opsDbConns = 1,
    opsDbAvailable = true,
    legacyPayload = false,
  } = overrides || {};

  const services: TelemetryData['services'] = [
    {
      id: 'gateway',
      name: 'Nginx API Gateway & Reverse Proxy',
      service: 'Edge Gateway',
      port: 8080,
      container: 'codebridge-api-gateway',
      database: 'Reverse Proxy',
      status: 'healthy',
      latency: 2,
      uptime: '1d',
      memory: '32 MB',
      cpu: '0.5%',
      connections: 7,
      ...(legacyPayload ? {} : { connectionsAvailable: true }),
      version: 'Nginx 1.27',
    },
    {
      id: 'auth-service',
      name: 'Auth & Identity Microservice',
      service: 'Auth Service',
      port: 8001,
      container: 'codebridge-auth-service',
      database: 'codebridge_auth',
      status: 'healthy',
      latency: 5,
      uptime: '1d',
      memory: '120 MB',
      cpu: '1.2%',
      ...(legacyPayload ? {} : { fpmWorkers: authWorkers, connectionsAvailable: authDbAvailable }),
      connections: authDbConns,
      version: 'Laravel 11',
    },
    {
      id: 'operations-service',
      name: 'Operations, Inventory & Commerce Engine',
      service: 'Operations Service',
      port: 8003,
      container: 'codebridge-operations-service',
      database: 'codebridge_operations',
      status: 'healthy',
      latency: 146.46,
      uptime: '1d',
      memory: '140 MB',
      cpu: '1.5%',
      ...(legacyPayload ? {} : { fpmWorkers: opsWorkers, connectionsAvailable: opsDbAvailable }),
      connections: opsDbConns,
      version: 'Laravel 11',
    },
    {
      id: 'auth-mysql-db',
      name: 'Auth Database Cluster',
      service: 'Auth Service',
      port: 3306,
      container: 'codebridge-auth-mysql',
      database: 'codebridge_auth',
      status: 'healthy',
      latency: 1.5,
      uptime: '1d',
      memory: '256 MB',
      cpu: 'N/A',
      connections: authDbConns,
      ...(legacyPayload ? {} : { connectionsAvailable: authDbAvailable }),
      version: 'MySQL 8.0',
    },
    {
      id: 'operations-mysql-db',
      name: 'Operations Database Cluster',
      service: 'Operations Service',
      port: 3306,
      container: 'codebridge-operations-mysql',
      database: 'codebridge_operations',
      status: 'healthy',
      latency: 1.8,
      uptime: '1d',
      memory: '256 MB',
      cpu: 'N/A',
      connections: opsDbConns,
      ...(legacyPayload ? {} : { connectionsAvailable: opsDbAvailable }),
      version: 'MySQL 8.0',
    },
    {
      id: 'auth-redis-cache',
      name: 'Auth Redis Session & Token Blacklist',
      service: 'Auth Service',
      port: 6379,
      container: 'codebridge-auth-redis',
      database: 'In-Memory',
      status: 'healthy',
      latency: 0.7,
      uptime: '1d',
      memory: '12 MB',
      cpu: '0.2%',
      connections: 5,
      ...(legacyPayload ? {} : { connectionsAvailable: true }),
      version: 'Redis 7.2',
    },
    {
      id: 'operations-redis-cache',
      name: 'Operations Redis Queue & Offline Sync',
      service: 'Operations Service',
      port: 6379,
      container: 'codebridge-operations-redis',
      database: 'In-Memory',
      status: 'healthy',
      latency: 0.9,
      uptime: '1d',
      memory: '14 MB',
      cpu: '0.3%',
      connections: 4,
      ...(legacyPayload ? {} : { connectionsAvailable: true }),
      version: 'Redis 7.2',
    },
    {
      id: 'minio-storage',
      name: 'MinIO S3 Compatible Object Storage',
      service: 'Storage Engine',
      port: 9000,
      container: 'codebridge-minio',
      database: 'codebridge-auth',
      status: 'healthy',
      latency: 4,
      uptime: '1d',
      memory: '64 MB',
      cpu: '0.1%',
      connections: 0,
      ...(legacyPayload ? {} : { connectionsAvailable: false }),
      version: 'MinIO',
    },
  ];

  return {
    version: '1.0.0',
    services,
    authDb: {
      name: 'codebridge_auth',
      connected: true,
      version: 'MySQL 8.0',
      latency: 1.5,
      sizeMb: 12.5,
      threadsConnected: authDbConns,
      ...(legacyPayload ? {} : { connectionsAvailable: authDbAvailable }),
      tables: [],
    },
    operationsDb: {
      name: 'codebridge_operations',
      connected: true,
      version: 'MySQL 8.0',
      latency: 1.8,
      sizeMb: 18.0,
      threadsConnected: opsDbConns,
      ...(legacyPayload ? {} : { connectionsAvailable: opsDbAvailable }),
      tables: [],
    },
    dbLatency: 1.5,
    dbSizeMb: 30.5,
    threadsConnected: authDbConns + opsDbConns,
    memUsageMb: 32,
    memPeakMb: 48,
    entityCounts: { tenants: 1, users: 1, outlets: 1, roles: 1, meetings: 0, audit_logs: 0 },
    timestamp: '2027-01-02T11:00:00Z',
  };
}

function getRowByServiceName(name: string): HTMLElement {
  const cell = screen.getByText(name);
  const row = cell.closest('tr');
  if (!row) throw new Error(`Row not found for ${name}`);
  return row;
}

describe('SuperAdminInfrastructureView Workers & Connections', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('Cases A, B, F, I: separates PHP-FPM workers and DB connections, updates on refresh, uses per-service labels, and filters work', async () => {
    mockGetInfrastructureTelemetryApi
      .mockResolvedValueOnce({ success: true, data: buildTelemetry({ authWorkers: 3, opsWorkers: 4, authDbConns: 2, opsDbConns: 1 }) })
      .mockResolvedValueOnce({ success: true, data: buildTelemetry({ authWorkers: 3, opsWorkers: 2, authDbConns: 2, opsDbConns: 1 }) });

    render(<SuperAdminInfrastructureView />);

    await waitFor(() => {
      expect(screen.getByText('Workers & Connections')).toBeTruthy();
    });
    expect(screen.queryByText('Active Pool')).toBeNull();
    expect(screen.queryByText(/active threads/i)).toBeNull();

    // KPI card sums authDb (2) + opsDb (1) = 3 DB connections (never double-counts Laravel rows)
    expect(screen.getByText('3 DB connections')).toBeTruthy();

    // Auth row (3 workers, 2 DB connections) vs Operations row (4 workers, 1 DB connection)
    const authRow = getRowByServiceName('Auth & Identity Microservice');
    expect(within(authRow).getByText(/PHP-FPM workers:/i).textContent).toContain('3');
    expect(within(authRow).getByText(/DB connections:/i).textContent).toContain('2');

    const opsRow = getRowByServiceName('Operations, Inventory & Commerce Engine');
    expect(within(opsRow).getByText(/PHP-FPM workers:/i).textContent).toContain('4');
    expect(within(opsRow).getByText(/DB connections:/i).textContent).toContain('1');

    // Nginx, MySQL, Redis, MinIO labels
    expect(within(getRowByServiceName('Nginx API Gateway & Reverse Proxy')).getByText(/Active connections:/i).textContent).toContain('7');
    expect(within(getRowByServiceName('Operations Database Cluster')).getByText(/DB connections:/i).textContent).toContain('1');
    expect(within(getRowByServiceName('Operations Redis Queue & Offline Sync')).getByText(/Connected clients:/i).textContent).toContain('4');
    expect(within(getRowByServiceName('MinIO S3 Compatible Object Storage')).getByText('N/A')).toBeTruthy();

    // Case B: Refresh changes Operations workers 4 -> 2 while DB connections stays 1
    fireEvent.click(screen.getByRole('button', { name: /Ping Cluster/i }));
    await waitFor(() => {
      const updatedOps = getRowByServiceName('Operations, Inventory & Commerce Engine');
      expect(within(updatedOps).getByText(/PHP-FPM workers:/i).textContent).toContain('2');
      expect(within(updatedOps).getByText(/DB connections:/i).textContent).toContain('1');
    });

    // Scope filter still works
    fireEvent.click(screen.getByRole('button', { name: /Operations Subsystem/i }));
    expect(screen.queryByText('Nginx API Gateway & Reverse Proxy')).toBeNull();
    expect(screen.getByText('Operations, Inventory & Commerce Engine')).toBeTruthy();
  });

  it('Cases C, D, E: handles unavailable FPM (N/A), failed MySQL lookup (N/A + incomplete total), and measured 0 connections', async () => {
    mockGetInfrastructureTelemetryApi.mockResolvedValueOnce({
      success: true,
      data: buildTelemetry({
        authWorkers: null,
        opsWorkers: 4,
        authDbConns: 0,
        authDbAvailable: true,
        opsDbConns: 0,
        opsDbAvailable: false,
      }),
    });

    render(<SuperAdminInfrastructureView />);

    await waitFor(() => {
      expect(screen.getByText('Workers & Connections')).toBeTruthy();
    });

    // Case C + E: Auth FPM unavailable -> N/A, measured 0 DB connections -> 0
    const authRow = getRowByServiceName('Auth & Identity Microservice');
    expect(within(authRow).getByText(/PHP-FPM workers:/i).textContent).toContain('N/A');
    expect(within(authRow).getByText(/DB connections:/i).textContent).toContain('0');

    // Case D: Operations 4 workers, failed MySQL status -> 4 and N/A
    const opsRow = getRowByServiceName('Operations, Inventory & Commerce Engine');
    expect(within(opsRow).getByText(/PHP-FPM workers:/i).textContent).toContain('4');
    expect(within(opsRow).getByText(/DB connections:/i).textContent).toContain('N/A');

    // Incomplete DB total shows N/A
    expect(screen.getByText('DB connections: N/A')).toBeTruthy();
  });

  it('Case G: handles older/incomplete rolling-update payloads without crashing or fabricating worker counts', async () => {
    mockGetInfrastructureTelemetryApi.mockResolvedValueOnce({
      success: true,
      data: buildTelemetry({ legacyPayload: true, opsDbConns: 1 }),
    });

    render(<SuperAdminInfrastructureView />);

    await waitFor(() => {
      expect(screen.getByText('Operations, Inventory & Commerce Engine')).toBeTruthy();
    });

    const opsRow = getRowByServiceName('Operations, Inventory & Commerce Engine');
    expect(within(opsRow).getByText(/PHP-FPM workers:/i).textContent).toContain('N/A');
    expect(within(opsRow).getByText(/DB connections:/i).textContent).toContain('1');
  });
});
