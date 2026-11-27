/**
 * Author: Antigravity Team
 * Date: 2026-11-26
 * Task: BD-0174 - Global Maintenance Banner synced with /api/v1/maintenance/status & 503 guard
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Power, X, Clock } from 'lucide-react';
import { getPlatformSettings, PlatformSettings } from '@/lib/platformSettings';
import { getPublicMaintenanceStatusApi, PlatformMaintenanceConfig } from '@/lib/api/maintenance';
import { useTranslation } from './LanguageContext';

interface BannerState {
  active: boolean;
  status: string;
  message: string;
  startsAt?: string | null;
  endsAt?: string | null;
}

function mapConfigToBanner(config: PlatformMaintenanceConfig): BannerState | null {
  if (!config.enabled || (config.status !== 'active' && config.status !== 'scheduled')) {
    return null;
  }

  return {
    active: true,
    status: config.status,
    message: config.message || 'Scheduled platform maintenance is in progress.',
    startsAt: config.starts_at,
    endsAt: config.ends_at,
  };
}

export function GlobalMaintenanceBanner() {
  const { translateText } = useTranslation();
  const [banner, setBanner] = useState<BannerState | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadBackendStatus = async () => {
      try {
        const res = await getPublicMaintenanceStatusApi();
        if (mounted && res?.data) {
          setBanner(mapConfigToBanner(res.data));
          return;
        }
      } catch {
        // Fall back to local platform settings if backend status endpoint is unreachable
      }

      if (mounted) {
        const local = getPlatformSettings();
        if (local.isMaintenanceMode) {
          setBanner({
            active: true,
            status: 'active',
            message: local.maintenanceMessage,
            startsAt: local.maintenanceStartAt || null,
            endsAt: local.maintenanceEndAt || null,
          });
        }
      }
    };

    loadBackendStatus();

    const handleMaintenanceUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<PlatformMaintenanceConfig>;
      if (customEvent.detail) {
        setBanner(mapConfigToBanner(customEvent.detail));
        setDismissed(false);
      }
    };

    const handle503Maintenance = (e: Event) => {
      const detail = (e as CustomEvent<{ message?: string; starts_at?: string | null; ends_at?: string | null }>).detail;
      setBanner({
        active: true,
        status: 'active',
        message: detail?.message || 'The platform is undergoing maintenance. Please try again later.',
        startsAt: detail?.starts_at ?? null,
        endsAt: detail?.ends_at ?? null,
      });
      setDismissed(false);
    };

    const handleLocalUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<PlatformSettings>;
      if (customEvent.detail) {
        if (customEvent.detail.isMaintenanceMode) {
          setBanner({
            active: true,
            status: 'active',
            message: customEvent.detail.maintenanceMessage,
            startsAt: customEvent.detail.maintenanceStartAt || null,
            endsAt: customEvent.detail.maintenanceEndAt || null,
          });
          setDismissed(false);
        }
      }
    };

    window.addEventListener('cb_maintenance_updated', handleMaintenanceUpdated);
    window.addEventListener('cb_maintenance_503', handle503Maintenance);
    window.addEventListener('cb_platform_settings_updated', handleLocalUpdate);

    return () => {
      mounted = false;
      window.removeEventListener('cb_maintenance_updated', handleMaintenanceUpdated);
      window.removeEventListener('cb_maintenance_503', handle503Maintenance);
      window.removeEventListener('cb_platform_settings_updated', handleLocalUpdate);
    };
  }, []);

  if (!banner || !banner.active || dismissed) {
    return null;
  }

  const isScheduled = banner.status === 'scheduled';

  return (
    <div
      className={`relative z-50 ${
        isScheduled ? 'bg-amber-600' : 'bg-rose-600'
      } text-white px-4 py-2.5 text-xs font-semibold shadow-md flex items-center justify-between gap-3`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-5 h-5 rounded-md bg-white/20 flex items-center justify-center shrink-0">
          {isScheduled ? (
            <Clock className="w-3.5 h-3.5 text-white" />
          ) : (
            <Power className="w-3.5 h-3.5 text-white animate-pulse" />
          )}
        </div>
        <p className="truncate">
          <strong className="font-black uppercase tracking-wider mr-2">
            {isScheduled ? translateText('Scheduled Maintenance:') : translateText('System Maintenance Active:')}
          </strong>
          <span>{banner.message}</span>
          {banner.endsAt && (
            <span className="ml-2 opacity-90">
              ({translateText('Expected completion:')} {new Date(banner.endsAt).toLocaleString()})
            </span>
          )}
        </p>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="p-1 rounded-md hover:bg-white/20 transition-colors cursor-pointer shrink-0"
        title={translateText('Dismiss notice')}
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
