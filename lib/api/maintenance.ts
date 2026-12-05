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

export async function forceLogoutAllApi() {
  return await apiFetch('/super-admin/lockdown/force-logout', { method: 'POST' });
}

export async function toggleFreezeCheckoutsApi(freeze: boolean, message?: string) {
  return await apiFetch('/super-admin/lockdown/freeze-checkouts', {
    method: 'POST',
    body: JSON.stringify({ freeze, message }),
  });
}

export async function sendEmergencyBroadcastApi(message: string, blockMutations = false) {
  return await apiFetch('/super-admin/lockdown/broadcast', {
    method: 'POST',
    body: JSON.stringify({ message, block_mutations: blockMutations }),
  });
}
