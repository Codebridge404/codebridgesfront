/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Infrastructure view to match unique.md
 */

export interface ServiceStatus {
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
