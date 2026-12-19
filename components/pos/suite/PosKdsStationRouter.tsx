/**
 * Author: Antigravity Team
 * Date: 2026-12-19
 * Task: POS Frontend Part B - KDS Station Router & SLA Helper (FE #28)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  BellRing,
  Plus,
  Loader2,
  AlertCircle,
  Printer,
  Route,
  ChevronDown,
  ChevronUp,
  RotateCw,
} from 'lucide-react';
import {
  getPosKdsRoutesApi,
  createPosKdsRouteApi,
  PosKdsRouteRow,
} from '@/lib/api/posSuite';
import { useToast, useTranslation } from '@/components/common';

const STATION_PILLS = ['All', 'Hot Kitchen', 'Bar', 'Pastry'] as const;

interface PosKdsStationRouterProps {
  activeStation?: string;
  onStationChange?: (station: string) => void;
}

function playSafeKitchenChime(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    [0, 0.16].forEach((offset) => {
      const start = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1760, start);
      osc.frequency.exponentialRampToValueAtTime(1320, start + 0.25);
      gain.gain.setValueAtTime(0.2, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    });
    return true;
  } catch {
    return false;
  }
}

export function PosKdsStationRouter({
  activeStation = 'All',
  onStationChange,
}: PosKdsStationRouterProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [routes, setRoutes] = useState<PosKdsRouteRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [stationName, setStationName] = useState<string>('Hot Kitchen');
  const [categoryId, setCategoryId] = useState('');
  const [productId, setProductId] = useState('');
  const [printerIp, setPrinterIp] = useState('');
  const [priority, setPriority] = useState('1');

  const loadRoutes = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await getPosKdsRoutesApi();
      setRoutes(Array.isArray(res?.data) ? res.data : []);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to load KDS station routes.');
      setErrorMsg(msg);
      setRoutes([]);
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    loadRoutes();
  }, [loadRoutes]);

  const handleTestChime = () => {
    const played = playSafeKitchenChime();
    if (played) {
      toast.info(translateText('Kitchen audio chime played.'));
    } else {
      toast.warning(translateText('Audio playback is unavailable in this browser.'));
    }
  };

  const handleCreateRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stationName.trim()) {
      toast.error(translateText('Station name is required.'));
      return;
    }

    try {
      setSaving(true);
      setErrorMsg(null);
      await createPosKdsRouteApi({
        station_name: stationName.trim(),
        category_id: categoryId.trim() ? Number(categoryId) : null,
        product_id: productId.trim() ? Number(productId) : null,
        printer_ip: printerIp.trim() || null,
        priority: Number(priority) || 1,
      });
      toast.success(translateText('KDS routing rule added.'));
      setCategoryId('');
      setProductId('');
      setPrinterIp('');
      setPriority('1');
      setShowAddForm(false);
      await loadRoutes();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : translateText('Failed to create KDS routing rule.');
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const filteredRoutes = routes.filter((r) => {
    if (activeStation === 'All') return true;
    return r.station_name?.toLowerCase() === activeStation.toLowerCase();
  });

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs p-4 space-y-3 font-sans">
      {/* Top Row: Station Pills, SLA Legend & Audio Chime */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Station Filter Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-black uppercase text-slate-400 mr-1 inline-flex items-center gap-1">
            <Route className="w-3.5 h-3.5" />
            <span>{translateText('Station')}:</span>
          </span>
          {STATION_PILLS.map((station) => {
            const isSelected = activeStation === station;
            return (
              <button
                key={station}
                type="button"
                onClick={() => onStationChange?.(station)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {translateText(station)}
              </button>
            );
          })}
        </div>

        {/* SLA Timer Legend + Test Chime + Routing Toggle */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>{translateText('<5m On Track')}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-amber-700">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>{translateText('5–10m Warning')}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-rose-700">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>{translateText('>10m Urgent')}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={handleTestChime}
            className="px-3 py-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BellRing className="w-3.5 h-3.5" />
            <span>{translateText('Test Audio Chime')}</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>
              {translateText('Routing Rules')} ({filteredRoutes.length})
            </span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Expandable Routing Rules & Form */}
      {expanded && (
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-700">
              {translateText('Category & Product Station Routing Rules')}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={loadRoutes}
                disabled={loading}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer disabled:opacity-50"
                title={translateText('Refresh routes')}
              >
                <RotateCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-brand' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{translateText(showAddForm ? 'Hide Form' : 'Add Route Rule')}</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span className="flex-1">{errorMsg}</span>
              <button
                type="button"
                onClick={loadRoutes}
                className="px-2 py-0.5 rounded-lg bg-white border border-rose-200 text-rose-700 font-bold text-[11px] cursor-pointer"
              >
                {translateText('Retry')}
              </button>
            </div>
          )}

          {showAddForm && (
            <form
              onSubmit={handleCreateRoute}
              className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
            >
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {translateText('Station')} *
                </label>
                <select
                  value={stationName}
                  onChange={(e) => setStationName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand"
                >
                  <option value="Hot Kitchen">{translateText('Hot Kitchen')}</option>
                  <option value="Bar">{translateText('Bar')}</option>
                  <option value="Pastry">{translateText('Pastry')}</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {translateText('Category ID')}
                </label>
                <input
                  type="number"
                  min="1"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  placeholder={translateText('Optional')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold font-mono focus:outline-none focus:ring-1 focus:ring-brand"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {translateText('Product ID')}
                </label>
                <input
                  type="number"
                  min="1"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  placeholder={translateText('Optional')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold font-mono focus:outline-none focus:ring-1 focus:ring-brand"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {translateText('Printer IP')}
                </label>
                <input
                  type="text"
                  value={printerIp}
                  onChange={(e) => setPrinterIp(e.target.value)}
                  placeholder="192.168.1.50"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold font-mono focus:outline-none focus:ring-1 focus:ring-brand"
                />
              </div>
              <div className="flex items-end gap-2">
                <div className="w-20">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {translateText('Priority')}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold font-mono focus:outline-none focus:ring-1 focus:ring-brand"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2 px-3 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-black inline-flex items-center justify-center gap-1 disabled:opacity-50 cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{translateText('Save')}</span>
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div className="py-6 flex items-center justify-center gap-2 text-slate-400 text-xs font-semibold">
              <Loader2 className="w-4 h-4 animate-spin text-brand" />
              <span>{translateText('Loading routing rules...')}</span>
            </div>
          ) : filteredRoutes.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400 font-semibold border border-dashed border-slate-200 rounded-2xl">
              {translateText('No routing rules configured for this station.')}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredRoutes.map((rule) => (
                <div
                  key={rule.id}
                  className="p-3 rounded-2xl border border-slate-200 bg-slate-50/50 flex items-start justify-between gap-2"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-black text-slate-900 truncate">
                        {translateText(rule.station_name)}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md bg-slate-200/80 text-slate-700 text-[10px] font-mono font-bold">
                        P{rule.priority}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500 space-y-0.5">
                      {rule.category_id && (
                        <div>
                          {translateText('Category')} #{rule.category_id}
                        </div>
                      )}
                      {rule.product_id && (
                        <div>
                          {translateText('Product')} #{rule.product_id}
                        </div>
                      )}
                      {!rule.category_id && !rule.product_id && (
                        <div>{translateText('Default station route')}</div>
                      )}
                      {rule.printer_ip && (
                        <div className="inline-flex items-center gap-1 font-mono text-slate-600">
                          <Printer className="w-3 h-3" />
                          <span>{rule.printer_ip}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border shrink-0 ${
                      rule.is_active
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}
                  >
                    {translateText(rule.is_active ? 'Active' : 'Inactive')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default PosKdsStationRouter;
