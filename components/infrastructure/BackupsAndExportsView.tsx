/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: SuperAdmin Frontend Part B - FE #20 & #39 System Backups, Snapshots & Tenant Export Console
 */

'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Archive,
  RefreshCw,
  Download,
  Play,
  DatabaseBackup,
  FileDown,
  Loader2,
  AlertCircle,
  Copy,
  Check,
} from 'lucide-react';
import { useTranslation, useToast } from '@/components/common';
import {
  PlatformBackupRun,
  getInfrastructureBackupsApi,
  triggerInfrastructureBackupApi,
  downloadInfrastructureBackupApi,
  triggerSuperAdminTenantExportApi,
} from '@/lib/api/superAdminSuite';

type BackupServiceOption = 'all' | 'auth-service' | 'operations-service';

function formatBytes(bytes: number | null): string {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes) || bytes < 0) {
    return '—';
  }
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exp);
  return `${value >= 100 || exp === 0 ? value.toFixed(0) : value.toFixed(2)} ${units[exp]}`;
}

function getStatusBadgeClass(status: string): string {
  const s = status.toLowerCase();
  if (s === 'completed' || s === 'success' || s === 'verified' || s === 'ready') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (s === 'running' || s === 'queued' || s === 'pending' || s === 'in_progress') {
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }
  if (s === 'failed' || s === 'error') {
    return 'bg-rose-50 text-rose-700 border-rose-200';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

export function BackupsAndExportsView() {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [backups, setBackups] = useState<PlatformBackupRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [snapshotService, setSnapshotService] = useState<BackupServiceOption>('all');
  const [triggeringSnapshot, setTriggeringSnapshot] = useState(false);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const [exportTenantId, setExportTenantId] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadBackups = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError('');
    try {
      const res = await getInfrastructureBackupsApi();
      if (!mountedRef.current || reqId !== requestIdRef.current) return;
      setBackups(Array.isArray(res?.data) ? res.data : []);
    } catch (err: unknown) {
      if (!mountedRef.current || reqId !== requestIdRef.current) return;
      setBackups([]);
      setError(
        err instanceof Error
          ? err.message
          : translateText('Failed to load backup snapshots.')
      );
    } finally {
      if (mountedRef.current && reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [translateText]);

  useEffect(() => {
    loadBackups();
  }, [loadBackups]);

  const handleTriggerSnapshot = async () => {
    if (triggeringSnapshot) return;
    setTriggeringSnapshot(true);
    try {
      const res = (await triggerInfrastructureBackupApi({
        service: snapshotService,
        backup_type: 'manual',
      })) as { message?: string } | null;
      toast.success(
        res?.message || translateText('Snapshot job triggered successfully.')
      );
      await loadBackups();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : translateText('Failed to trigger snapshot.')
      );
    } finally {
      if (mountedRef.current) setTriggeringSnapshot(false);
    }
  };

  const handleDownload = async (run: PlatformBackupRun) => {
    if (downloadingId !== null) return;
    setDownloadingId(run.id);
    try {
      const safeName = run.file_path
        ? run.file_path.split(/[/\\]/).pop() || `${run.service}-backup-${run.id}.enc`
        : `${run.service}-backup-${run.id}.enc`;
      await downloadInfrastructureBackupApi(run.id, safeName);
      toast.success(translateText('Backup download started.'));
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : translateText('Backup download unavailable.')
      );
    } finally {
      if (mountedRef.current) setDownloadingId(null);
    }
  };

  const handleCopySha = async (run: PlatformBackupRun) => {
    if (!run.sha256) return;
    try {
      await navigator.clipboard.writeText(run.sha256);
      setCopiedId(run.id);
      toast.success(translateText('SHA-256 checksum copied.'));
      setTimeout(() => {
        if (mountedRef.current) {
          setCopiedId((prev) => (prev === run.id ? null : prev));
        }
      }, 2000);
    } catch {
      toast.error(translateText('Unable to copy checksum.'));
    }
  };

  const handleTriggerExport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (exporting) return;

    const trimmed = exportTenantId.trim();
    const parsed = Number.parseInt(trimmed, 10);
    if (!/^\d+$/.test(trimmed) || !Number.isFinite(parsed) || parsed < 1) {
      setExportError(translateText('Enter a valid numeric Tenant ID (minimum 1).'));
      return;
    }

    setExporting(true);
    setExportError('');
    try {
      const res = (await triggerSuperAdminTenantExportApi(parsed)) as { message?: string } | null;
      toast.success(
        res?.message || translateText('Tenant export job queued successfully.')
      );
      setExportTenantId('');
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : translateText('Failed to generate tenant export.');
      setExportError(msg);
      toast.error(msg);
    } finally {
      if (mountedRef.current) setExporting(false);
    }
  };

  return (
    <div className="space-y-3.5 font-sans">
      {/* Control Grid: Trigger Snapshot + On-Demand Tenant Export */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
        {/* Trigger Snapshot */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-brand-subtle text-brand border border-brand-border/60 flex items-center justify-center shrink-0">
              <DatabaseBackup className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-slate-900 truncate">
                {translateText('Trigger System Snapshot')}
              </h2>
              <p className="text-xs text-slate-500 font-medium truncate">
                {translateText('Create encrypted database backups for platform services.')}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={snapshotService}
              onChange={(e) => setSnapshotService(e.target.value as BackupServiceOption)}
              aria-label={translateText('Select backup service')}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand/40"
            >
              <option value="all">{translateText('All Services')}</option>
              <option value="auth-service">{translateText('Auth Service')}</option>
              <option value="operations-service">{translateText('Operations Service')}</option>
            </select>

            <button
              type="button"
              onClick={handleTriggerSnapshot}
              disabled={triggeringSnapshot}
              className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold text-xs shadow-xs transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
            >
              {triggeringSnapshot ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span>
                {triggeringSnapshot
                  ? translateText('Triggering...')
                  : translateText('Trigger Snapshot')}
              </span>
            </button>
          </div>
        </div>

        {/* On-Demand Tenant Export */}
        <form
          onSubmit={handleTriggerExport}
          className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-brand-subtle text-brand border border-brand-border/60 flex items-center justify-center shrink-0">
              <FileDown className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-slate-900 truncate">
                {translateText('On-Demand Tenant Export')}
              </h2>
              <p className="text-xs text-slate-500 font-medium truncate">
                {translateText('Generate an isolated data archive package for a tenant ID.')}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="number"
              min={1}
              step={1}
              value={exportTenantId}
              onChange={(e) => {
                setExportTenantId(e.target.value);
                if (exportError) setExportError('');
              }}
              placeholder={translateText('Numeric Tenant ID (min 1)')}
              aria-label={translateText('Tenant ID')}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand/40"
            />

            <button
              type="submit"
              disabled={exporting}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-xs transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
            >
              {exporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileDown className="w-3.5 h-3.5" />
              )}
              <span>
                {exporting
                  ? translateText('Generating...')
                  : translateText('Generate Export')}
              </span>
            </button>
          </div>

          {exportError && (
            <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{exportError}</span>
            </p>
          )}
        </form>
      </div>

      {/* Backups Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Archive className="w-4 h-4 text-brand" />
            <h2 className="text-sm font-black text-slate-900">
              {translateText('System Backups & Snapshots')}
            </h2>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono">
              {backups.length}
            </span>
          </div>

          <button
            type="button"
            onClick={loadBackups}
            disabled={loading}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{translateText('Refresh')}</span>
          </button>
        </div>

        {error && (
          <div className="m-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="break-words">{error}</span>
            </div>
            <button
              type="button"
              onClick={loadBackups}
              className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-bold text-[11px] hover:bg-rose-100 cursor-pointer shrink-0"
            >
              {translateText('Retry')}
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <th className="px-4 py-2.5">{translateText('Service')}</th>
                <th className="px-4 py-2.5">{translateText('Type')}</th>
                <th className="px-4 py-2.5">{translateText('Status')}</th>
                <th className="px-4 py-2.5">{translateText('Timestamps')}</th>
                <th className="px-4 py-2.5">{translateText('Size')}</th>
                <th className="px-4 py-2.5">{translateText('SHA-256')}</th>
                <th className="px-4 py-2.5 text-right">{translateText('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400 font-semibold">
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-brand" />
                      <span>{translateText('Loading backup runs...')}</span>
                    </div>
                  </td>
                </tr>
              ) : backups.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400 font-semibold">
                    {translateText('No backup snapshots recorded yet.')}
                  </td>
                </tr>
              ) : (
                backups.map((run) => {
                  const canDownload = Boolean(run.file_path) && run.status.toLowerCase() !== 'failed';
                  const shortSha = run.sha256 ? `${run.sha256.slice(0, 12)}…` : '—';
                  return (
                    <tr key={run.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5">
                        <div className="font-bold text-slate-900">{run.service}</div>
                        <div className="text-[11px] font-mono text-slate-400 truncate max-w-[160px]">
                          #{run.id} · {run.uuid.slice(0, 8)}
                        </div>
                        {run.error_message && (
                          <div className="text-[11px] text-rose-600 font-semibold mt-0.5 max-w-xs break-words">
                            {run.error_message}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-bold text-[10px] uppercase">
                          {translateText(run.backup_type)}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${getStatusBadgeClass(
                            run.status
                          )}`}
                        >
                          {translateText(run.status)}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600 space-y-0.5">
                        <div>
                          <span className="text-slate-400">{translateText('Started')}:</span>{' '}
                          {run.started_at
                            ? new Date(run.started_at).toLocaleString()
                            : run.created_at
                              ? new Date(run.created_at).toLocaleString()
                              : '—'}
                        </div>
                        {run.completed_at && (
                          <div>
                            <span className="text-slate-400">{translateText('Done')}:</span>{' '}
                            {new Date(run.completed_at).toLocaleString()}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-mono font-semibold text-slate-700 whitespace-nowrap">
                        {formatBytes(run.size_bytes)}
                      </td>
                      <td className="px-4 py-2.5">
                        {run.sha256 ? (
                          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-700">
                            <span title={run.sha256}>{shortSha}</span>
                            <button
                              type="button"
                              onClick={() => handleCopySha(run)}
                              aria-label={translateText('Copy SHA-256 checksum')}
                              className="p-1 rounded-md text-slate-400 hover:text-brand hover:bg-slate-100 cursor-pointer"
                            >
                              {copiedId === run.id ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400 font-mono">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDownload(run)}
                          disabled={!canDownload || downloadingId === run.id}
                          className="px-2.5 py-1.5 rounded-xl bg-brand-subtle hover:bg-brand text-brand hover:text-white border border-brand-border/60 text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          {downloadingId === run.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          <span>{translateText('Download')}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
