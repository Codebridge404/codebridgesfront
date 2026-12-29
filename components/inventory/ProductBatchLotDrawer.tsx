/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Inventory Suite Redesign
 */
'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Layers,
  X,
  Search,
  Calendar,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Lock,
  Copy,
  Check,
  Loader2,
  RefreshCw,
  Package,
} from 'lucide-react';
import { getInventoryBatchesApi } from '@/lib/api/inventory';
import { useTranslation } from '@/components/common';

interface ProductBatchLotDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  outletId?: string | number;
}

export function ProductBatchLotDrawer({
  isOpen,
  onClose,
  outletId = 1,
}: ProductBatchLotDrawerProps) {
  const { translateText } = useTranslation();
  const [mounted, setMounted] = useState(false);
  const [batches, setBatches] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedLot, setCopiedLot] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      loadBatches();
    }
  }, [isOpen, outletId, activeFilter]);

  const loadBatches = async () => {
    try {
      setLoading(true);
      const res: any = await getInventoryBatchesApi({
        outlet_id: outletId,
        status: activeFilter !== 'all' ? activeFilter : undefined,
        search: searchQuery.trim() || undefined,
      });

      if (res?.status === 'success' && res.data) {
        setBatches(res.data.batches || []);
        setSummary(res.data);
      } else {
        setBatches([]);
      }
    } catch {
      setBatches([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadBatches();
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedLot(text);
    setTimeout(() => setCopiedLot(null), 2000);
  };

  if (!isOpen || !mounted || typeof window === 'undefined') return null;

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex justify-end select-none font-sans animate-in fade-in duration-150"
    >
      <div className="bg-white dark:bg-slate-900 w-full max-w-2xl h-full shadow-2xl border-l border-slate-200/90 dark:border-slate-800 flex flex-col animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base text-slate-900 dark:text-slate-100 tracking-tight">
                {translateText('Batch / Lot & FEFO Expiry Queue')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {translateText('First-Expired, First-Out (FEFO) priority tracking and perishable batch shelf-life monitoring')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Summary Metrics */}
        <div className="p-5 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0 text-xs">
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase block">
              {translateText('Total Batches')}
            </span>
            <span className="text-sm font-black text-slate-900 dark:text-slate-100">
              {summary.total_batches || batches.length}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
              {translateText('Active warehouse lots')}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 shadow-2xs">
            <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 uppercase block">
              {translateText('FEFO Priority 1')}
            </span>
            <span className="text-sm font-black text-amber-700 dark:text-amber-300">{summary.expiring_soon_count || 0}</span>
            <span className="text-[10px] text-amber-600 dark:text-amber-400 block mt-0.5">
              &le; 30 {translateText('days left')}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 shadow-2xs">
            <span className="text-[10px] font-bold text-rose-700 dark:text-rose-300 uppercase block">
              {translateText('Urgent Clearance')}
            </span>
            <span className="text-sm font-black text-rose-700 dark:text-rose-300">{summary.urgent_count || 0}</span>
            <span className="text-[10px] text-rose-600 dark:text-rose-400 block mt-0.5">
              &le; 7 {translateText('days left')}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase block">
              {translateText('Quarantined')}
            </span>
            <span className="text-sm font-black text-slate-800 dark:text-slate-100">{summary.quarantined_count || 0}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
              {translateText('Expired / Locked')}
            </span>
          </div>
        </div>

        {/* Filter Bar & Search */}
        <div className="p-4 space-y-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={translateText('Search by lot number, product name, SKU, or barcode...')}
              className="w-full pl-9 pr-24 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1 bg-brand hover:bg-brand-hover text-white font-bold text-[11px] rounded-lg cursor-pointer"
            >
              {translateText('Search')}
            </button>
          </form>

          {/* Filter Chips */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'All Lots' },
              { id: 'expiring_soon', label: 'FEFO Priority 1' },
              { id: 'urgent', label: 'Urgent (<7 Days)' },
              { id: 'quarantined', label: 'Quarantined (Expired)' },
              { id: 'fresh', label: 'Fresh Stock' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFilter(f.id)}
                className={`px-3 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                  activeFilter === f.id
                    ? 'bg-brand text-white shadow-2xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {translateText(f.label)}
              </button>
            ))}
          </div>
        </div>

        {/* Batches List Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-2 text-slate-400 dark:text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-brand" />
              <span className="text-xs font-bold">
                {translateText('Scanning warehouse lot queues...')}
              </span>
            </div>
          ) : batches.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-800/60 flex items-center justify-center mx-auto text-indigo-600 dark:text-indigo-400">
                <Package className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{translateText('No Batches Found')}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {translateText('No perishable inventory lots match the selected filter.')}
              </p>
            </div>
          ) : (
            batches.map((batch) => {
              const status = batch.fefo_status;
              const isQuarantined = status === 'quarantined';
              const isUrgent = status === 'urgent';
              const isSoon = status === 'expiring_soon';

              return (
                <div
                  key={batch.lot_number}
                  className={`p-4 rounded-2xl border transition-all space-y-2.5 ${
                    isQuarantined
                      ? 'bg-slate-100/90 dark:bg-slate-800/80 border-slate-300 dark:border-slate-700 ring-1 ring-slate-300 dark:ring-slate-700'
                      : isUrgent
                      ? 'bg-rose-50/60 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800/60 ring-1 ring-rose-300 dark:ring-rose-800/60'
                      : isSoon
                      ? 'bg-amber-50/60 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800/60 ring-1 ring-amber-300 dark:ring-amber-800/60'
                      : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black text-slate-900 dark:text-slate-100 tracking-wider">
                          {batch.lot_number}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(batch.lot_number)}
                          className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                          title={translateText('Copy Lot Number')}
                        >
                          {copiedLot === batch.lot_number ? (
                            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-slate-100 truncate">
                        {batch.product_name}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {translateText('SKU')}: {batch.sku || translateText('N/A')} &bull;{' '}
                        {translateText('Category')}: {batch.category_name || translateText('General')}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                          isQuarantined
                            ? 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-600'
                            : isUrgent
                            ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/60 animate-pulse'
                            : isSoon
                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
                            : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                        }`}
                      >
                        {isQuarantined && <Lock className="w-3 h-3" />}
                        {isUrgent && <AlertTriangle className="w-3 h-3 text-rose-600 dark:text-rose-400" />}
                        {isSoon && <ShieldAlert className="w-3 h-3 text-amber-600 dark:text-amber-400" />}
                        {!isQuarantined && !isUrgent && !isSoon && (
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        )}
                        <span>{batch.badge_text}</span>
                      </span>
                    </div>
                  </div>

                  {/* Batch Details Strip */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-700/80 flex items-center justify-between text-xs font-semibold">
                    <div className="flex items-center gap-4 text-slate-600 dark:text-slate-300">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                        <span>
                          {translateText('Expiry:')}{' '}
                          <strong>{batch.expiry_date || translateText('N/A')}</strong>
                        </span>
                      </span>
                      <span
                        className={`font-mono text-[11px] font-black ${
                          isQuarantined
                            ? 'text-slate-600 dark:text-slate-400'
                            : isUrgent
                            ? 'text-rose-600 dark:text-rose-400'
                            : isSoon
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {batch.days_left < 0
                          ? `${translateText('Expired')} (${Math.abs(batch.days_left)}${translateText('d ago')})`
                          : `${batch.days_left} ${translateText('days left')}`}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 block uppercase">
                        {translateText('On-Hand')}
                      </span>
                      <span className="font-mono font-black text-slate-900 dark:text-slate-100">
                        {batch.on_hand} {translateText('units')}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-2xl bg-brand hover:bg-brand-hover text-white text-xs font-bold transition-all cursor-pointer shadow-md"
          >
            {translateText('Close Batch Queue')}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

