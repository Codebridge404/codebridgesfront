/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Support TicketsTab to match unique.md with Dark Mode & EN/KM
 */

'use client';

import React from 'react';
import { MessageSquare, Clock, AlertCircle } from 'lucide-react';
import { SupportTicket, SupportStats } from './types';
import { useTranslation } from '@/components/common';

interface TicketsTabProps {
  tickets: SupportTicket[];
  stats: SupportStats | null;
  loading: boolean;
  selectedStatus: string;
  onSelectStatus: (st: string) => void;
  onOpenReply: (ticket: SupportTicket) => void;
}

export function TicketsTab({
  tickets,
  stats,
  loading,
  selectedStatus,
  onSelectStatus,
  onOpenReply,
}: TicketsTabProps) {
  const { translateText } = useTranslation();
  return (
    <div className="space-y-4">
      {/* Status Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-50 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>
            {translateText('Active Merchant Inquiries')} ({tickets.length})
          </span>
        </h3>

        <div className="flex items-center gap-1.5 text-xs font-bold overflow-x-auto">
          {[
            { id: 'all', label: 'All', count: stats?.total },
            { id: 'open', label: 'Open', count: stats?.open },
            { id: 'in_progress', label: 'In Progress', count: stats?.in_progress },
            { id: 'resolved', label: 'Resolved', count: stats?.resolved },
          ].map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => onSelectStatus(st.id)}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                selectedStatus === st.id
                  ? 'bg-blue-600 text-white shadow-xs shadow-blue-600/25'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
              }`}
            >
              <span>{translateText(st.label)}</span>
              {st.count !== undefined && (
                <span
                  className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
                    selectedStatus === st.id
                      ? 'bg-white/20 text-white'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {st.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tickets Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
        <table className="w-full text-xs border-collapse">
          <thead className="bg-slate-50/90 dark:bg-slate-900/80 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase font-extrabold text-[10px] tracking-wider">
            <tr>
              <th className="px-4 py-3 text-left">{translateText('Ticket & Inquiry')}</th>
              <th className="px-4 py-3 text-left">{translateText('Tenant Organization')}</th>
              <th className="px-4 py-3 text-left">{translateText('Category')}</th>
              <th className="px-4 py-3 text-left">{translateText('Priority')}</th>
              <th className="px-4 py-3 text-left">{translateText('Status')}</th>
              <th className="px-4 py-3 text-right">{translateText('Action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-medium">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-14 text-center text-slate-500 dark:text-slate-400 font-bold">
                  {translateText('Loading support tickets from cloud database...')}
                </td>
              </tr>
            ) : tickets.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-14 text-center text-slate-400 dark:text-slate-500 font-bold">
                  {translateText('No support tickets found matching the selected criteria.')}
                </td>
              </tr>
            ) : (
              tickets.map((t) => (
                <tr
                  key={t.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/45 transition-colors"
                >
                  <td className="px-4 py-3.5">
                    <p className="font-extrabold text-slate-900 dark:text-slate-50">{t.subject}</p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono mt-0.5">
                      {t.id} · {new Date(t.created_at).toLocaleDateString()}
                    </p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-bold text-slate-800 dark:text-slate-200">{t.tenant_name}</p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500">{t.requester_name}</p>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-600 dark:text-slate-300">
                    {t.category}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        t.priority === 'urgent'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                          : t.priority === 'high'
                            ? 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {translateText(t.priority)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase inline-flex items-center gap-1 ${
                        t.status === 'open'
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                          : t.status === 'in_progress'
                            ? 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                      }`}
                    >
                      {t.status === 'open' ? (
                        <AlertCircle className="w-2.5 h-2.5" />
                      ) : (
                        <Clock className="w-2.5 h-2.5" />
                      )}
                      <span>{translateText(t.status.replace('_', ' '))}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenReply(t)}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-600 text-blue-700 dark:text-blue-300 hover:text-white font-bold text-xs transition-colors cursor-pointer"
                    >
                      {t.response_note ? translateText('View / Update') : translateText('Reply')}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
