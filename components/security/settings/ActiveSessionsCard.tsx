/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Super Admin Profile UI Redesign
 */

'use client';

import React, { useState } from 'react';
import {
  Laptop,
  RefreshCw,
  LogOut,
  Smartphone,
  Monitor,
  Trash2,
  Globe,
  Clock,
  ShieldCheck,
  MapPin,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useTranslation } from '@/components/common/LanguageContext';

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

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const currentDevice = sessions.find((s) => Boolean(s.is_current));
  const otherDevices = sessions.filter((s) => !s.is_current);
  const hasIdentifiedCurrentSession = Boolean(
    currentDevice &&
      (!Array.isArray(currentDevice.sessions) ||
        currentDevice.sessions.length === 0 ||
        currentDevice.sessions.some((child: any) => Boolean(child.is_current)))
  );

  const renderDeviceCard = (s: any, isCurrentSection: boolean) => {
    const isMobile =
      s.device_type === 'mobile' ||
      s.device_name?.includes('iPhone') ||
      s.device_name?.includes('Android') ||
      s.device_name?.includes('Mobile');

    const nestedSessions = Array.isArray(s.sessions) ? s.sessions : [];
    const activeNested = nestedSessions.filter((child: any) => child.is_active !== false && !child.revoked_at);
    const displaySessions = activeNested.length > 0 ? activeNested : nestedSessions;
    const isExpanded = Boolean(expandedIds[String(s.id)]);
    const latestIp = s.last_ip_address || s.last_ip || s.ip_address || null;
    const browserOs = [s.browser, s.platform].filter(Boolean).join(' • ');

    return (
      <div
        key={s.id}
        className={`rounded-2xl border transition-colors ${
          isCurrentSection
            ? 'bg-emerald-50/50 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-500/25'
            : 'bg-slate-50/70 dark:bg-slate-900/50 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
        }`}
      >
        <div className="p-3.5 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center border shadow-xs shrink-0 ${
                isMobile
                  ? 'bg-amber-500/10 dark:bg-amber-500/15 border-amber-200/60 dark:border-amber-500/25 text-amber-600 dark:text-amber-400'
                  : 'bg-blue-500/10 dark:bg-blue-500/15 border-blue-200/60 dark:border-blue-500/25 text-blue-600 dark:text-blue-400'
              }`}
            >
              {isMobile ? <Smartphone className="w-4 h-4" /> : <Monitor className="w-4 h-4" />}
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-black text-slate-900 dark:text-slate-100">
                  {s.device_name || translateText('Web Browser Session')}
                </p>
                {s.is_current && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 dark:border-emerald-500/30 text-[10px] font-extrabold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    {translateText('Current Device')}
                  </span>
                )}
                {displaySessions.length > 1 && (
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[10px] font-bold">
                    {displaySessions.length} {translateText('sessions')}
                  </span>
                )}
              </div>

              {browserOs && (
                <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">{browserOs}</p>
              )}

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {latestIp && (
                  <span className="flex items-center gap-1 font-mono text-[10px]">
                    <Globe className="w-3 h-3 text-slate-400 dark:text-slate-500" /> {latestIp}
                  </span>
                )}
                {s.location && (
                  <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300 font-semibold">
                    <MapPin className="w-3 h-3 text-brand" /> {s.location}
                  </span>
                )}
                {(s.last_seen_at || s.last_used_at) && (
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                    {new Date(s.last_seen_at || s.last_used_at).toLocaleString()}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {displaySessions.length > 0 && (
              <button
                type="button"
                onClick={() => toggleExpand(String(s.id))}
                className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>{isExpanded ? translateText('Hide') : translateText('Sessions')}</span>
                {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            )}

            {!s.is_current ? (
              <button
                type="button"
                onClick={() => onRevokeSession(s.id)}
                className="p-2 rounded-xl bg-white dark:bg-slate-900/60 hover:bg-rose-50 dark:hover:bg-rose-500/15 text-slate-400 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 border border-slate-200/80 dark:border-slate-700/80 transition-all cursor-pointer shadow-xs active:scale-95"
                title={translateText('Terminate all sessions on this device')}
              >
                <Trash2 className="w-4 h-4" />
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
            {displaySessions.map((child: any) => (
              <div
                key={child.id}
                className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 text-[11px]"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                      {child.ip_address || latestIp || '—'}
                    </span>
                    {child.login_ip && child.login_ip !== child.ip_address && (
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                        ({translateText('Login IP')}: {child.login_ip})
                      </span>
                    )}
                    {child.is_current && (
                      <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                        {translateText('Current session')}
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

                {!child.is_current && (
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
            ))}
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
              {translateText('Cryptographically signed tokens and active browser/device connections to your account')}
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
                : translateText('Terminate all other sessions')
            }
            className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500 text-rose-600 dark:text-rose-400 hover:text-white border border-rose-200/80 dark:border-rose-500/25 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{translateText('Terminate all other sessions')}</span>
          </button>
        </div>
      </div>

      {loadingSessions ? (
        <div className="py-12 text-center text-xs text-slate-400 dark:text-slate-500 font-bold flex flex-col items-center gap-2">
          <RefreshCw className="w-5 h-5 animate-spin text-brand" />
          <span>{translateText('Auditing active device sessions...')}</span>
        </div>
      ) : sessions.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-400 dark:text-slate-500 font-semibold bg-slate-50/70 dark:bg-slate-900/50 rounded-2xl border border-slate-200/80 dark:border-slate-800">
          {translateText('No other active device sessions found.')}
        </div>
      ) : (
        <div className="space-y-5">
          {currentDevice && (
            <div className="space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
                {translateText('This device')}
              </p>
              {renderDeviceCard(currentDevice, true)}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
              {translateText('Other active sessions')}
            </p>
            {otherDevices.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400 dark:text-slate-500 font-semibold bg-slate-50/70 dark:bg-slate-900/50 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                {translateText('No other active sessions.')}
              </div>
            ) : (
              <div className="space-y-2.5">
                {otherDevices.map((d) => renderDeviceCard(d, false))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
