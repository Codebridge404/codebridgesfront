/**
 * Author: Antigravity Team
 * Date: 2026-12-30
 * Task: Super Admin Profile Active Devices & Login Upgrade
 */

'use client';

import React, { useState } from 'react';
import {
  Laptop,
  RefreshCw,
  LogOut,
  Smartphone,
  Monitor,
  Tablet,
  Trash2,
  Globe,
  Clock,
  ShieldCheck,
  MapPin,
  ChevronDown,
  ChevronUp,
  Eye,
  History,
  AlertTriangle,
} from 'lucide-react';
import { useTranslation } from '@/components/common/LanguageContext';
import type { UserSessionItem } from '@/lib/api/sessions';
import { IpAddressHistoryDialog } from '@/components/security/sessions/IpAddressHistoryDialog';
import { SessionDetailsDialog } from '@/components/security/sessions/SessionDetailsDialog';
import {
  formatLocationSource,
  formatOsLabel,
  formatReadableDeviceName,
  getLatestIp,
  getLoginIp,
} from '@/components/security/sessions/sessionHelpers';

interface ActiveSessionsCardProps {
  sessions: any[];
  loadingSessions: boolean;
  onRefresh: () => void;
  onLogoutAllOther: () => void;
  onRevokeSession: (id: string | number) => void;
}

export const ActiveSessionsCard: React.FC<ActiveSessionsCardProps> = ({
  sessions,
  loadingSessions,
  onRefresh,
  onLogoutAllOther,
  onRevokeSession,
}) => {
  const { translateText } = useTranslation();
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [detailsSession, setDetailsSession] = useState<UserSessionItem | null>(null);
  const [historyTarget, setHistoryTarget] = useState<{ id: string | number; label: string } | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Current device is determined strictly via backend-verified is_current flag (never IP comparison)
  const currentDevice = sessions.find((s) => Boolean(s.is_current));
  const otherDevices = sessions.filter((s) => !s.is_current);
  const hasIdentifiedCurrentSession = Boolean(
    currentDevice &&
      (!Array.isArray(currentDevice.sessions) ||
        currentDevice.sessions.length === 0 ||
        currentDevice.sessions.some((child: any) => Boolean(child.is_current)))
  );

  const buildInspectableSession = (device: any, child?: any): UserSessionItem => {
    const primary = child || (Array.isArray(device.sessions) && device.sessions[0]) || {};
    return {
      id: Number(primary.id) || 0,
      uuid: String(primary.uuid || primary.id || device.id),
      session_uuid: String(primary.uuid || primary.id || device.id),
      user_id: Number(device.user_id || 0),
      user_email: device.account_email || null,
      device_uuid: device.device_uuid || String(device.id),
      device_name: device.device_name || device.name || null,
      platform: device.platform || null,
      os_family: device.os_family || null,
      browser: device.browser || null,
      client_name: device.client_name || primary.client_name || 'CodeBridge Web App',
      client_type: device.client_type || primary.client_type || 'web',
      login_ip: primary.login_ip || device.login_ip || getLoginIp(device),
      login_ip_address: primary.login_ip_address || primary.login_ip || getLoginIp(device),
      ip_address: primary.ip_address || getLatestIp(device),
      last_ip_address: primary.last_ip_address || primary.ip_address || getLatestIp(device),
      last_ip_changed_at: primary.last_ip_changed_at || device.last_ip_changed_at || null,
      location: device.location || primary.location || null,
      location_source: device.location_source || primary.location_source || null,
      user_agent: device.user_agent || primary.user_agent || '',
      status: primary.status || (device.is_active === false ? 'revoked' : 'active'),
      is_active: primary.is_active ?? device.is_active ?? true,
      token_rotation_count: primary.token_rotation_count ?? 0,
      expires_at: primary.expires_at || device.expires_at || null,
      revoked_at: primary.revoked_at || null,
      last_seen_at: primary.last_seen_at || device.last_seen_at || device.last_used_at || null,
      created_at: primary.created_at || device.created_at || new Date().toISOString(),
    };
  };

  const renderDeviceCard = (s: any, isCurrentSection: boolean) => {
    const readableName = formatReadableDeviceName(s);
    const osLabel = formatOsLabel(s.os_family, s.platform, s.user_agent);
    const isTablet = s.device_type === 'tablet' || readableName === 'iPad' || readableName === 'Android Tablet';
    const isMobile =
      !isTablet &&
      (s.device_type === 'mobile' || readableName === 'iPhone' || readableName === 'Android Phone');

    const nestedSessions = Array.isArray(s.sessions) ? s.sessions : [];
    const activeNested = nestedSessions.filter((child: any) => child.is_active !== false && !child.revoked_at);
    const displaySessions = activeNested.length > 0 ? activeNested : nestedSessions;
    const primarySession = activeNested[0] || nestedSessions[0] || null;
    const isExpanded = Boolean(expandedIds[String(s.id)]);
    const latestIp = getLatestIp(primarySession || s);
    const loginIp = getLoginIp(primarySession || s);
    const locSource = formatLocationSource(s.location_source || primarySession?.location_source);
    const activeCount = typeof s.active_sessions_count === 'number' ? s.active_sessions_count : activeNested.length || 1;
    const hasDuplicateActive = activeCount > 1;
    const browserOs = [osLabel, s.browser].filter(Boolean).join(' • ');
    const sessionIdForHistory = primarySession?.uuid || primarySession?.id || s.id;

    return (
      <div
        key={String(s.device_uuid || s.id)}
        className={`rounded-2xl border transition-colors ${
          isCurrentSection
            ? 'bg-emerald-50/50 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-500/25'
            : 'bg-slate-50/70 dark:bg-slate-900/50 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
        }`}
      >
        <div className="p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center border shadow-xs shrink-0 ${
                isMobile
                  ? 'bg-amber-500/10 dark:bg-amber-500/15 border-amber-200/60 dark:border-amber-500/25 text-amber-600 dark:text-amber-400'
                  : isTablet
                    ? 'bg-purple-500/10 dark:bg-purple-500/15 border-purple-200/60 dark:border-purple-500/25 text-purple-600 dark:text-purple-400'
                    : 'bg-blue-500/10 dark:bg-blue-500/15 border-blue-200/60 dark:border-blue-500/25 text-blue-600 dark:text-blue-400'
              }`}
            >
              {isMobile ? (
                <Smartphone className="w-4 h-4" />
              ) : isTablet ? (
                <Tablet className="w-4 h-4" />
              ) : (
                <Monitor className="w-4 h-4" />
              )}
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-black text-slate-900 dark:text-slate-100">{readableName}</p>
                {s.is_current && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 dark:border-emerald-500/30 text-[10px] font-extrabold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    {translateText('Current Device')}
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[10px] font-bold">
                  {activeCount} {translateText(activeCount === 1 ? 'active session' : 'active sessions')}
                </span>
                {hasDuplicateActive && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 text-[10px] font-bold">
                    <AlertTriangle className="w-3 h-3" />
                    {translateText('Duplicate Active Sessions')}
                  </span>
                )}
              </div>

              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                {[browserOs, s.client_name].filter(Boolean).join(' • ')}
              </p>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                <span className="flex items-center gap-1 font-mono text-[10px] text-slate-800 dark:text-slate-200 font-bold">
                  <Globe className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                  {translateText('Latest IP')}: {latestIp}
                </span>
                {loginIp && loginIp !== '—' && loginIp !== latestIp && (
                  <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    {translateText('Login IP')}: {loginIp}
                  </span>
                )}
                <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300 font-semibold">
                  <MapPin className="w-3 h-3 text-brand" />
                  {s.location || translateText('Unknown')}
                  <span
                    title={translateText(locSource.description)}
                    className={`ml-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold border ${
                      locSource.type === 'gps'
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200'
                        : locSource.type === 'ip'
                          ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-200'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {locSource.label}
                  </span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500 dark:text-slate-400">
                {s.created_at && (
                  <span>
                    {translateText('First login')}: {new Date(s.created_at).toLocaleDateString()}
                  </span>
                )}
                {(s.last_seen_at || s.last_used_at) && (
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    {translateText('Last active')}: {new Date(s.last_seen_at || s.last_used_at).toLocaleString()}
                  </span>
                )}
                {primarySession?.expires_at && (
                  <span>
                    {translateText('Expires')}: {new Date(primarySession.expires_at).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setDetailsSession(buildInspectableSession(s))}
              className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
              title={translateText('View Device Details')}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{translateText('Details')}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setHistoryTarget({
                  id: sessionIdForHistory,
                  label: `${readableName} (${latestIp})`,
                })
              }
              className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900/60 hover:bg-blue-50 dark:hover:bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
              title={translateText('View IP History')}
            >
              <History className="w-3.5 h-3.5" />
              <span>{translateText('IP History')}</span>
            </button>

            {nestedSessions.length > 0 && (
              <button
                type="button"
                onClick={() => toggleExpand(String(s.id))}
                className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>{isExpanded ? translateText('Hide') : translateText('Login History')}</span>
                {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            )}

            {!s.is_current ? (
              <button
                type="button"
                onClick={() => onRevokeSession(s.id)}
                className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900/60 hover:bg-rose-50 dark:hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer shadow-xs active:scale-95"
                title={translateText('Sign Out Device')}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{translateText('Sign Out')}</span>
              </button>
            ) : (
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1 px-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> {translateText('Active')}
              </span>
            )}
          </div>
        </div>

        {isExpanded && displaySessions.length > 0 && (
          <div className="border-t border-slate-200/60 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 px-3.5 py-2.5 space-y-2 rounded-b-2xl">
            {nestedSessions.map((child: any) => {
              const childLatestIp = getLatestIp(child);
              const childLoginIp = getLoginIp(child);
              return (
                <div
                  key={String(child.uuid || child.id)}
                  className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 text-[11px]"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                        {translateText('Latest IP')}: {childLatestIp}
                      </span>
                      {childLoginIp && childLoginIp !== '—' && childLoginIp !== childLatestIp && (
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                          ({translateText('Login IP')}: {childLoginIp})
                        </span>
                      )}
                      {child.is_current && (
                        <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                          {translateText('Current session')}
                        </span>
                      )}
                      {child.status && child.status !== 'active' && (
                        <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold text-[10px] uppercase">
                          {child.status}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      {child.last_seen_at
                        ? `${translateText('Last activity')}: ${new Date(child.last_seen_at).toLocaleString()}`
                        : child.created_at
                          ? `${translateText('Started')}: ${new Date(child.created_at).toLocaleString()}`
                          : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDetailsSession(buildInspectableSession(s, child))}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-brand hover:bg-brand/10 transition-colors cursor-pointer"
                      title={translateText('Session Details')}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    {!child.is_current && child.is_active !== false && !child.revoked_at && (
                      <button
                        type="button"
                        onClick={() => onRevokeSession(child.id)}
                        className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
                        title={translateText('Terminate this session')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/60 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-500/10 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-500/20 dark:border-blue-500/30 shadow-xs shrink-0">
            <Laptop className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-black text-slate-900 dark:text-slate-100">
                {translateText('Active Devices & Login Sessions')}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-300 border border-blue-200 dark:border-blue-500/25 text-[10px] font-bold">
                {sessions.length} {translateText(sessions.length === 1 ? 'Device' : 'Devices')}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              {translateText('Verified devices, latest IP tracking, and active sessions for your account')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loadingSessions}
            className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-all border border-slate-200/80 dark:border-slate-700/80 shadow-xs cursor-pointer disabled:opacity-50 active:scale-95"
            title={translateText('Refresh active sessions')}
          >
            <RefreshCw className={`w-4 h-4 ${loadingSessions ? 'animate-spin text-brand' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onLogoutAllOther}
            disabled={!hasIdentifiedCurrentSession || otherDevices.length === 0}
            title={
              !hasIdentifiedCurrentSession
                ? translateText('Current session could not be identified')
                : translateText('Sign Out All Other Devices')
            }
            className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500 text-rose-600 dark:text-rose-400 hover:text-white border border-rose-200/80 dark:border-rose-500/25 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{translateText('Sign Out All Other Devices')}</span>
          </button>
        </div>
      </div>

      {loadingSessions && sessions.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400 font-semibold">
          {translateText('Loading active devices...')}
        </div>
      ) : sessions.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400 font-semibold">
          {translateText('No active devices found.')}
        </div>
      ) : (
        <div className="space-y-4">
          {currentDevice && (
            <div className="space-y-2">
              <p className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                {translateText('This Device')}
              </p>
              {renderDeviceCard(currentDevice, true)}
            </div>
          )}

          {otherDevices.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {translateText('Other Devices')} ({otherDevices.length})
              </p>
              <div className="space-y-2.5">{otherDevices.map((d) => renderDeviceCard(d, false))}</div>
            </div>
          )}
        </div>
      )}

      <SessionDetailsDialog
        session={detailsSession}
        onClose={() => setDetailsSession(null)}
        onOpenIpHistory={(sess) => {
          setDetailsSession(null);
          setHistoryTarget({
            id: sess.session_uuid || sess.uuid,
            label: `${formatReadableDeviceName(sess)} (${getLatestIp(sess)})`,
          });
        }}
      />

      <IpAddressHistoryDialog
        open={Boolean(historyTarget)}
        sessionId={historyTarget?.id ?? null}
        sessionLabel={historyTarget?.label}
        onClose={() => setHistoryTarget(null)}
      />
    </div>
  );
};
