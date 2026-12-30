'use client';

import React, { useEffect } from 'react';
import {
  X,
  User,
  Building2,
  Laptop,
  Globe,
  MapPin,
  Clock,
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  History,
} from 'lucide-react';
import type { UserSessionItem } from '@/lib/api/sessions';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';
import {
  formatLocationSource,
  formatOsLabel,
  formatReadableDeviceName,
  getLatestIp,
  getLoginIp,
} from './sessionHelpers';

export interface SessionDetailsDialogProps {
  session: UserSessionItem | null;
  onClose: () => void;
  onOpenIpHistory?: (session: UserSessionItem) => void;
}

export const SessionDetailsDialog: React.FC<SessionDetailsDialogProps> = ({
  session,
  onClose,
  onOpenIpHistory,
}) => {
  const { translateText } = useTranslation();

  useEffect(() => {
    if (!session) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session, onClose]);

  if (!session) return null;

  const latestIp = getLatestIp(session);
  const loginIp = getLoginIp(session);
  const readableDevice = formatReadableDeviceName(session);
  const osLabel = formatOsLabel(session.os_family, session.platform, session.user_agent);
  const locSource = formatLocationSource(session.location_source);
  const rotationCount =
    typeof session.token_rotation_count === 'number'
      ? session.token_rotation_count
      : Math.max(0, (session.total_refresh_tokens_issued ?? 1) - 1);

  return (
    <Portal>
      <div
        className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-details-dialog-title"
      >
        <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-brand/10 text-brand border border-brand/20 flex items-center justify-center shrink-0">
                <Laptop className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2
                  id="session-details-dialog-title"
                  className="text-base font-black text-slate-900 dark:text-slate-100 truncate"
                >
                  {translateText('Session Details')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                  {session.session_uuid || session.uuid}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label={translateText('Close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Content (Never displays access tokens, refresh tokens, or cookies) */}
          <div className="flex-1 overflow-auto p-6 space-y-5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* User & Organization */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" /> {translateText('User & Organization')}
                </p>
                <p className="font-bold text-slate-900 dark:text-slate-100">
                  {session.user_name || `${translateText('User')} #${session.user_id}`}
                </p>
                {session.user_email && (
                  <p className="text-slate-600 dark:text-slate-300">{session.user_email}</p>
                )}
                <p className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Building2 className="w-3 h-3" />
                  {session.tenant_name || translateText('Platform Account')}
                </p>
              </div>

              {/* Device & Application */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Laptop className="w-3.5 h-3.5" /> {translateText('Device & Application')}
                </p>
                <p className="font-bold text-slate-900 dark:text-slate-100">{readableDevice}</p>
                <p className="text-slate-600 dark:text-slate-300">
                  {[osLabel, session.browser].filter(Boolean).join(' • ')}
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  {session.client_name || translateText('Web Application')}
                  {session.auth_scope ? ` (${session.auth_scope})` : ''}
                </p>
              </div>

              {/* IP & Location */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" /> {translateText('IP Address & Location')}
                </p>
                <p className="text-slate-900 dark:text-slate-100">
                  <span className="font-semibold text-slate-500">{translateText('Latest IP')}: </span>
                  <span className="font-mono font-bold">{latestIp}</span>
                </p>
                <p className="text-slate-700 dark:text-slate-300">
                  <span className="font-semibold text-slate-500">{translateText('Login IP')}: </span>
                  <span className="font-mono">{loginIp}</span>
                </p>
                {session.last_ip_changed_at && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {translateText('Last IP Change')}: {new Date(session.last_ip_changed_at).toLocaleString()}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <MapPin className="w-3.5 h-3.5 text-brand shrink-0" />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {session.location || translateText('Unknown')}
                  </span>
                  <span
                    title={translateText(locSource.description)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      locSource.type === 'gps'
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200'
                        : locSource.type === 'ip'
                          ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-200'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {locSource.label}
                  </span>
                </div>
              </div>

              {/* Activity, Rotation & Security */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> {translateText('Activity & Security')}
                </p>
                <p className="text-slate-700 dark:text-slate-300">
                  <span className="font-semibold text-slate-500">{translateText('Status')}: </span>
                  <span className="font-bold uppercase">{session.status}</span>
                </p>
                <p className="text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <KeyRound className="w-3 h-3 text-slate-400" />
                  <span className="font-semibold text-slate-500">{translateText('Token Rotations')}: </span>
                  <span className="font-bold">{rotationCount}</span>
                </p>
                <p className="text-slate-600 dark:text-slate-400">
                  {translateText('Created')}: {session.created_at ? new Date(session.created_at).toLocaleString() : '—'}
                </p>
                <p className="text-slate-600 dark:text-slate-400">
                  {translateText('Last Activity')}: {session.last_seen_at ? new Date(session.last_seen_at).toLocaleString() : '—'}
                </p>
                <p className="text-slate-600 dark:text-slate-400">
                  {translateText('Expires')}: {session.expires_at ? new Date(session.expires_at).toLocaleString() : '—'}
                </p>
              </div>
            </div>

            {/* Identifiers */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                {translateText('Verified Identifiers')}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
                <div>
                  <span className="text-slate-500">{translateText('Session UUID')}: </span>
                  <span className="text-slate-900 dark:text-slate-100 break-all">{session.session_uuid || session.uuid}</span>
                </div>
                <div>
                  <span className="text-slate-500">{translateText('Device UUID')}: </span>
                  <span className="text-slate-900 dark:text-slate-100 break-all">{session.device_uuid || '—'}</span>
                </div>
              </div>
            </div>

            {/* Security Risk / Revocation */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 flex items-center gap-2.5">
              {session.revocation_reason ? (
                <>
                  <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0" />
                  <div>
                    <p className="font-bold text-rose-600 dark:text-rose-400">{translateText('Revocation Reason')}</p>
                    <p className="text-slate-600 dark:text-slate-300 font-mono text-[11px]">{session.revocation_reason}</p>
                  </div>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                  <p className="text-slate-600 dark:text-slate-300">
                    {translateText('No active revocation flags on this session. Secrets and tokens are never exposed to the browser.')}
                  </p>
                </>
              )}
            </div>

            {/* Full User Agent (Only inside Session Details dialog) */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 space-y-1">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                {translateText('User-Agent')}
              </p>
              <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300 break-all">
                {session.user_agent || '—'}
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-3.5 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-end gap-2">
            {onOpenIpHistory && (
              <button
                type="button"
                onClick={() => onOpenIpHistory(session)}
                className="px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/25 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                {translateText('View IP History')}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold cursor-pointer"
            >
              {translateText('Close')}
            </button>
          </div>
        </div>
      </div>
    </Portal>
  );
};
