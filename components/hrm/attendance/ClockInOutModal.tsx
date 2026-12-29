/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React, { useEffect, useState } from 'react';
import { X, LogIn, LogOut, Loader2, CheckCircle2, QrCode, MapPin } from 'lucide-react';
import { clockInApi, clockOutApi } from '@/lib/api';
import { Portal } from '@/components/ui/Portal';
import { useToast, useTranslation } from '@/components/common';

interface ClockInOutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  user?: any;
  activeRecord?: any;
}

export function ClockInOutModal({
  isOpen,
  onClose,
  onSuccess,
  user,
  activeRecord,
}: ClockInOutModalProps) {
  const { translateText } = useTranslation();
  const toast = useToast();
  const isClockedIn = Boolean(activeRecord);
  const [action, setAction] = useState<'clock_in' | 'clock_out'>(
    isClockedIn ? 'clock_out' : 'clock_in'
  );
  const [notes, setNotes] = useState('');
  const [qrToken, setQrToken] = useState('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const activeRecordId = activeRecord?.id;

  useEffect(() => {
    setAction(isClockedIn ? 'clock_out' : 'clock_in');
    setError(null);
    if (!isOpen) {
      setNotes('');
      setQrToken('');
      setCoords(null);
    }
  }, [isClockedIn, activeRecordId, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const captureGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () =>
        toast.error(
          translateText('Unable to access GPS location. Please enable location permissions.')
        )
    );
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      if (action === 'clock_in') {
        await clockInApi({
          user_id: user?.id,
          employee_id: user?.employee_id || undefined,
          outlet_id: user?.outlet_id,
          notes: notes.trim() || 'Frontline Shift Started',
          qr_token: qrToken.trim() || undefined,
          latitude: coords?.latitude,
          longitude: coords?.longitude,
        });
      } else {
        await clockOutApi({
          attendance_id: activeRecord?.id,
          notes: notes.trim() || 'Frontline Shift Completed',
        });
      }
      setNotes('');
      setQrToken('');
      setCoords(null);
      setError(null);
      toast.success(
        action === 'clock_in'
          ? translateText('Clock-in recorded successfully.')
          : translateText('Clock-out recorded successfully.')
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      const msg =
        err?.message ||
        (action === 'clock_in'
          ? translateText('Failed to clock in')
          : translateText('Failed to clock out'));
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Portal>
      <div
        className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 font-sans select-none"
        onClick={onClose}
      >
        <div
          className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-800/60">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-8 h-8 rounded-xl text-white flex items-center justify-center shadow-xs ${
                  action === 'clock_in' ? 'bg-emerald-600' : 'bg-amber-600'
                }`}
              >
                {action === 'clock_in' ? (
                  <LogIn className="w-4 h-4" />
                ) : (
                  <LogOut className="w-4 h-4" />
                )}
              </div>
              <div>
                <h3 className="font-black text-sm text-slate-900 dark:text-slate-100">
                  {action === 'clock_in'
                    ? translateText('Frontline Shift Clock-In')
                    : translateText('Shift Clock-Out & Wrap-Up')}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  {user?.name
                    ? `${translateText('Staff:')} ${user.name}`
                    : translateText('Staff Attendance Tracking')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Form Body */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                {error}
              </div>
            )}
            {/* Action Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setAction('clock_in')}
                className={`py-2 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  action === 'clock_in'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{translateText('Clock In')}</span>
              </button>
              <button
                type="button"
                onClick={() => setAction('clock_out')}
                className={`py-2 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  action === 'clock_out'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{translateText('Clock Out')}</span>
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center space-y-1">
              <span className="text-[11px] font-extrabold uppercase text-slate-400 dark:text-slate-500">
                {translateText('Current Timestamp')}
              </span>
              <div className="text-xl font-black text-slate-900 dark:text-slate-100 font-mono">
                {new Date().toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {new Date().toLocaleDateString('en-US', { dateStyle: 'full' })}
              </p>
            </div>

            {action === 'clock_in' && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <QrCode className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={qrToken}
                      onChange={(e) => setQrToken(e.target.value)}
                      placeholder={translateText('Branch QR token (optional)')}
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={captureGps}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      coords
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    {coords ? translateText('GPS OK') : translateText('GPS')}
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {translateText('Shift Memo / Station Notes')}
              </label>
              <input
                type="text"
                placeholder={translateText('e.g. Station Terminal #01, Morning Shift')}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                {translateText('Cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className={`flex-1 py-2.5 rounded-xl text-white text-xs font-black shadow-md disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5 transition-all ${
                  action === 'clock_in'
                    ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                    : 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20'
                }`}
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>
                  {action === 'clock_in'
                    ? translateText('Confirm Clock-In')
                    : translateText('Confirm Clock-Out')}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
}

export default ClockInOutModal;
