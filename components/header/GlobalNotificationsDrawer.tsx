/**
 * Author: Antigravity Team
 * Date: 2026-12-05
 * Task: Unified Role-Scoped Global Notification Center (Subscriptions, Inventory, POS, Meetings, System)
 */

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell,
  X,
  Check,
  CheckCheck,
  Calendar,
  Clock,
  ShieldAlert,
  ShieldCheck,
  XCircle,
  AlertTriangle,
  Radio,
  CreditCard,
  Boxes,
  Trash2,
} from 'lucide-react';
import { getAuthUser } from '@/lib/api';
import {
  deleteNotificationApi,
  getNotificationsApi,
  markAllNotificationsReadApi,
  markNotificationReadApi,
} from '@/lib/api/notifications';
import {
  getMeetingNotificationsApi,
  markMeetingNotificationReadApi,
  markAllMeetingNotificationsReadApi,
  MeetingNotificationItem,
} from '@/lib/api/meetings';
import { getVarianceAlertsApi } from '@/lib/api/shifts';
import { getPlatformAnnouncementsApi } from '@/lib/api/support';
import { getSubscriptionAlertsApi } from '@/lib/api/subscriptions';
import { getInventoryBalancesApi } from '@/lib/api/inventory';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common/LanguageContext';

interface GlobalNotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

type NotificationCategory = 'all' | 'subscriptions' | 'inventory' | 'pos' | 'meetings' | 'system';

interface UnifiedNotificationItem {
  uid: string;
  source: 'inbox' | 'meeting' | 'subscription' | 'inventory' | 'pos' | 'system';
  category: Exclude<NotificationCategory, 'all'>;
  rawId?: number | string;
  title: string;
  message: string;
  type: string;
  isUnread: boolean;
  actionUrl?: string;
  createdAt?: string;
}

export function GlobalNotificationsDrawer({
  isOpen,
  onClose,
}: GlobalNotificationsDrawerProps) {
  const router = useRouter();
  const { translateText } = useTranslation();
  const [activeCategory, setActiveCategory] = useState<NotificationCategory>('all');
  const [items, setItems] = useState<UnifiedNotificationItem[]>([]);
  const [loading, setLoading] = useState(false);

  const notifyBadgeRefresh = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cb-notifications-changed'));
    }
  };

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const user = getAuthUser();
      const role = String(user?.role || '').toLowerCase();
      const canSeeBilling = ['super_admin', 'organization', 'admin', 'outlet_manager', 'accountant'].includes(role);
      const canSeeInventory = ['super_admin', 'organization', 'admin', 'outlet_manager', 'inventory_clerk'].includes(role);
      const canSeePosVariance = ['super_admin', 'organization', 'admin', 'outlet_manager', 'supervisor', 'accountant'].includes(role);

      const [inboxRes, meetingRes, shiftRes, systemRes, subAlertsRes, lowStockRes] = await Promise.all([
        getNotificationsApi({ limit: 40 }).catch(() => null),
        getMeetingNotificationsApi().catch(() => null),
        canSeePosVariance ? getVarianceAlertsApi().catch(() => null) : Promise.resolve(null),
        getPlatformAnnouncementsApi(true).catch(() => null),
        canSeeBilling ? getSubscriptionAlertsApi().catch(() => null) : Promise.resolve(null),
        canSeeInventory ? getInventoryBalancesApi({ status: 'low_stock' } as any).catch(() => null) : Promise.resolve(null),
      ]);

      const unified: UnifiedNotificationItem[] = [];

      // 1. Unified Persistent Inbox
      const inboxList = Array.isArray(inboxRes?.data) ? inboxRes.data : [];
      for (const n of inboxList) {
        const cat = (
          ['subscriptions', 'inventory', 'pos', 'meetings', 'system'].includes(n.category)
            ? n.category
            : 'system'
        ) as UnifiedNotificationItem['category'];
        unified.push({
          uid: `inbox-${n.id}`,
          source: 'inbox',
          category: cat,
          rawId: n.id,
          title: n.title,
          message: n.message,
          type: n.severity || 'info',
          isUnread: Boolean(n.is_unread),
          actionUrl: n.action_url || undefined,
          createdAt: n.created_at,
        });
      }

      // 2. Meetings
      const meetingList: MeetingNotificationItem[] = Array.isArray(meetingRes?.data)
        ? meetingRes.data
        : [];
      for (const m of meetingList) {
        unified.push({
          uid: `meeting-${m.id}`,
          source: 'meeting',
          category: 'meetings',
          rawId: m.id,
          title: m.title,
          message: m.message,
          type: m.type || 'info',
          isUnread: m.status === 'unread',
          actionUrl: '/meetings',
          createdAt: m.created_at,
        });
      }

      // 3. Subscriptions Alerts
      const subAlerts = Array.isArray(subAlertsRes?.data) ? subAlertsRes.data : [];
      for (const a of subAlerts) {
        unified.push({
          uid: `sub-${a.id || a.uuid || a.title}`,
          source: 'subscription',
          category: 'subscriptions',
          title: a.title || a.name || translateText('Subscription Alert'),
          message: a.message || a.description || translateText('Upcoming renewal or budget threshold alert.'),
          type: a.severity || 'warning',
          isUnread: true,
          actionUrl: '/subscription/timeline',
          createdAt: a.created_at || a.next_renewal_date,
        });
      }

      // 4. Inventory Low Stock Alerts
      const lowStockList = Array.isArray(lowStockRes?.data)
        ? lowStockRes.data.slice(0, 10)
        : [];
      for (const item of lowStockList) {
        const available = Number(item.available ?? item.on_hand ?? 0);
        unified.push({
          uid: `inv-${item.id || item.product_id}-${item.outlet_id || 'all'}`,
          source: 'inventory',
          category: 'inventory',
          title: `${translateText('Low Stock')}: ${item.product_name || item.name || 'Item'}`,
          message: `${available} ${translateText('units available')}${item.outlet_name ? ` (${item.outlet_name})` : ''}.`,
          type: 'warning',
          isUnread: true,
          actionUrl: '/inventory/dashboard',
          createdAt: item.updated_at,
        });
      }

      // 5. POS Shift Variance Alerts
      const shiftList = Array.isArray(shiftRes?.data)
        ? shiftRes.data
        : Array.isArray(shiftRes?.alerts)
          ? shiftRes.alerts
          : [];
      for (const s of shiftList) {
        const varianceAmt = Number(s.variance ?? s.variance_amount ?? 0);
        unified.push({
          uid: `pos-${s.id}`,
          source: 'pos',
          category: 'pos',
          title: `Shift Variance Alert (#${s.shift_id || s.id})`,
          message:
            s.notes ||
            `Cash drawer variance of $${Math.abs(varianceAmt).toFixed(2)} detected (${s.status || 'pending'}).`,
          type: 'variance',
          isUnread: s.status === 'pending' || s.status === 'flagged',
          actionUrl: '/pos/shifts',
          createdAt: s.created_at,
        });
      }

      // 6. System Announcements
      const systemList = Array.isArray(systemRes?.data) ? systemRes.data : [];
      for (const a of systemList) {
        unified.push({
          uid: `system-${a.id}`,
          source: 'system',
          category: 'system',
          title: a.title || 'System Announcement',
          message: a.message || '',
          type: a.severity || 'announcement',
          isUnread: false,
          createdAt: a.created_at,
        });
      }

      unified.sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      });

      setItems(unified);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadNotifications();
    }
  }, [isOpen]);

  const filteredItems = useMemo(() => {
    if (activeCategory === 'all') return items;
    return items.filter((item) => item.category === activeCategory);
  }, [items, activeCategory]);

  if (!isOpen) return null;

  const unreadCount = items.filter((n) => n.isUnread).length;
  const hasMarkableUnread = items.some(
    (n) => n.isUnread && (n.source === 'inbox' || n.source === 'meeting')
  );

  const handleMarkRead = async (item: UnifiedNotificationItem) => {
    if (!item.rawId) return;
    try {
      if (item.source === 'inbox') {
        await markNotificationReadApi(item.rawId);
      } else if (item.source === 'meeting') {
        await markMeetingNotificationReadApi(Number(item.rawId));
      } else {
        return;
      }
      setItems((prev) => prev.map((n) => (n.uid === item.uid ? { ...n, isUnread: false } : n)));
      notifyBadgeRefresh();
    } catch {}
  };

  const handleDismiss = async (item: UnifiedNotificationItem) => {
    if (item.source !== 'inbox' || !item.rawId) return;
    try {
      await deleteNotificationApi(item.rawId);
      setItems((prev) => prev.filter((n) => n.uid !== item.uid));
      notifyBadgeRefresh();
    } catch {}
  };

  const handleMarkAllRead = async () => {
    try {
      await Promise.all([
        markAllNotificationsReadApi().catch(() => null),
        markAllMeetingNotificationsReadApi().catch(() => null),
      ]);
      setItems((prev) =>
        prev.map((n) =>
          n.source === 'inbox' || n.source === 'meeting' ? { ...n, isUnread: false } : n
        )
      );
      notifyBadgeRefresh();
    } catch {}
  };

  const getItemIcon = (item: UnifiedNotificationItem) => {
    if (item.category === 'subscriptions') {
      return <CreditCard className="w-4 h-4 text-purple-600" />;
    }
    if (item.category === 'inventory') {
      return <Boxes className="w-4 h-4 text-amber-600" />;
    }
    if (item.category === 'pos') {
      return <AlertTriangle className="w-4 h-4 text-amber-500" />;
    }
    if (item.category === 'system') {
      return <Radio className="w-4 h-4 text-brand" />;
    }
    switch (item.type) {
      case 'needs_approval':
        return <ShieldAlert className="w-4 h-4 text-amber-500" />;
      case 'approved':
        return <ShieldCheck className="w-4 h-4 text-emerald-500" />;
      case 'rejected':
      case 'cancelled':
        return <XCircle className="w-4 h-4 text-rose-500" />;
      case 'ended_early':
        return <Clock className="w-4 h-4 text-indigo-500" />;
      default:
        return <Calendar className="w-4 h-4 text-indigo-500" />;
    }
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-[9999] flex justify-end cb-modal-backdrop animate-in fade-in duration-200">
        <div className="w-full max-w-sm sm:max-w-md bg-white h-full shadow-2xl border-l border-slate-200/90 flex flex-col justify-between animate-in slide-in-from-right duration-200">
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand/10 border border-brand/20 flex items-center justify-center text-brand">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">{translateText('Notifications')}</h3>
                  <p className="text-[11px] font-semibold text-slate-400">
                    {unreadCount > 0
                      ? `${unreadCount} ${translateText('unread notices')}`
                      : translateText('All caught up')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {hasMarkableUnread && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-brand hover:bg-brand/10 transition-colors flex items-center gap-1 cursor-pointer"
                    title={translateText('Mark All Read')}
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>{translateText('Mark All Read')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'subscriptions', label: 'Subscriptions' },
                  { id: 'inventory', label: 'Inventory' },
                  { id: 'pos', label: 'POS & Shifts' },
                  { id: 'meetings', label: 'Meetings' },
                  { id: 'system', label: 'System' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCategory(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer shrink-0 ${
                    activeCategory === tab.id
                      ? 'bg-brand text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {translateText(tab.label)}
                </button>
              ))}
            </div>
          </div>

          {/* Notification List */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
            {loading ? (
              <div className="py-16 text-center text-xs font-bold text-slate-400">
                {translateText('Loading notifications...')}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <Bell className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-400">{translateText('No notifications yet.')}</p>
              </div>
            ) : (
              filteredItems.map((item) => (
                <div
                  key={item.uid}
                  onClick={async () => {
                    if (item.isUnread && (item.source === 'inbox' || item.source === 'meeting')) {
                      await handleMarkRead(item);
                    }
                    if (item.actionUrl) {
                      onClose();
                      router.push(item.actionUrl);
                    }
                  }}
                  className={`p-3.5 rounded-2xl border transition-all ${
                    item.actionUrl ? 'cursor-pointer' : ''
                  } ${
                    item.isUnread
                      ? 'bg-brand-subtle/35 border-brand/20 hover:border-brand/40'
                      : 'bg-white border-slate-200/80 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center shrink-0 mt-0.5">
                      {getItemIcon(item)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-extrabold text-slate-900 leading-snug">{item.title}</p>
                        <div className="flex items-center gap-1 shrink-0">
                          {item.isUnread && (item.source === 'inbox' || item.source === 'meeting') && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMarkRead(item);
                              }}
                              title={translateText('Mark as read')}
                              className="p-1 rounded-lg text-brand hover:bg-brand/10 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {item.source === 'inbox' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDismiss(item);
                              }}
                              title={translateText('Dismiss')}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-600 font-medium mt-0.5 leading-relaxed">{item.message}</p>
                      {item.createdAt && (
                        <p className="text-[10px] text-slate-400 font-semibold mt-1.5">
                          {new Date(item.createdAt).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
}
