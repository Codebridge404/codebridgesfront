/**
 * Author: Antigravity Team
 * Date: 2026-12-19
 * Task: POS Frontend Part B - Hardware Printers & Print Job Panel (FE #31)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Printer,
  Plus,
  Loader2,
  AlertCircle,
  RotateCw,
  Zap,
  ReceiptText,
  Wifi,
  Bluetooth,
  Cable,
  Network,
} from 'lucide-react';
import {
  getPosPrintersApi,
  savePosPrinterApi,
  dispatchPosPrintJobApi,
  PosPrinterRow,
} from '@/lib/api/posSuite';
import { useToast, useTranslation } from '@/components/common';

interface PosHardwarePrintersPanelProps {
  outletId?: string | number | null;
}

const PRINTER_ROLES = ['receipt', 'kitchen', 'bar', 'pastry', 'scale'] as const;
const CONNECTION_TYPES = ['lan', 'wifi', 'bluetooth', 'serial'] as const;

function renderConnectionIcon(type: PosPrinterRow['connection_type']) {
  switch (type) {
    case 'wifi':
      return <Wifi className="w-3.5 h-3.5 text-indigo-500" />;
    case 'bluetooth':
      return <Bluetooth className="w-3.5 h-3.5 text-blue-500" />;
    case 'serial':
      return <Cable className="w-3.5 h-3.5 text-amber-500" />;
    default:
      return <Network className="w-3.5 h-3.5 text-emerald-500" />;
  }
}

export function PosHardwarePrintersPanel({ outletId }: PosHardwarePrintersPanelProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [printers, setPrinters] = useState<PosPrinterRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyJobKey, setBusyJobKey] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [role, setRole] = useState<PosPrinterRow['role']>('receipt');
  const [connectionType, setConnectionType] = useState<PosPrinterRow['connection_type']>('lan');
  const [ipAddress, setIpAddress] = useState('');
  const [port, setPort] = useState('9100');

  const parsedOutletId = outletId && !Number.isNaN(Number(outletId)) ? Number(outletId) : null;

  const loadPrinters = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await getPosPrintersApi();
      setPrinters(Array.isArray(res?.data) ? res.data : []);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to load hardware printers.');
      setErrorMsg(msg);
      setPrinters([]);
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    loadPrinters();
  }, [loadPrinters]);

  const handleAddPrinter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error(translateText('Printer name is required.'));
      return;
    }

    try {
      setSaving(true);
      setErrorMsg(null);
      await savePosPrinterApi({
        outlet_id: parsedOutletId,
        name: name.trim(),
        role,
        connection_type: connectionType,
        ip_address: ipAddress.trim() || null,
        port: port.trim() ? Number(port) : null,
      });
      toast.success(translateText('Printer saved successfully.'));
      setName('');
      setIpAddress('');
      setPort('9100');
      setShowAddForm(false);
      await loadPrinters();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : translateText('Failed to save printer.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDispatchJob = async (
    printer: PosPrinterRow,
    jobType: 'receipt' | 'drawer_kick'
  ) => {
    const key = `${printer.id}-${jobType}`;
    try {
      setBusyJobKey(key);
      await dispatchPosPrintJobApi({
        printer_id: printer.id,
        outlet_id: printer.outlet_id ?? parsedOutletId,
        job_type: jobType,
        payload: {
          test: true,
          printer_name: printer.name,
        },
      });
      toast.success(
        jobType === 'receipt'
          ? translateText('Test receipt job dispatched.')
          : translateText('Drawer kick pulse dispatched.')
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to dispatch hardware job.');
      toast.error(msg);
    } finally {
      setBusyJobKey(null);
    }
  };

  return (
    <div className="p-6 rounded-3xl bg-transparent border border-slate-300/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/60">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-slate-900/5 text-slate-800 flex items-center justify-center">
            <Printer className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              {translateText('Managed Hardware Printers & Peripherals')}
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              {translateText('Register LAN, Wi-Fi, Bluetooth, or Serial printers and dispatch test jobs')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadPrinters}
            disabled={loading}
            className="p-2 rounded-xl border border-slate-300/80 hover:bg-slate-100 text-slate-600 cursor-pointer disabled:opacity-50"
            title={translateText('Refresh printers')}
          >
            <RotateCw className={`w-4 h-4 ${loading ? 'animate-spin text-brand' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{translateText(showAddForm ? 'Hide Form' : 'Add Printer')}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span className="flex-1">{errorMsg}</span>
          <button
            type="button"
            onClick={loadPrinters}
            className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-bold text-[11px] cursor-pointer"
          >
            {translateText('Retry')}
          </button>
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleAddPrinter}
          className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              {translateText('Printer Name')} *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={translateText('e.g. Front Counter Epson')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              {translateText('Role')}
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as PosPrinterRow['role'])}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold capitalize focus:outline-none focus:ring-1 focus:ring-brand"
            >
              {PRINTER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {translateText(r.charAt(0).toUpperCase() + r.slice(1))}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              {translateText('Connection')}
            </label>
            <select
              value={connectionType}
              onChange={(e) =>
                setConnectionType(e.target.value as PosPrinterRow['connection_type'])
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold uppercase focus:outline-none focus:ring-1 focus:ring-brand"
            >
              {CONNECTION_TYPES.map((c) => (
                <option key={c} value={c}>
                  {translateText(c.toUpperCase())}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {translateText('IP / Address')}
              </label>
              <input
                type="text"
                value={ipAddress}
                onChange={(e) => setIpAddress(e.target.value)}
                placeholder="192.168.1.200"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold font-mono focus:outline-none focus:ring-1 focus:ring-brand"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {translateText('Port')}
              </label>
              <input
                type="number"
                min="1"
                max="65535"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold font-mono focus:outline-none focus:ring-1 focus:ring-brand"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="py-2 px-4 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-black inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{translateText('Save Printer')}</span>
          </button>
        </form>
      )}

      {loading ? (
        <div className="py-8 flex items-center justify-center gap-2 text-slate-400 text-xs font-semibold">
          <Loader2 className="w-4 h-4 animate-spin text-brand" />
          <span>{translateText('Loading registered printers...')}</span>
        </div>
      ) : printers.length === 0 ? (
        <div className="py-8 text-center rounded-2xl border border-dashed border-slate-300/80 text-slate-400 space-y-1">
          <Printer className="w-7 h-7 mx-auto text-slate-300" />
          <p className="text-xs font-bold text-slate-600">
            {translateText('No printers registered yet')}
          </p>
          <p className="text-[11px]">
            {translateText('Click Add Printer to register LAN, Wi-Fi, Bluetooth, or Serial hardware.')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {printers.map((printer) => {
            const receiptBusy = busyJobKey === `${printer.id}-receipt`;
            const drawerBusy = busyJobKey === `${printer.id}-drawer_kick`;

            return (
              <div
                key={printer.id}
                className="p-4 rounded-2xl border border-slate-300/80 bg-white/70 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {renderConnectionIcon(printer.connection_type)}
                      <h4 className="text-xs font-black text-slate-900 truncate">
                        {printer.name}
                      </h4>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap text-[11px] font-semibold text-slate-500">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                        {translateText(printer.role)}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 font-bold uppercase text-[10px]">
                        {translateText(printer.connection_type.toUpperCase())}
                      </span>
                      {printer.ip_address && (
                        <span className="font-mono text-slate-600">
                          {printer.ip_address}
                          {printer.port ? `:${printer.port}` : ''}
                        </span>
                      )}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border shrink-0 ${
                      printer.is_active
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}
                  >
                    {translateText(printer.is_active ? 'Active' : 'Inactive')}
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70">
                  <button
                    type="button"
                    disabled={receiptBusy}
                    onClick={() => handleDispatchJob(printer, 'receipt')}
                    className="flex-1 py-1.5 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {receiptBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-brand" />
                    ) : (
                      <ReceiptText className="w-3.5 h-3.5 text-brand" />
                    )}
                    <span>{translateText('Test Receipt')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={drawerBusy}
                    onClick={() => handleDispatchJob(printer, 'drawer_kick')}
                    className="flex-1 py-1.5 px-3 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {drawerBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Zap className="w-3.5 h-3.5 text-amber-600" />
                    )}
                    <span>{translateText('Test Drawer Kick')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default PosHardwarePrintersPanel;
