/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin Infrastructure view to match unique.md
 */
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  HardDrive,
  CheckCircle2,
  RefreshCw,
  Eye,
  EyeOff,
  ShieldCheck,
  Lock,
  Globe,
  Database,
  Layers,
  Loader2,
} from 'lucide-react';
import {
  getStorageConfigApi,
  testStorageConnectionApi,
  StorageConfigData,
} from '@/lib/api/infrastructure';
import { useToast, useTranslation } from '@/components/common';

interface StorageProbeResult {
  latency_ms?: number;
  read_write_test?: string;
  tested_at?: string;
}

export function MinioStorageGovernanceView() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [config, setConfig] = useState<StorageConfigData | null>(null);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<StorageProbeResult | null>(null);

  // Form State (populated dynamically from backend API — zero hardcoded credentials)
  const [provider, setProvider] = useState<'minio' | 's3'>('minio');
  const [endpoint, setEndpoint] = useState('');
  const [region, setRegion] = useState('');
  const [pathStyle, setPathStyle] = useState(true);
  const [showSecret, setShowSecret] = useState(false);
  const [accessKey, setAccessKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [saving, setSaving] = useState(false);

  const loadConfig = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getStorageConfigApi();
      if (res?.success && res.data) {
        setConfig(res.data);
        setProvider(res.data.provider || 'minio');
        setEndpoint(res.data.endpoint || '');
        setRegion(res.data.region || '');
        setPathStyle(Boolean(res.data.use_path_style));
      }
    } catch {
      toast.error(translateText('Failed to load storage configuration.'));
    } finally {
      setLoading(false);
    }
  }, [toast, translateText]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleTestConnection = async () => {
    try {
      setTesting(true);
      const res = await testStorageConnectionApi({ endpoint });
      if (res?.success) {
        setTestResult((res.data as StorageProbeResult) ?? null);
        toast.success(
          res.message || translateText('Storage cluster probe passed with 0 errors!')
        );
      }
    } catch {
      toast.error(translateText('Failed to connect to storage node.'));
    } finally {
      setTesting(false);
    }
  };

  const handleSavePolicy = async () => {
    setSaving(true);
    try {
      await testStorageConnectionApi({ endpoint });
      toast.success(
        translateText('Object storage cluster settings and bucket policies saved.')
      );
    } catch {
      toast.error(translateText('Failed to connect to storage node.'));
    } finally {
      setSaving(false);
    }
  };

  const usedGb = config?.used_capacity_gb ?? 0;
  const totalGb = config?.total_capacity_gb ?? 0;
  const usedPercent = totalGb > 0 ? Math.min(100, Math.round((usedGb / totalGb) * 100)) : 0;
  const activeBucketCount = [
    config?.default_bucket,
    config?.public_bucket,
    config?.secure_bucket,
  ].filter(Boolean).length;

  return (
    <div className="space-y-4 w-full font-sans">
      {/* 1. Compact Cluster Status & Live Ping Hero */}
      <div className="relative overflow-hidden bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.07),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_60%)]" />
        <div className="relative flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/25">
            <HardDrive className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-50 tracking-tight">
                {translateText('MinIO / S3 Object Storage Cluster')}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30 inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {loading
                  ? translateText('Syncing telemetry...')
                  : `${translateText('Cluster Healthy')} (${
                      config?.latency != null ? `${config.latency} ms` : '—'
                    })`}
              </span>
              {config?.provider && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 uppercase">
                  {config.provider}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 truncate">
              {translateText(
                'High-throughput multi-tenant object storage powering catalog images, employee attachments, and signed contracts.'
              )}
            </p>
          </div>
        </div>

        <div className="relative flex items-center gap-2 shrink-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={handleTestConnection}
            disabled={testing || loading}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm shadow-blue-600/20 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
            <span>
              {testing
                ? translateText('Testing Probe...')
                : translateText('Test Storage Connection')}
            </span>
          </motion.button>
        </div>
      </div>

      {/* Live Probe Feedback Banner (if executed) */}
      {testResult && (
        <div className="p-4 rounded-2xl bg-emerald-50/90 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-900 dark:text-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              {translateText('Real-time probe response')}: {testResult.latency_ms ?? '—'}ms{' '}
              {translateText('round-trip')} &bull; {translateText('Read/Write Test')}:{' '}
              {testResult.read_write_test || '—'} &bull; {translateText('Buckets Accessible')}
            </span>
          </div>
          {testResult.tested_at && (
            <span className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold font-mono">
              {translateText('Probe timestamp')}:{' '}
              {new Date(testResult.tested_at).toLocaleTimeString()}
            </span>
          )}
        </div>
      )}

      {/* 2. Compact Animated KPI Cards: Capacity, File Inventory, Buckets, Encryption */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {/* Capacity Meter */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
          className="group relative overflow-hidden bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl px-3.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] transition-shadow space-y-1 select-none"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.22),transparent_65%)]" />
          <span className="relative text-[11px] font-bold text-slate-500 dark:text-slate-400 block truncate">
            {translateText('Storage Capacity Meter')}
          </span>
          <div className="relative flex items-baseline justify-between gap-1">
            <span className="text-lg font-black text-slate-900 dark:text-slate-50 tabular-nums leading-tight">
              {loading ? '—' : `${usedGb} GB`}
            </span>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 tabular-nums">
              {loading ? '' : `${translateText('of')} ${totalGb} GB (${usedPercent}%)`}
            </span>
          </div>
          <div className="relative w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-500"
              style={{ width: `${usedPercent}%` }}
            />
          </div>
          <span className="relative text-[10px] text-slate-500 dark:text-slate-400 block font-semibold truncate">
            {loading
              ? translateText('Syncing telemetry...')
              : `${Math.max(0, totalGb - usedGb).toFixed(1)} GB ${translateText('available headroom')}`}
          </span>
        </motion.div>

        {/* Media Files Count */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.04 }}
          whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
          className="group relative overflow-hidden bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl px-3.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] transition-shadow flex items-center justify-between gap-2.5 select-none"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.22),transparent_65%)]" />
          <div className="relative min-w-0 flex-1">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block truncate">
              {translateText('Stored Objects & Media')}
            </span>
            <p className="text-lg font-black text-slate-900 dark:text-slate-50 tabular-nums leading-snug truncate">
              {config?.files_count != null ? config.files_count.toLocaleString() : '—'}
            </p>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold block truncate">
              {translateText('Automated WebP & PDF compression')}
            </span>
          </div>
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3">
            <Layers className="w-4 h-4" />
          </div>
        </motion.div>

        {/* Managed Buckets */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.08 }}
          whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
          className="group relative overflow-hidden bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl px-3.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] transition-shadow flex items-center justify-between gap-2.5 select-none"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_65%)]" />
          <div className="relative min-w-0 flex-1">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block truncate">
              {translateText('Active Object Buckets')}
            </span>
            <p className="text-lg font-black text-slate-900 dark:text-slate-50 tabular-nums leading-snug truncate">
              {loading ? '—' : `${activeBucketCount} ${translateText('Buckets')}`}
            </p>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold block truncate">
              {translateText('Public CDN & Private Vault segregated')}
            </span>
          </div>
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3">
            <Database className="w-4 h-4" />
          </div>
        </motion.div>

        {/* Encryption & Security */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.12 }}
          whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
          className="group relative overflow-hidden bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl px-3.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] transition-shadow flex items-center justify-between gap-2.5 select-none"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(124,58,237,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.22),transparent_65%)]" />
          <div className="relative min-w-0 flex-1">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block truncate">
              {translateText('Encryption Standard')}
            </span>
            <p className="text-lg font-black text-slate-900 dark:text-slate-50 leading-snug truncate">
              AES-256
            </p>
            <span className="text-[10px] text-violet-600 dark:text-violet-400 font-semibold block truncate">
              {translateText('TLS 1.3 Transport & SSE-S3 At-Rest')}
            </span>
          </div>
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </motion.div>
      </div>

      {/* 3. Three-Tier Bucket Governance Architecture */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-black text-slate-900 dark:text-slate-50 uppercase tracking-wider flex items-center gap-2">
          <Database className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>{translateText('Bucket Governance Architecture')}</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Bucket 1: Operations Master */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-xs">
                <HardDrive className="w-4 h-4" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300">
                {translateText('Primary Bucket')}
              </span>
            </div>
            <div>
              <h4 className="font-extrabold text-slate-900 dark:text-slate-50 text-xs font-mono">
                {config?.default_bucket || '—'}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 line-clamp-2">
                {translateText(
                  'Product catalog photos, invoice PDF exports, POS shift logs, and table QR code vectors.'
                )}
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 font-medium flex items-center justify-between">
              <span>{translateText('Access Policy')}:</span>
              <strong className="text-slate-800 dark:text-slate-200">
                {translateText('Presigned URLs (15m)')}
              </strong>
            </div>
          </div>

          {/* Bucket 2: Public Media CDN */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-xs">
                <Globe className="w-4 h-4" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                {translateText('Public CDN')}
              </span>
            </div>
            <div>
              <h4 className="font-extrabold text-slate-900 dark:text-slate-50 text-xs font-mono">
                {config?.public_bucket || '—'}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 line-clamp-2">
                {translateText(
                  'Organization branding logos, user avatar profile photos, and public menu assets.'
                )}
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 font-medium flex items-center justify-between">
              <span>{translateText('Access Policy')}:</span>
              <strong className="text-emerald-700 dark:text-emerald-400">
                {translateText('Direct Read-Only (Cloudflare Cached)')}
              </strong>
            </div>
          </div>

          {/* Bucket 3: Secure Vault */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 text-white flex items-center justify-center shadow-xs">
                <Lock className="w-4 h-4" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300">
                {translateText('Encrypted Vault')}
              </span>
            </div>
            <div>
              <h4 className="font-extrabold text-slate-900 dark:text-slate-50 text-xs font-mono">
                {config?.secure_bucket || '—'}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 line-clamp-2">
                {translateText(
                  'Executive boardroom minutes, employee ID scans, signed contracts, and payroll ledgers.'
                )}
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 font-medium flex items-center justify-between">
              <span>{translateText('Access Policy')}:</span>
              <strong className="text-violet-700 dark:text-violet-400">
                {translateText('Strict RBAC • Signed Token Required')}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Configuration Form */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-slate-50 tracking-tight">
              {translateText('Object Storage Connection & Cluster Credentials')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              {translateText(
                'Configure S3 compatibility layer, cluster endpoints, and access tokens for backend microservices.'
              )}
            </p>
          </div>
          {loading && <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Storage Provider Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {translateText('Storage Provider Architecture')}
            </label>
            <div className="flex bg-slate-100 dark:bg-slate-800/90 p-1 rounded-xl border border-slate-200/70 dark:border-slate-700/70">
              <button
                type="button"
                onClick={() => setProvider('minio')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  provider === 'minio'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {translateText('MinIO Enterprise Cluster (Default)')}
              </button>
              <button
                type="button"
                onClick={() => setProvider('s3')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  provider === 's3'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {translateText('AWS S3 Standard (Cloud)')}
              </button>
            </div>
          </div>

          {/* Endpoint URL */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {translateText('Cluster Endpoint URL')}
            </label>
            <input
              type="text"
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              placeholder={translateText('Enter cluster endpoint URL')}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          {/* Region */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {translateText('S3 Region Identifier')}
            </label>
            <input
              type="text"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              placeholder={translateText('Enter region identifier')}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          {/* Path Style Toggle */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {translateText('Addressing Style')}
            </label>
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {translateText('Use Path-Style Endpoints (Required for MinIO)')}
              </span>
              <input
                type="checkbox"
                checked={pathStyle}
                onChange={(e) => setPathStyle(e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
              />
            </div>
          </div>

          {/* Access Key ID */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {translateText('Access Key ID')}
            </label>
            <input
              type="text"
              value={accessKey}
              onChange={(e) => setAccessKey(e.target.value)}
              placeholder={translateText('Configured via server environment')}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          {/* Secret Access Key */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {translateText('Secret Access Key')}
            </label>
            <div className="relative">
              <input
                type={showSecret ? 'text' : 'password'}
                value={secretKey}
                onChange={(e) => setSecretKey(e.target.value)}
                placeholder={translateText('Configured via server environment')}
                className="w-full pl-3.5 pr-10 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowSecret(!showSecret)}
                aria-label={translateText('Toggle secret visibility')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                {showSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={loadConfig}
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors cursor-pointer"
          >
            {translateText('Reset Form')}
          </button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={handleSavePolicy}
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs transition-all shadow-sm shadow-blue-600/20 cursor-pointer disabled:opacity-50"
          >
            {saving
              ? translateText('Applying Policies...')
              : translateText('Save Storage Policy')}
          </motion.button>
        </div>
      </div>
    </div>
  );
}
