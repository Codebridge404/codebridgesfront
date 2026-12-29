/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React, { useState } from 'react';
import { Calendar, Check, X } from 'lucide-react';
import { useTranslation, useToast } from '@/components/common';

interface LeaveRequest {
  id: string;
  name: string;
  department: string;
  type: 'Annual Leave' | 'Sick Leave' | 'Emergency Leave';
  dates: string;
  days: number;
}

export function LeaveRequestsCard() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [requests, setRequests] = useState<LeaveRequest[]>([]);

  const handleAction = (id: string, action: 'approved' | 'rejected') => {
    setRequests((prev) => prev.filter((r) => r.id !== id));
    toast.success(
      action === 'approved'
        ? translateText('Leave request approved successfully.')
        : translateText('Leave request rejected successfully.')
    );
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-3 relative">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
            {translateText('Leave Management')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText('Employee vacation requests, sick notes, and manager approvals')}
          </p>
        </div>
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
          {requests.length} {translateText('Pending')}
        </span>
      </div>

      {requests.length === 0 ? (
        <div className="py-8 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 space-y-1">
          <p>{translateText('No pending leave requests requiring review.')}</p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            {translateText('All employee vacation & sick leaves are settled.')}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {requests.map((r) => (
            <div
              key={r.id}
              className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-xs text-slate-900 dark:text-slate-100 truncate">
                    {r.name}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-extrabold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {translateText(r.type)} ({r.days}d)
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  {r.department}
                </p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                  <span>{r.dates}</span>
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => handleAction(r.id, 'approved')}
                  className="p-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors cursor-pointer"
                  title={translateText('Approve Leave')}
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleAction(r.id, 'rejected')}
                  className="p-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors cursor-pointer"
                  title={translateText('Decline Leave')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
