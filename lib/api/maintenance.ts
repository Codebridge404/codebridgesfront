/**
 * Author: Antigravity Team
 * Date: 2026-11-26
 * Task: BD-0174 - Platform Maintenance Mode & Scheduled Downtime API Client
 */

import { apiFetch } from './client';

export type MaintenanceLifecycleStatus = 'disabled' | 'scheduled' | 'active' | 'expired';

export interface PlatformMaintenanceConfig {
  enabled: boolean;
  message: string | null;
  starts_at: string | null;
  ends_at: string | null;
  block_mutations: boolean;
  status: MaintenanceLifecycleStatus | string;
}

export interface UpdateMaintenancePayload {
  enabled: boolean;
  message?: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
  block_mutations?: boolean;
}

export async function getPublicMaintenanceStatusApi(): Promise<{
  status?: string;
  data: PlatformMaintenanceConfig;
  message?: string;
}> {
  return await apiFetch('/maintenance/status');
}

export async function getSuperAdminMaintenanceApi(): Promise<{
  status?: string;
  data: PlatformMaintenanceConfig;
  message?: string;
}> {
  return await apiFetch('/super-admin/maintenance');
}

export async function updateSuperAdminMaintenanceApi(
  payload: UpdateMaintenancePayload
): Promise<{
  status?: string;
  data: PlatformMaintenanceConfig;
  message?: string;
}> {
  return await apiFetch('/super-admin/maintenance', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
