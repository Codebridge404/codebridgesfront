/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Infrastructure view to match unique.md
 */

'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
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
    return 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30';
  }
  if (s === 'running' || s === 'queued' || s === 'pending' || s === 'in_progress') {
    return 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30';
  }
  if (s === 'failed' || s === 'error') {
    return 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30';
  }
  return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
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
      toast.success(res?.message || translateText('Snapshot job triggered successfully.'));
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
    <div className="space-y-3.5 w-full font-sans">
      {/* Control Grid: Trigger Snapshot + On-Demand Tenant Export */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
        {/* Trigger Snapshot */}
        <div className="relative overflow-hidden bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 space-y-3">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.08),transparent_58%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.14),transparent_62%)]" />
          <div className="relative flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/20">
              <DatabaseBackup className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-slate-900 dark:text-slate-50 truncate">
                {translateText('Trigger System Snapshot')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
                {translateText('Create encrypted database backups for platform services.')}
              </p>
            </div>
          </div>

          <div className="relative flex flex-col sm:flex-row gap-2">
            <select
              value={snapshotService}
              onChange={(e) => setSnapshotService(e.target.value as BackupServiceOption)}
              aria-label={translateText('Select backup service')}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/70 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              <option value="all">{translateText('All Services')}</option>
              <option value="auth-service">{translateText('Auth Service')}</option>
              <option value="operations-service">{translateText('Operations Service')}</option>
            </select>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={handleTriggerSnapshot}
              disabled={triggeringSnapshot}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-sm shadow-blue-600/20 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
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
            </motion.button>
          </div>
        </div>

        {/* On-Demand Tenant Export */}
        <form
          onSubmit={handleTriggerExport}
          className="relative overflow-hidden bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 space-y-3"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(124,58,237,0.08),transparent_58%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.14),transparent_62%)]" />
          <div className="relative flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-violet-600/20">
              <FileDown className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-slate-900 dark:text-slate-50 truncate">
                {translateText('On-Demand Tenant Export')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
                {translateText('Generate an isolated data archive package for a tenant ID.')}
              </p>
            </div>
          </div>

          <div className="relative flex flex-col sm:flex-row gap-2">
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
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/70 text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />

            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              disabled={exporting}
              className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 font-extrabold text-xs shadow-xs transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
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
            </motion.button>
          </div>

          {exportError && (
            <p className="relative text-[11px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{exportError}</span>
            </p>
          )}
        </form>
      </div>

      {/* Backups Table Card */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Archive className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm font-black text-slate-900 dark:text-slate-50">
              {translateText('System Backups & Snapshots')}
            </h2>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono tabular-nums">
              {backups.length}
            </span>
          </div>

          <button
            type="button"
            onClick={loadBackups}
            disabled={loading}
            className="px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{translateText('Refresh')}</span>
          </button>
        </div>

        {error && (
          <div className="m-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="break-words">{error}</span>
            </div>
            <button
              type="button"
              onClick={loadBackups}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-bold text-[11px] hover:bg-rose-100 dark:hover:bg-rose-500/20 cursor-pointer shrink-0"
            >
              {translateText('Retry')}
            </button>
          </div>
        )}

        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/90 dark:bg-slate-900/70 border-b border-slate-200/80 dark:border-slate-800 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="px-4 py-2.5">{translateText('Service')}</th>
                <th className="px-4 py-2.5">{translateText('Type')}</th>
                <th className="px-4 py-2.5">{translateText('Status')}</th>
                <th className="px-4 py-2.5">{translateText('Timestamps')}</th>
                <th className="px-4 py-2.5">{translateText('Size')}</th>
                <th className="px-4 py-2.5">{translateText('SHA-256')}</th>
                <th className="px-4 py-2.5 text-right">{translateText('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-slate-400 dark:text-slate-500 font-semibold"
                  >
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
                      <span>{translateText('Loading backup runs...')}</span>
                    </div>
                  </td>
                </tr>
              ) : backups.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-slate-400 dark:text-slate-500 font-semibold"
                  >
                    {translateText('No backup snapshots recorded yet.')}
                  </td>
                </tr>
              ) : (
                backups.map((run) => {
                  const canDownload =
                    Boolean(run.file_path) && run.status.toLowerCase() !== 'failed';
                  const shortSha = run.sha256 ? `${run.sha256.slice(0, 12)}…` : '—';
                  return (
                    <tr
                      key={run.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="px-4 py-2.5">
                        <div className="font-bold text-slate-900 dark:text-slate-50">
                          {run.service}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 dark:text-slate-500 truncate max-w-[160px]">
                          #{run.id} · {run.uuid.slice(0, 8)}
                        </div>
                        {run.error_message && (
                          <div className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold mt-0.5 max-w-xs break-words">
                            {run.error_message}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-[10px] uppercase">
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
                      <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                        <div>
                          <span className="text-slate-400 dark:text-slate-500">
                            {translateText('Started')}:
                          </span>{' '}
                          {run.started_at
                            ? new Date(run.started_at).toLocaleString()
                            : run.created_at
                              ? new Date(run.created_at).toLocaleString()
                              : '—'}
                        </div>
                        {run.completed_at && (
                          <div>
                            <span className="text-slate-400 dark:text-slate-500">
                              {translateText('Done')}:
                            </span>{' '}
                            {new Date(run.completed_at).toLocaleString()}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-mono font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap tabular-nums">
                        {formatBytes(run.size_bytes)}
                      </td>
                      <td className="px-4 py-2.5">
                        {run.sha256 ? (
                          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                            <span title={run.sha256}>{shortSha}</span>
                            <button
                              type="button"
                              onClick={() => handleCopySha(run)}
                              aria-label={translateText('Copy SHA-256 checksum')}
                              className="p-1 rounded-md text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              {copiedId === run.id ? (
                                <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500 font-mono">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDownload(run)}
                          disabled={!canDownload || downloadingId === run.id}
                          className="px-2.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-600 text-blue-700 dark:text-blue-300 hover:text-white border border-blue-200/60 dark:border-blue-500/30 text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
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
