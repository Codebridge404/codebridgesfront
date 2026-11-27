/**
 * Author: Antigravity Team
 * Date: 2026-11-26
 * Task: BD-0172 - Browser Geolocation Sync for Detailed Session Area Tracking
 */
'use client';

import { apiFetch, getAuthToken } from './api/client';

const GEO_SYNC_KEY = 'cb_session_geo_synced';

export function syncBrowserSessionLocation(force = false): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
  if (!getAuthToken() || !navigator.geolocation) return;

  try {
    if (!force && sessionStorage.getItem(GEO_SYNC_KEY)) {
      return;
    }
  } catch {
    // ignore sessionStorage errors
  }

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        await apiFetch('/auth/sessions/location', {
          method: 'PATCH',
          body: JSON.stringify({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          }),
        });
        sessionStorage.setItem(GEO_SYNC_KEY, String(Date.now()));
      } catch {
        // best-effort sync; do not interrupt user flow
      }
    },
    () => {
      // User denied or location unavailable; backend IP/proxy fallback remains active
    },
    {
      enableHighAccuracy: false,
      timeout: 5000,
      maximumAge: 300000,
    }
  );
}
