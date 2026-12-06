/**
 * Author: Antigravity Team
 * Date: 2026-12-05
 * Task: Unified Cross-Module Notification Inbox API Client
 */

import { apiFetch } from './client';

export interface UnifiedInboxNotification {
  id: number;
  uuid: string;
  category: 'system' | 'meetings' | 'pos' | 'inventory' | 'subscriptions' | 'hrm' | string;
  severity: 'info' | 'warning' | 'critical' | 'success' | string;
  title: string;
  message: string;
  action_url?: string | null;
  metadata?: Record<string, any> | null;
  is_unread: boolean;
  read_at?: string | null;
  created_at?: string;
}

export async function getNotificationsApi(params?: {
  category?: string;
  unread_only?: boolean;
  limit?: number;
}): Promise<{ success: boolean; data: UnifiedInboxNotification[]; unread_count: number }> {
  const qs = new URLSearchParams();
  if (params?.category && params.category !== 'all') qs.set('category', params.category);
  if (params?.unread_only) qs.set('unread_only', '1');
  if (params?.limit) qs.set('limit', String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return await apiFetch(`/notifications${suffix}`);
}

export async function getUnreadNotificationsCountApi(): Promise<{
  success: boolean;
  unread_count: number;
}> {
  return await apiFetch('/notifications/unread-count');
}

export async function markNotificationReadApi(idOrUuid: string | number) {
  return await apiFetch(`/notifications/${idOrUuid}/read`, { method: 'PATCH' });
}

export async function markAllNotificationsReadApi() {
  return await apiFetch('/notifications/mark-all-read', { method: 'POST' });
}

export async function deleteNotificationApi(idOrUuid: string | number) {
  return await apiFetch(`/notifications/${idOrUuid}`, { method: 'DELETE' });
}
