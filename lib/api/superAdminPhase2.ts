/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 1 — Super Admin Frontend Enhancements (#43-#48)
 */

import { apiFetch, getApiUrl } from './client';

// #44 — Redis AOF & Horizon Queue Health
export interface RedisHealthData {
  overall_status: 'healthy' | 'degraded' | string;
  auth_redis: {
    status: 'healthy' | 'degraded' | 'unavailable' | string;
    aof_enabled: boolean | null;
    used_memory_human: string | null;
  };
  operations_service: {
    status: string;
  };
  horizon: {
    scheduler_last_seen: string | null;
    queue_connection: string;
  };
  checked_at: string;
}

export async function getRedisHealthApi(): Promise<{ success: boolean; data: RedisHealthData }> {
  return apiFetch('/super-admin/infrastructure/redis-health');
}

// #45 — Public Platform Status & SLA Uptime
export interface PublicStatusIncident {
  uuid: string;
  title: string;
  service: string;
  severity: string;
  status: string;
  message: string;
  started_at: string | null;
  resolved_at: string | null;
}

export interface PublicStatusData {
  overall_status: 'operational' | 'maintenance' | 'partial_outage' | 'major_outage' | string;
  services: Array<{ name: string; status: string }>;
  incidents: PublicStatusIncident[];
  updated_at: string;
}

export async function getPublicStatusApi(): Promise<{ success: boolean; data: PublicStatusData }> {
  const res = await fetch(`${getApiUrl()}/public/status`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Status endpoint returned ${res.status}`);
  }
  return res.json();
}

// #46 — Tenant Quota Overage Check
export interface QuotaOverageAlert {
  tenant_id: number;
  tenant_name: string;
  resource: string;
  threshold_pct: number;
  usage_count: number;
  limit_count: number;
}

export interface QuotaOverageCheckResult {
  scanned_tenants: number;
  alerts_triggered: number;
  alerts: QuotaOverageAlert[];
}

export async function checkQuotaOveragesApi(): Promise<{
  success: boolean;
  data: QuotaOverageCheckResult;
}> {
  return apiFetch('/super-admin/quotas/check-overages', {
    method: 'POST',
  });
}

// #47 — White-Label Tenant Provisioning Wizard
export interface ProvisionWizardPayload {
  tenant_name: string;
  currency?: string;
  owner_name: string;
  owner_email: string;
  owner_password: string;
  outlet_name: string;
  outlet_code?: string;
  plan_id?: number;
  module_keys?: string[];
  custom_domain?: string;
}

export async function provisionTenantWizardApi(
  payload: ProvisionWizardPayload,
  grantToken: string
): Promise<{
  success: boolean;
  message?: string;
  data: {
    tenant_id: number;
    tenant_uuid: string;
    owner_id: number;
    outlet_id: number;
    client_tier: string;
  };
}> {
  return apiFetch('/super-admin/tenants/provision-wizard', {
    method: 'POST',
    headers: {
      'X-Grant-Token': grantToken,
    },
    body: JSON.stringify({ ...payload, grant_token: grantToken }),
  });
}

// #48 — Cross-Tenant Data Retention Policies
export interface RetentionPolicyItem {
  domain: 'audit_logs' | 'api_request_logs' | 'security_events' | 'inactive_tenants';
  retention_days: number;
  archive_before_delete: boolean;
  is_enabled: boolean;
  last_pruned_at: string | null;
}

export async function getRetentionPoliciesApi(): Promise<{
  success: boolean;
  data: RetentionPolicyItem[];
}> {
  return apiFetch('/super-admin/retention-policies');
}

export async function updateRetentionPoliciesApi(
  payload: {
    policies: Array<{
      domain: RetentionPolicyItem['domain'];
      retention_days: number;
      archive_before_delete: boolean;
      is_enabled: boolean;
    }>;
    dry_run?: boolean;
  },
  grantToken: string
): Promise<{
  success: boolean;
  dry_run: boolean;
  eligible_for_pruning: Record<string, number>;
  data: RetentionPolicyItem[];
}> {
  return apiFetch('/super-admin/retention-policies', {
    method: 'PUT',
    headers: {
      'X-Grant-Token': grantToken,
    },
    body: JSON.stringify({ ...payload, grant_token: grantToken }),
  });
}
