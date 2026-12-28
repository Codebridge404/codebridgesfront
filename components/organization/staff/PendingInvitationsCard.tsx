/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 2 Wave 2A — Organization Hub UI Redesign
 */

'use client';

import React, { useEffect, useState } from 'react';
import { Mail, Send, Trash2, Clock, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { getInvitationsApi, resendInvitationApi, revokeInvitationApi } from '@/lib/api/auth';
import { useToast, useTranslation } from '@/components/common';

interface InvitationItem {
  id: number;
  email: string;
  role?: string;
  role_record?: { name?: string; slug?: string } | null;
  outlet?: { name?: string } | null;
  invited_by?: { name?: string } | null;
  expires_at?: string | null;
  accepted_at?: string | null;
  created_at?: string | null;
}

export function PendingInvitationsCard() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [invitations, setInvitations] = useState<InvitationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadInvitations = async () => {
    try {
      setLoading(true);
      const res = await getInvitationsApi({ status: 'pending' });
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setInvitations(list);
    } catch (err: any) {
      console.warn('Could not load invitations:', err);
      setInvitations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvitations();
  }, []);

  const handleResend = async (inv: InvitationItem) => {
    try {
      setBusyId(inv.id);
      await resendInvitationApi(inv.id);
      toast.success(`${translateText('Invitation email resent to')} ${inv.email}.`);
      await loadInvitations();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to resend invitation.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleRevoke = async (inv: InvitationItem) => {
    try {
      setBusyId(inv.id);
      await revokeInvitationApi(inv.id);
      toast.success(`${translateText('Invitation for')} ${inv.email} ${translateText('revoked.')}`);
      setInvitations((prev) => prev.filter((item) => item.id !== inv.id));
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to revoke invitation.'));
    } finally {
      setBusyId(null);
    }
  };

  if (!loading && invitations.length === 0) {
    return null;
  }

  return (
    <div className="relative overflow-hidden bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none p-5 space-y-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-12 w-48 h-48 rounded-full bg-[radial-gradient(circle,rgba(217,119,6,0.09)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(245,158,11,0.12)_0%,transparent_70%)]"
      />

      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm shadow-amber-500/20 flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 truncate">
              {translateText('Pending Staff Invitations')} ({invitations.length})
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
              {translateText(
                'Track unaccepted workspace invites, resend onboarding links, or revoke expired tokens.'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadInvitations}
          disabled={loading}
          className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
          title={translateText('Refresh invitations')}
        >
          <RefreshCw
            className={`w-4 h-4 ${loading ? 'animate-spin text-brand dark:text-blue-400' : ''}`}
          />
        </button>
      </div>

      <div className="relative divide-y divide-slate-100 dark:divide-slate-800/80">
        {invitations.map((inv) => {
          const isExpired = inv.expires_at ? new Date(inv.expires_at) < new Date() : false;
          const roleLabel = inv.role_record?.name || inv.role || translateText('Staff');
          return (
            <div
              key={inv.id}
              className="py-3 px-2 -mx-2 rounded-xl hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-slate-900 dark:text-slate-100 truncate">
                    {inv.email}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80">
                    {roleLabel}
                  </span>
                  {inv.accepted_at ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30">
                      <CheckCircle2 className="w-3 h-3" /> {translateText('Accepted')}
                    </span>
                  ) : isExpired ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-500/30">
                      <XCircle className="w-3 h-3" /> {translateText('Expired')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/30">
                      <Clock className="w-3 h-3" /> {translateText('Pending')}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {inv.outlet?.name ? `${translateText('Outlet')}: ${inv.outlet.name} · ` : ''}
                  {inv.expires_at
                    ? `${translateText('Expires')} ${new Date(inv.expires_at).toLocaleDateString()}`
                    : ''}
                </p>
              </div>

              {!inv.accepted_at && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === inv.id}
                    onClick={() => handleResend(inv)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand/10 dark:bg-brand/20 hover:bg-brand/20 dark:hover:bg-brand/30 text-brand dark:text-blue-400 font-bold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3 h-3" />
                    <span>{translateText('Resend')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === inv.id}
                    onClick={() => handleRevoke(inv)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 font-bold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{translateText('Revoke')}</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
