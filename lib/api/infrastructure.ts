import { apiFetch } from './client';

export interface DatabaseTableInfo {
  name: string;
  rows: number;
  size_kb: number;
  updated_at: string;
}

export interface DatabaseClusterInfo {
  name: string;
  connected: boolean;
  version: string;
  latency: number;
  sizeMb: number;
  threadsConnected: number;
  connectionsAvailable?: boolean;
  tables: DatabaseTableInfo[];
}

export interface QueueMetrics {
  auth_pending_jobs: number;
  auth_failed_jobs: number;
  ops_pending_jobs: number;
  ops_failed_jobs: number;
}

export interface ServiceTelemetryNode {
  id: string;
  name: string;
  service?: string;
  port: number;
  container: string;
  database: string;
  status: 'healthy' | 'degraded' | 'offline';
  latency: number;
  uptime: string;
  memory: string;
  cpu: string;
  fpmWorkers?: number | null;
  connections: number;
  connectionsAvailable?: boolean;
  version: string;
}

export interface TelemetryData {
  version?: string;
  services: ServiceTelemetryNode[];
  authDb?: DatabaseClusterInfo;
  operationsDb?: DatabaseClusterInfo;
  dbLatency: number;
  dbName?: string;
  dbVersion?: string;
  dbSizeMb?: number;
  threadsConnected?: number;
  tablesList?: DatabaseTableInfo[];
  redisStatus?: string;
  redisLatency?: number;
  redisMemory?: string;
  memUsageMb: number;
  memPeakMb: number;
  entityCounts: {
    tenants: number;
    users: number;
    outlets: number;
    roles: number;
    meetings: number;
    audit_logs: number;
    products?: number;
    sales?: number;
    categories?: number;
    brands?: number;
    discounts?: number;
    coupons?: number;
  };
  queueMetrics?: QueueMetrics;
  timestamp: string;
}

export async function getInfrastructureTelemetryApi(): Promise<{ success: boolean; data: TelemetryData }> {
  return await apiFetch('/super-admin/infrastructure/telemetry');
}


export interface StorageConfigData {
  provider: "minio" | "s3";
  endpoint: string;
  region: string;
  use_path_style: boolean;
  default_bucket: string;
  public_bucket: string;
  secure_bucket: string;
  status: "healthy" | "degraded" | "offline";
  latency: number;
  total_capacity_gb: number;
  used_capacity_gb: number;
  files_count: number;
  access_key_masked: string;
}

export async function getStorageConfigApi(): Promise<{ success: boolean; data: StorageConfigData }> {
  return await apiFetch("/super-admin/infrastructure/storage");
}

export async function testStorageConnectionApi(data?: { endpoint?: string }): Promise<{
  success: boolean;
  message: string;
  data: {
    status: string;
    latency_ms: number;
    read_write_test: string;
    bucket_accessible: boolean;
    tested_at: string;
  };
}> {
  return await apiFetch("/super-admin/infrastructure/storage/test", {
    method: "POST",
    body: JSON.stringify(data || {}),
  });
}

export interface QueueFailedJobItem {
  id: string;
  uuid: string;
  job_name: string;
  queue: string;
  connection: string;
  error_summary: string;
  failed_at: string | null;
}

export interface ServiceQueueMonitorNode {
  name: 'auth-service' | 'operations-service' | string;
  reachable: boolean;
  message?: string;
  queue: {
    connection: string;
    pending_jobs: number | null;
    failed_jobs: number | null;
    worker_status: 'healthy' | 'degraded' | 'unknown' | string;
    recent_failed_jobs: QueueFailedJobItem[];
  };
  scheduler: {
    status: 'healthy' | 'stale' | 'unknown' | string;
    last_heartbeat_at: string | null;
  };
}

export interface QueueMonitorOverviewData {
  services: ServiceQueueMonitorNode[];
}

export async function getQueueMonitorOverviewApi(): Promise<{
  status?: string;
  success?: boolean;
  data: QueueMonitorOverviewData;
  message?: string;
}> {
  return await apiFetch('/super-admin/infrastructure/queues');
}

export async function retryFailedQueueJobApi(
  service: string,
  jobId: string
): Promise<{
  status?: string;
  success?: boolean;
  data?: Record<string, unknown>;
  message?: string;
}> {
  return await apiFetch(
    `/super-admin/infrastructure/queues/${encodeURIComponent(service)}/retry/${encodeURIComponent(jobId)}`,
    { method: 'POST' }
  );
}
