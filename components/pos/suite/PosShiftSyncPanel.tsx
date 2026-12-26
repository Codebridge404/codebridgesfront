/**
 * Author: Antigravity Team
 * Date: 2026-12-19
 * Task: POS Frontend Part B - Shift GL Journal & HRM Commission Sync Panel (FE #38, #39)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  RefreshCw,
  Loader2,
  AlertCircle,
  BookOpenCheck,
  UserCheck,
  DollarSign,
  Percent,
  Link2,
} from 'lucide-react';
import { getPosShiftLinksApi, syncPosShiftLinkApi } from '@/lib/api/posSuite';
import { useToast, useTranslation } from '@/components/common';

interface PosShiftLinkRow {
  id?: number;
  shift_id: number;
  cashier_name?: string | null;
  gl_journal_status?: string | null;
  journal_status?: string | null;
  sync_status?: string | null;
  gl_journal_id?: number | string | null;
  journal_id?: number | string | null;
  hrm_attendance_id?: number | string | null;
  attendance_id?: number | string | null;
  total_sales?: number | string | null;
  sales_total?: number | string | null;
  total_tips?: number | string | null;
  tips_total?: number | string | null;
  commission_amount?: number | string | null;
  commission_rate?: number | string | null;
  synced_at?: string | null;
}

interface PosShiftSyncPanelProps {
  activeShiftId?: number | string | null;
}

function getJournalStatusMeta(rawStatus: string | null | undefined) {
  const normalized = String(rawStatus || 'pending').toLowerCase();
  if (normalized === 'posted') {
    return {
      label: 'posted',
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }
  if (normalized === 'skipped') {
    return {
      label: 'skipped',
      className: 'bg-slate-100 text-slate-600 border-slate-200',
    };
  }
  return {
    label: 'pending',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
  };
}

function formatMoney(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const num = Number(value);
  if (Number.isNaN(num)) return '—';
  return `$${num.toFixed(2)}`;
}

export function PosShiftSyncPanel({ activeShiftId }: PosShiftSyncPanelProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [links, setLinks] = useState<PosShiftLinkRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [syncingShiftId, setSyncingShiftId] = useState<number | null>(null);
  const [filterActiveOnly, setFilterActiveOnly] = useState(false);

  const [attendanceInput, setAttendanceInput] = useState('');
  const [commissionRateInput, setCommissionRateInput] = useState('');

  const numericActiveShiftId =
    activeShiftId && !Number.isNaN(Number(activeShiftId)) ? Number(activeShiftId) : null;

  const loadLinks = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await getPosShiftLinksApi(
        filterActiveOnly && numericActiveShiftId ? numericActiveShiftId : undefined
      );
      const rows = Array.isArray(res?.data) ? (res.data as PosShiftLinkRow[]) : [];
      setLinks(rows);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to load shift GL & HRM sync links.');
      setErrorMsg(msg);
      setLinks([]);
    } finally {
      setLoading(false);
    }
  }, [filterActiveOnly, numericActiveShiftId, translateText]);

  useEffect(() => {
    loadLinks();
  }, [loadLinks]);

  const handleSyncShift = async (shiftId: number) => {
    try {
      setSyncingShiftId(shiftId);
      setErrorMsg(null);
      const payload: { hrm_attendance_id?: number | null; commission_rate?: number } = {};
      if (attendanceInput.trim() && !Number.isNaN(Number(attendanceInput))) {
        payload.hrm_attendance_id = Number(attendanceInput);
      }
      if (commissionRateInput.trim() && !Number.isNaN(Number(commissionRateInput))) {
        payload.commission_rate = Number(commissionRateInput);
      }
      await syncPosShiftLinkApi(shiftId, payload);
      toast.success(`${translateText('Shift')} #${shiftId} ${translateText('synced to GL & HRM.')}`);
      await loadLinks();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to sync shift link.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSyncingShiftId(null);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-5 space-y-4 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Link2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-900">
              {translateText('GL Journal & HRM Commission Sync')}
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              {translateText('Cross-module posting status, linked attendance records, tips & cashier commissions')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {numericActiveShiftId && (
            <button
              type="button"
              onClick={() => setFilterActiveOnly((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                filterActiveOnly
                  ? 'bg-brand text-white border-brand'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {filterActiveOnly
                ? `${translateText('Active Shift')} #${numericActiveShiftId}`
                : translateText('All Shifts')}
            </button>
          )}
          <button
            type="button"
            onClick={loadLinks}
            disabled={loading}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer disabled:opacity-50"
            title={translateText('Refresh shift links')}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-brand' : ''}`} />
          </button>
        </div>
      </div>

      {/* Optional Sync Parameters + Quick Sync Active Shift */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 items-end">
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            {translateText('HRM Attendance ID (Optional)')}
          </label>
          <input
            type="number"
            min="1"
            value={attendanceInput}
            onChange={(e) => setAttendanceInput(e.target.value)}
            placeholder={translateText('Link attendance ID on sync')}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold font-mono focus:outline-none focus:ring-1 focus:ring-brand"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            {translateText('Commission Rate % (Optional)')}
          </label>
          <input
            type="number"
            min="0"
            max="100"
            step="0.1"
            value={commissionRateInput}
            onChange={(e) => setCommissionRateInput(e.target.value)}
            placeholder={translateText('Override rate % on sync')}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold font-mono focus:outline-none focus:ring-1 focus:ring-brand"
          />
        </div>
        <div>
          <button
            type="button"
            disabled={!numericActiveShiftId || syncingShiftId === numericActiveShiftId}
            onClick={() => numericActiveShiftId && handleSyncShift(numericActiveShiftId)}
            className="w-full py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            {syncingShiftId === numericActiveShiftId ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>
              {numericActiveShiftId
                ? `${translateText('Sync Shift')} #${numericActiveShiftId}`
                : translateText('No Active Shift to Sync')}
            </span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span className="flex-1">{errorMsg}</span>
          <button
            type="button"
            onClick={loadLinks}
            className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-bold text-[11px] cursor-pointer"
          >
            {translateText('Retry')}
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-8 flex items-center justify-center gap-2 text-slate-400 text-xs font-semibold">
          <Loader2 className="w-4 h-4 animate-spin text-brand" />
          <span>{translateText('Loading shift sync links...')}</span>
        </div>
      ) : links.length === 0 ? (
        <div className="py-8 text-center rounded-2xl border border-dashed border-slate-200 text-slate-400 space-y-1">
          <BookOpenCheck className="w-7 h-7 mx-auto text-slate-300" />
          <p className="text-xs font-bold text-slate-600">
            {translateText('No shift sync records found')}
          </p>
          <p className="text-[11px]">
            {translateText('Sync a shift above to generate GL journal and HRM commission links.')}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-black uppercase text-slate-400">
                <th className="py-2.5 pr-3">{translateText('Shift')}</th>
                <th className="py-2.5 px-3">{translateText('GL Journal')}</th>
                <th className="py-2.5 px-3">{translateText('HRM Attendance')}</th>
                <th className="py-2.5 px-3 text-right">{translateText('Sales')}</th>
                <th className="py-2.5 px-3 text-right">{translateText('Tips')}</th>
                <th className="py-2.5 px-3 text-right">{translateText('Commission')}</th>
                <th className="py-2.5 pl-3 text-right">{translateText('Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {links.map((row, idx) => {
                const shiftId = Number(row.shift_id);
                const journalStatus =
                  row.gl_journal_status ?? row.journal_status ?? row.sync_status;
                const badge = getJournalStatusMeta(journalStatus);
                const journalId = row.gl_journal_id ?? row.journal_id;
                const attendanceId = row.hrm_attendance_id ?? row.attendance_id;
                const salesVal = row.total_sales ?? row.sales_total;
                const tipsVal = row.total_tips ?? row.tips_total;
                const isSyncing = syncingShiftId === shiftId;

                return (
                  <tr key={row.id ?? `${shiftId}-${idx}`} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3 font-mono font-bold text-slate-900">
                      <div>#{shiftId}</div>
                      {row.cashier_name && (
                        <div className="font-sans text-[11px] font-semibold text-slate-500">
                          {row.cashier_name}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${badge.className}`}
                        >
                          {translateText(badge.label)}
                        </span>
                        {journalId !== null && journalId !== undefined && journalId !== '' && (
                          <span className="font-mono text-[11px] text-slate-500">
                            #{journalId}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      {attendanceId !== null &&
                      attendanceId !== undefined &&
                      attendanceId !== '' ? (
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-slate-700">
                          <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                          <span>#{attendanceId}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 font-semibold">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                      {formatMoney(salesVal)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700">
                      <span className="inline-flex items-center gap-0.5">
                        {tipsVal !== null && tipsVal !== undefined && tipsVal !== '' && (
                          <DollarSign className="w-3 h-3" />
                        )}
                        <span>
                          {tipsVal !== null && tipsVal !== undefined && tipsVal !== ''
                            ? Number(tipsVal).toFixed(2)
                            : '—'}
                        </span>
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-indigo-700">
                      <div>{formatMoney(row.commission_amount)}</div>
                      {row.commission_rate !== null &&
                        row.commission_rate !== undefined &&
                        row.commission_rate !== '' && (
                          <div className="inline-flex items-center gap-0.5 text-[10px] text-slate-400">
                            <Percent className="w-2.5 h-2.5" />
                            <span>{Number(row.commission_rate).toFixed(1)}</span>
                          </div>
                        )}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        disabled={isSyncing || !shiftId}
                        onClick={() => handleSyncShift(shiftId)}
                        className="px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                      >
                        {isSyncing ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3 h-3" />
                        )}
                        <span>{translateText('Sync Shift')}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default PosShiftSyncPanel;
