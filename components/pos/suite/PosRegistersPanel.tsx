/**
 * Author: Antigravity Team
 * Date: 2026-12-19
 * Task: POS Frontend Part B - Multi-Register Terminal Binding Panel (FE #41)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  MonitorSmartphone,
  Plus,
  Loader2,
  AlertCircle,
  RotateCw,
  Lock,
  CheckCircle2,
  Power,
} from 'lucide-react';
import {
  getPosRegistersApi,
  createPosRegisterApi,
  updatePosRegisterApi,
  PosRegisterRow,
} from '@/lib/api/posSuite';
import { useToast, useTranslation } from '@/components/common';

interface OutletOption {
  id: number | string;
  name: string;
  code?: string;
}

interface PosRegistersPanelProps {
  outletId?: string | number | null;
  outlets?: OutletOption[];
}

export function PosRegistersPanel({
  outletId,
  outlets = [],
}: PosRegistersPanelProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [registers, setRegisters] = useState<PosRegisterRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const [formOutletId, setFormOutletId] = useState<string>(
    outletId ? String(outletId) : outlets[0]?.id ? String(outlets[0].id) : ''
  );
  const [name, setName] = useState('');
  const [code, setCode] = useState('');

  const parsedOutletId =
    outletId && !Number.isNaN(Number(outletId)) ? Number(outletId) : undefined;

  useEffect(() => {
    if (outletId) {
      setFormOutletId(String(outletId));
    } else if (!formOutletId && outlets.length > 0) {
      setFormOutletId(String(outlets[0].id));
    }
  }, [outletId, outlets, formOutletId]);

  const loadRegisters = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await getPosRegistersApi(parsedOutletId);
      setRegisters(Array.isArray(res?.data) ? res.data : []);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to load POS registers.');
      setErrorMsg(msg);
      setRegisters([]);
    } finally {
      setLoading(false);
    }
  }, [parsedOutletId, translateText]);

  useEffect(() => {
    loadRegisters();
  }, [loadRegisters]);

  const handleToggleActive = async (reg: PosRegisterRow) => {
    try {
      setTogglingId(reg.id);
      setErrorMsg(null);
      const nextActive = !reg.is_active;
      await updatePosRegisterApi(reg.id, { is_active: nextActive });
      setRegisters((prev) =>
        prev.map((item) =>
          item.id === reg.id ? { ...item, is_active: nextActive } : item
        )
      );
      toast.success(
        nextActive
          ? translateText('Register activated.')
          : translateText('Register deactivated.')
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to update register status.');
      toast.error(msg);
    } finally {
      setTogglingId(null);
    }
  };

  const handleCreateRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericOutlet = Number(formOutletId);
    if (!numericOutlet || !name.trim() || !code.trim()) {
      toast.error(translateText('Outlet, register name, and code are required.'));
      return;
    }

    try {
      setSaving(true);
      setErrorMsg(null);
      await createPosRegisterApi({
        outlet_id: numericOutlet,
        name: name.trim(),
        code: code.trim().toUpperCase(),
      });
      toast.success(translateText('Register created successfully.'));
      setName('');
      setCode('');
      setShowAddForm(false);
      await loadRegisters();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to create register.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const getOutletLabel = (id: number): string => {
    const match = outlets.find((o) => String(o.id) === String(id));
    return match ? match.name : `${translateText('Outlet')} #${id}`;
  };

  return (
    <div className="p-6 rounded-3xl bg-transparent border border-slate-300/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/60">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-brand/10 text-brand flex items-center justify-center shrink-0">
            <MonitorSmartphone className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              {translateText('POS Registers & Shift Locks')}
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              {translateText('Bind named cashier registers to outlets and monitor active shift locks')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadRegisters}
            disabled={loading}
            className="p-2 rounded-xl border border-slate-300/80 hover:bg-slate-100 text-slate-600 cursor-pointer disabled:opacity-50"
            title={translateText('Refresh registers')}
          >
            <RotateCw className={`w-4 h-4 ${loading ? 'animate-spin text-brand' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{translateText(showAddForm ? 'Hide Form' : 'Add Register')}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span className="flex-1">{errorMsg}</span>
          <button
            type="button"
            onClick={loadRegisters}
            className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-bold text-[11px] cursor-pointer"
          >
            {translateText('Retry')}
          </button>
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleCreateRegister}
          className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              {translateText('Outlet')} *
            </label>
            <select
              required
              value={formOutletId}
              onChange={(e) => setFormOutletId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand"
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
              {translateText('Register Name')} *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={translateText('e.g. Register 02 - Express')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              {translateText('Register Code')} *
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={translateText('e.g. REG-02')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold font-mono uppercase focus:outline-none focus:ring-1 focus:ring-brand"
            />
          </div>
          <button
            type="submit"
            disabled={saving || outlets.length === 0 || !formOutletId || !name.trim() || !code.trim()}
            className="py-2 px-4 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-black inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{translateText('Save Register')}</span>
          </button>
        </form>
      )}

      {loading ? (
        <div className="py-8 flex items-center justify-center gap-2 text-slate-400 text-xs font-semibold">
          <Loader2 className="w-4 h-4 animate-spin text-brand" />
          <span>{translateText('Loading POS registers...')}</span>
        </div>
      ) : registers.length === 0 ? (
        <div className="py-8 text-center rounded-2xl border border-dashed border-slate-300/80 text-slate-400 space-y-1">
          <MonitorSmartphone className="w-7 h-7 mx-auto text-slate-300" />
          <p className="text-xs font-bold text-slate-600">
            {translateText('No registers registered for this outlet')}
          </p>
          <p className="text-[11px]">
            {translateText('Add a named register to enforce single-cashier shift locking.')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {registers.map((reg) => {
            const inUse = Boolean(reg.active_shift_id);
            const isToggling = togglingId === reg.id;

            return (
              <div
                key={reg.id}
                className="p-4 rounded-2xl border border-slate-300/80 bg-white/70 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-xs font-black text-slate-900 truncate">
                        {reg.name}
                      </h4>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[10px] font-bold">
                        {reg.code}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-slate-500">
                      {getOutletLabel(reg.outlet_id)}
                    </p>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border shrink-0 ${
                      reg.is_active
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}
                  >
                    {translateText(reg.is_active ? 'Active' : 'Inactive')}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                  {inUse ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                      <Lock className="w-3 h-3" />
                      <span>
                        {translateText('In Use — Shift')} #{reg.active_shift_id}
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{translateText('Available')}</span>
                    </span>
                  )}

                  <button
                    type="button"
                    disabled={isToggling}
                    onClick={() => handleToggleActive(reg)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer transition-colors ${
                      reg.is_active
                        ? 'border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700'
                        : 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {isToggling ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Power className="w-3 h-3" />
                    )}
                    <span>{translateText(reg.is_active ? 'Deactivate' : 'Activate')}</span>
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

export default PosRegistersPanel;
