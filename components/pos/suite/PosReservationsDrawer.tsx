/**
 * Author: Antigravity Team
 * Date: 2026-12-19
 * Task: POS Frontend Part B - Table Reservations Drawer (FE #27)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  CalendarClock,
  Crown,
  Users,
  Plus,
  Loader2,
  RotateCw,
  AlertCircle,
  Phone,
  Clock,
  DollarSign,
  CheckCircle2,
  UserX,
  Ban,
  Armchair,
} from 'lucide-react';
import {
  getPosReservationsApi,
  createPosReservationApi,
  updatePosReservationApi,
  PosReservationRow,
} from '@/lib/api/posSuite';
import { getOutletsApi } from '@/lib/api';
import { Portal } from '@/components/ui/Portal';
import { useToast, useTranslation } from '@/components/common';

interface TableOption {
  id: string | number;
  name: string;
  zone?: string;
  capacity?: number;
}

interface OutletOption {
  id: number | string;
  name: string;
}

interface PosReservationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  tables?: TableOption[];
  outlets?: OutletOption[];
  defaultOutletId?: number | string | null;
  onReservationUpdated?: () => void;
}

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDefaultDateTimeString(dateStr: string): string {
  const now = new Date();
  const hour = String(Math.min(22, now.getHours() + 1)).padStart(2, '0');
  return `${dateStr}T${hour}:00`;
}

function getStatusBadgeClass(status: string): string {
  switch (status.toLowerCase()) {
    case 'seated':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'completed':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'no_show':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'cancelled':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
  }
}

export function PosReservationsDrawer({
  isOpen,
  onClose,
  tables = [],
  outlets: propOutlets,
  defaultOutletId = null,
  onReservationUpdated,
}: PosReservationsDrawerProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString);
  const [reservations, setReservations] = useState<PosReservationRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const [outlets, setOutlets] = useState<OutletOption[]>(propOutlets || []);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formOutletId, setFormOutletId] = useState<string>(
    defaultOutletId ? String(defaultOutletId) : ''
  );
  const [formTableId, setFormTableId] = useState<string>('');
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [partySize, setPartySize] = useState('2');
  const [reservedFor, setReservedFor] = useState<string>(() =>
    getDefaultDateTimeString(getTodayDateString())
  );
  const [durationMinutes, setDurationMinutes] = useState('90');
  const [depositAmount, setDepositAmount] = useState('0');
  const [isVip, setIsVip] = useState(false);
  const [notes, setNotes] = useState('');

  const loadReservations = useCallback(async (dateValue: string) => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await getPosReservationsApi(dateValue);
      const rows = Array.isArray(res?.data) ? res.data : [];
      const sorted = [...rows].sort((a, b) =>
        String(a.reserved_for || '').localeCompare(String(b.reserved_for || ''))
      );
      setReservations(sorted);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to load reservations.');
      setErrorMsg(msg);
      setReservations([]);
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    if (!isOpen) return;
    loadReservations(selectedDate);
  }, [isOpen, selectedDate, loadReservations]);

  useEffect(() => {
    if (!isOpen) return;
    if (propOutlets && propOutlets.length > 0) {
      setOutlets(propOutlets);
      setFormOutletId((prev) => prev || String(defaultOutletId || propOutlets[0].id));
      return;
    }
    let cancelled = false;
    getOutletsApi()
      .then((res: unknown) => {
        if (cancelled) return;
        const raw = res as { data?: OutletOption[] } | OutletOption[];
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
        setOutlets(list);
        if (list.length > 0) {
          setFormOutletId((prev) => prev || String(defaultOutletId || list[0].id));
        }
      })
      .catch(() => {
        if (!cancelled) setOutlets([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, propOutlets, defaultOutletId]);

  const handleStatusChange = async (
    id: number,
    status: 'seated' | 'completed' | 'no_show' | 'cancelled'
  ) => {
    try {
      setUpdatingId(id);
      await updatePosReservationApi(id, { status });
      setReservations((prev) =>
        prev.map((row) => (row.id === id ? { ...row, status } : row))
      );
      toast.success(translateText('Reservation status updated.'));
      onReservationUpdated?.();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to update reservation status.');
      toast.error(msg);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const outletNumeric = Number(formOutletId);
    if (!outletNumeric || !guestName.trim() || !reservedFor) {
      toast.error(translateText('Please fill in outlet, guest name, and reservation time.'));
      return;
    }

    try {
      setSaving(true);
      setErrorMsg(null);
      await createPosReservationApi({
        outlet_id: outletNumeric,
        table_id: formTableId ? Number(formTableId) : null,
        guest_name: guestName.trim(),
        guest_phone: guestPhone.trim() || null,
        party_size: Math.max(1, Number(partySize) || 1),
        reserved_for: reservedFor.replace('T', ' '),
        duration_minutes: Math.max(15, Number(durationMinutes) || 90),
        deposit_amount: Math.max(0, Number(depositAmount) || 0),
        is_vip: isVip,
        notes: notes.trim() || null,
      });
      toast.success(translateText('Reservation created successfully.'));
      setGuestName('');
      setGuestPhone('');
      setPartySize('2');
      setDurationMinutes('90');
      setDepositAmount('0');
      setIsVip(false);
      setNotes('');
      setFormTableId('');
      setShowForm(false);
      await loadReservations(selectedDate);
      onReservationUpdated?.();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to create reservation.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const formatTime = (value: string): string => {
    if (!value) return '—';
    const parsed = new Date(value.replace(' ', 'T'));
    if (Number.isNaN(parsed.getTime())) return value;
    return parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getTableLabel = (tableId: number | null): string | null => {
    if (!tableId) return null;
    const match = tables.find((t) => String(t.id) === String(tableId));
    return match ? match.name : `${translateText('Table')} #${tableId}`;
  };

  if (!isOpen) return null;

  return (
    <Portal>
      <div className="fixed inset-0 z-[9999] cb-modal-backdrop flex justify-end">
        <div
          className="absolute inset-0"
          onClick={onClose}
          aria-hidden="true"
        />
        <div className="relative w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col font-sans z-10">
          {/* Header */}
          <div className="p-5 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50/70 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-indigo-600/20">
                <CalendarClock className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-black text-slate-900 truncate">
                  {translateText('Table Reservations')}
                </h2>
                <p className="text-[11px] text-slate-500 font-medium truncate">
                  {translateText('Manage bookings, VIP guests, deposits & seating status')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-500 cursor-pointer shrink-0"
              aria-label={translateText('Close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Controls Bar */}
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-white shrink-0">
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  const next = e.target.value;
                  setSelectedDate(next);
                  setReservedFor(getDefaultDateTimeString(next));
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
              <button
                type="button"
                onClick={() => loadReservations(selectedDate)}
                disabled={loading}
                className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer disabled:opacity-50"
                title={translateText('Refresh reservations')}
              >
                <RotateCw className={`w-4 h-4 ${loading ? 'animate-spin text-brand' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowForm((prev) => !prev)}
              className="px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{translateText(showForm ? 'Hide Form' : 'New Reservation')}</span>
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <div className="flex-1 min-w-0">
                  <p className="break-words">{errorMsg}</p>
                </div>
                <button
                  type="button"
                  onClick={() => loadReservations(selectedDate)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-bold text-[11px] hover:bg-rose-100 cursor-pointer shrink-0"
                >
                  {translateText('Retry')}
                </button>
              </div>
            )}

            {/* New Reservation Form */}
            {showForm && (
              <form
                onSubmit={handleCreate}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
              >
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  {translateText('Create Reservation')}
                </h3>

                {outlets.length === 0 && (
                  <p className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                    {translateText('No outlets available. Create an outlet before adding reservations.')}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {translateText('Outlet')} *
                    </label>
                    <select
                      required
                      value={formOutletId}
                      onChange={(e) => setFormOutletId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-brand"
                    >
                      <option value="">{translateText('Select outlet')}</option>
                      {outlets.map((o) => (
                        <option key={o.id} value={String(o.id)}>
                          {o.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {translateText('Table (Optional)')}
                    </label>
                    <select
                      value={formTableId}
                      onChange={(e) => setFormTableId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-brand"
                    >
                      <option value="">{translateText('Unassigned')}</option>
                      {tables.map((t) => (
                        <option key={t.id} value={String(t.id)}>
                          {t.name} ({t.capacity || 4} {translateText('Guests')})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {translateText('Guest Name')} *
                    </label>
                    <input
                      type="text"
                      required
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder={translateText('Full guest name')}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {translateText('Guest Phone')}
                    </label>
                    <input
                      type="tel"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder={translateText('Phone number')}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {translateText('Date & Time')} *
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={reservedFor}
                      onChange={(e) => setReservedFor(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        {translateText('Party Size')} *
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        required
                        value={partySize}
                        onChange={(e) => setPartySize(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold font-mono focus:outline-none focus:ring-1 focus:ring-brand"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        {translateText('Duration (min)')}
                      </label>
                      <input
                        type="number"
                        min="15"
                        max="480"
                        value={durationMinutes}
                        onChange={(e) => setDurationMinutes(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold font-mono focus:outline-none focus:ring-1 focus:ring-brand"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {translateText('Deposit Amount ($)')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold font-mono focus:outline-none focus:ring-1 focus:ring-brand"
                    />
                  </div>

                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-amber-200 bg-amber-50/70 cursor-pointer self-end">
                    <input
                      type="checkbox"
                      checked={isVip}
                      onChange={(e) => setIsVip(e.target.checked)}
                      className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500"
                    />
                    <Crown className="w-3.5 h-3.5 text-amber-600" />
                    <span className="text-xs font-bold text-amber-900">
                      {translateText('VIP Guest')}
                    </span>
                  </label>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {translateText('Notes')}
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={translateText('Dietary requests, seating preference, occasion...')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-100 cursor-pointer"
                  >
                    {translateText('Cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={saving || outlets.length === 0 || !formOutletId || !guestName.trim()}
                    className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-black flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{translateText('Save Reservation')}</span>
                  </button>
                </div>
              </form>
            )}

            {/* Reservation Timeline */}
            {loading ? (
              <div className="py-16 flex items-center justify-center gap-2 text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin text-brand" />
                <span className="text-xs font-semibold">{translateText('Loading reservations...')}</span>
              </div>
            ) : reservations.length === 0 ? (
              <div className="py-16 text-center rounded-2xl border border-dashed border-slate-200 space-y-2 text-slate-400">
                <CalendarClock className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-xs font-bold text-slate-600">
                  {translateText('No reservations scheduled for this date')}
                </p>
                <p className="text-[11px]">
                  {translateText('Pick another date or click New Reservation to book a table.')}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {reservations.map((res) => {
                  const tableLabel = getTableLabel(res.table_id);
                  const isBusy = updatingId === res.id;
                  const statusLabel = translateText(res.status.replace('_', ' '));
                  const depositNum = Number(res.deposit_amount || 0);

                  return (
                    <div
                      key={res.id}
                      className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-black text-sm text-slate-900 truncate">
                              {res.guest_name}
                            </span>
                            {res.is_vip && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-black uppercase">
                                <Crown className="w-3 h-3" />
                                <span>{translateText('VIP')}</span>
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 flex-wrap text-[11px] font-semibold text-slate-500">
                            <span className="inline-flex items-center gap-1 text-slate-700 font-bold">
                              <Clock className="w-3.5 h-3.5 text-indigo-500" />
                              <span>{formatTime(res.reserved_for)}</span>
                              {res.duration_minutes ? (
                                <span className="text-slate-400">
                                  ({res.duration_minutes} {translateText('min')})
                                </span>
                              ) : null}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3.5 h-3.5 text-slate-400" />
                              <span>
                                {res.party_size} {translateText('Guests')}
                              </span>
                            </span>
                            {tableLabel && (
                              <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-bold">
                                {tableLabel}
                              </span>
                            )}
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border shrink-0 ${getStatusBadgeClass(res.status)}`}
                        >
                          {statusLabel}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 flex-wrap text-[11px] font-semibold text-slate-600">
                        {res.guest_phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{res.guest_phone}</span>
                          </span>
                        )}
                        {depositNum > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold font-mono">
                            <DollarSign className="w-3 h-3" />
                            <span>
                              {translateText('Deposit')}: ${depositNum.toFixed(2)}
                            </span>
                          </span>
                        )}
                      </div>

                      {res.notes && (
                        <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 font-medium">
                          {res.notes}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          disabled={isBusy || res.status === 'seated'}
                          onClick={() => handleStatusChange(res.id, 'seated')}
                          className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                        >
                          <Armchair className="w-3 h-3" />
                          <span>{translateText('Seated')}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || res.status === 'completed'}
                          onClick={() => handleStatusChange(res.id, 'completed')}
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{translateText('Completed')}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || res.status === 'no_show'}
                          onClick={() => handleStatusChange(res.id, 'no_show')}
                          className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                        >
                          <UserX className="w-3 h-3" />
                          <span>{translateText('No Show')}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || res.status === 'cancelled'}
                          onClick={() => handleStatusChange(res.id, 'cancelled')}
                          className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                        >
                          <Ban className="w-3 h-3" />
                          <span>{translateText('Cancelled')}</span>
                        </button>
                        {isBusy && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-brand ml-auto" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
}

export default PosReservationsDrawer;
