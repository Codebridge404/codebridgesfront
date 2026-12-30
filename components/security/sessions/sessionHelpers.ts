import type { UserSessionItem } from '@/lib/api/sessions';

export interface DeviceSessionGroup {
  key: string;
  userId: number;
  userName: string;
  userEmail: string;
  tenantName: string | null;
  deviceUuid: string | null;
  userDeviceId: number | null;
  deviceName: string;
  osLabel: string;
  osFamily: string;
  browser: string | null;
  clientName: string | null;
  latestIp: string | null;
  loginIp: string | null;
  location: string | null;
  locationSource: string | null;
  activeCount: number;
  hasDuplicateActiveSessions: boolean;
  items: UserSessionItem[];
}

/**
 * Convert backend device/OS/UA metadata into a clean, human-readable device name.
 * Never returns raw Mozilla/5.0 User-Agent strings.
 */
export function formatReadableDeviceName(input: {
  device_name?: string | null;
  platform?: string | null;
  os_family?: string | null;
  device_type?: string | null;
  user_agent?: string | null;
}): string {
  const rawName = (input.device_name || '').trim();
  const isRawUa = /mozilla\/|applewebkit|gecko|khtml|chrome\/|safari\//i.test(rawName);
  const osFamily = normalizeOsFamily(input.os_family, input.platform, input.user_agent);
  const ua = (input.user_agent || '').toLowerCase();
  const type = (input.device_type || '').toLowerCase();

  if (rawName && !isRawUa && rawName.toLowerCase() !== 'web client' && rawName.toLowerCase() !== 'unknown') {
    if (/^windows pc$/i.test(rawName)) return 'Windows Desktop';
    if (/^linux pc$/i.test(rawName)) return 'Linux Desktop';
    if (/^android device$/i.test(rawName)) {
      return type === 'tablet' || ua.includes('tablet') ? 'Android Tablet' : 'Android Phone';
    }
    return rawName;
  }

  if (osFamily === 'ios') {
    return ua.includes('ipad') || type === 'tablet' ? 'iPad' : 'iPhone';
  }
  if (osFamily === 'android') {
    return type === 'tablet' || (ua.includes('android') && !ua.includes('mobile')) ? 'Android Tablet' : 'Android Phone';
  }
  if (osFamily === 'macos') return 'Mac Desktop';
  if (osFamily === 'windows') return 'Windows Desktop';
  if (osFamily === 'linux' || osFamily === 'chromeos') return 'Linux Desktop';

  return 'Unknown Device';
}

export function normalizeOsFamily(
  osFamily?: string | null,
  platform?: string | null,
  userAgent?: string | null
): 'macos' | 'windows' | 'linux' | 'ios' | 'android' | 'chromeos' | 'unknown' {
  const direct = (osFamily || '').toLowerCase().trim();
  if (['macos', 'windows', 'linux', 'ios', 'android', 'chromeos'].includes(direct)) {
    return direct as 'macos' | 'windows' | 'linux' | 'ios' | 'android' | 'chromeos';
  }

  const combined = `${platform || ''} ${userAgent || ''}`.toLowerCase();
  if (combined.includes('iphone') || combined.includes('ipad') || combined.includes('ipod') || combined.includes('ios')) {
    return 'ios';
  }
  if (combined.includes('android')) return 'android';
  if (combined.includes('macintosh') || combined.includes('mac os') || combined.includes('macos')) return 'macos';
  if (combined.includes('windows')) return 'windows';
  if (combined.includes('cros') || combined.includes('chromeos')) return 'chromeos';
  if (combined.includes('linux')) return 'linux';

  return 'unknown';
}

export function formatOsLabel(
  osFamily?: string | null,
  platform?: string | null,
  userAgent?: string | null
): string {
  if (platform && platform.trim() && platform.toLowerCase() !== 'unknown os') {
    return platform.trim();
  }
  const fam = normalizeOsFamily(osFamily, platform, userAgent);
  switch (fam) {
    case 'macos':
      return 'macOS';
    case 'windows':
      return 'Windows';
    case 'linux':
      return 'Linux';
    case 'ios':
      return 'iOS';
    case 'android':
      return 'Android';
    case 'chromeos':
      return 'ChromeOS';
    default:
      return 'Unknown OS';
  }
}

export function formatLocationSource(source?: string | null): {
  type: 'gps' | 'ip' | 'unknown';
  label: string;
  description: string;
} {
  const normalized = (source || '').toLowerCase().trim();
  if (normalized === 'gps') {
    return {
      type: 'gps',
      label: 'GPS',
      description: 'Consent-based device location',
    };
  }
  if (normalized === 'proxy' || normalized === 'proxy_ip' || normalized === 'ip' || normalized === 'ip_geo' || normalized === 'geoip') {
    return {
      type: 'ip',
      label: 'IP',
      description: 'Approximate IP-based location',
    };
  }
  return {
    type: 'unknown',
    label: 'Unknown',
    description: 'Location unavailable',
  };
}

export function getLatestIp(session: { last_ip_address?: string | null; last_ip?: string | null; ip_address?: string | null }): string {
  return session.last_ip_address || session.last_ip || session.ip_address || '—';
}

export function getLoginIp(session: { login_ip_address?: string | null; login_ip?: string | null; ip_address?: string | null }): string {
  return session.login_ip_address || session.login_ip || session.ip_address || '—';
}

/**
 * Group sessions strictly by verified backend identity:
 * (user_id, verified device_uuid / user_device_id, api_client_id).
 * Never groups by IP address, device name, browser, or User-Agent alone.
 */
export function groupSessionsByVerifiedDevice(sessions: UserSessionItem[]): DeviceSessionGroup[] {
  const map = new Map<string, DeviceSessionGroup>();

  for (const s of sessions) {
    const deviceKey = s.device_uuid
      ? `duuid:${s.device_uuid}`
      : s.user_device_id
        ? `did:${s.user_device_id}`
        : `sid:${s.uuid || s.id}`;
    const clientKey = s.api_client_id ? `client:${s.api_client_id}` : 'client:default';
    const key = `u:${s.user_id}|${deviceKey}|${clientKey}`;

    let group = map.get(key);
    if (!group) {
      group = {
        key,
        userId: s.user_id,
        userName: s.user_name || `User #${s.user_id}`,
        userEmail: s.user_email || '',
        tenantName: s.tenant_name || null,
        deviceUuid: s.device_uuid || null,
        userDeviceId: s.user_device_id || null,
        deviceName: formatReadableDeviceName(s),
        osLabel: formatOsLabel(s.os_family, s.platform, s.user_agent),
        osFamily: normalizeOsFamily(s.os_family, s.platform, s.user_agent),
        browser: s.browser || null,
        clientName: s.client_name || null,
        latestIp: getLatestIp(s),
        loginIp: getLoginIp(s),
        location: s.location || null,
        locationSource: s.location_source || null,
        activeCount: 0,
        hasDuplicateActiveSessions: false,
        items: [],
      };
      map.set(key, group);
    }

    group.items.push(s);
    if (s.status === 'active' || s.is_active) {
      group.activeCount += 1;
    }
    group.hasDuplicateActiveSessions = group.activeCount > 1;
  }

  return Array.from(map.values());
}
