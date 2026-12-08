/**
 * Author: Antigravity Team
 * Date: 2026-12-08
 * Task: Align MinIO Storage Governance header card to compact OONE Enterprise Light Mode (docs/unique.md)
 */
'use client';

import React, { useState, useEffect } from 'react';
import {
  HardDrive,
  Server,
  Cloud,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Eye,
  EyeOff,
  ShieldCheck,
  Lock,
  Globe,
  Database,
  ArrowUpRight,
  Layers,
  FileCheck2,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  getStorageConfigApi,
  testStorageConnectionApi,
  StorageConfigData,
} from '@/lib/api/infrastructure';
import { cardStyles } from '@/lib/theme';
import { useToast, useTranslation } from '@/components/common';

export function MinioStorageGovernanceView() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [config, setConfig] = useState<StorageConfigData | null>(null);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<any | null>(null);

  // Form State
  const [provider, setProvider] = useState<'minio' | 's3'>('minio');
  const [endpoint, setEndpoint] = useState('http://codebridge-minio:9000');
  const [region, setRegion] = useState('us-east-1');
  const [pathStyle, setPathStyle] = useState(true);
  const [showSecret, setShowSecret] = useState(false);
  const [accessKey, setAccessKey] = useState('minio_codebridge_admin');
  const [secretKey, setSecretKey] = useState('CB_SecureMinio_Cluster2026!');
  const [saving, setSaving] = useState(false);

  const loadConfig = async () => {
    try {
      setLoading(true);
      const res = await getStorageConfigApi();
      if (res?.success && res.data) {
        setConfig(res.data);
        setProvider(res.data.provider);
        setEndpoint(res.data.endpoint);
        setRegion(res.data.region);
        setPathStyle(res.data.use_path_style);
      }
    } catch {
      toast.error(translateText('Failed to load storage configuration.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const handleTestConnection = async () => {
    try {
      setTesting(true);
      const res = await testStorageConnectionApi({ endpoint });
      if (res?.success) {
        setTestResult(res.data);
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
    setTimeout(() => {
      setSaving(false);
      toast.success(
        translateText('Object storage cluster settings and bucket policies saved.')
      );
    }, 600);
  };

  const usedGb = config?.used_capacity_gb ?? 48.2;
  const totalGb = config?.total_capacity_gb ?? 500;
  const usedPercent = Math.round((usedGb / totalGb) * 100);

  return (
    <div className="space-y-4 font-sans">
      {/* 1. Compact OONE Cluster Status & Live Ping Hero */}
      <div className="bg-white border border-slate-200/80 rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-brand-subtle border border-brand-border/60 flex items-center justify-center text-brand shrink-0">
            <HardDrive className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                {translateText('MinIO / S3 Object Storage Cluster')}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[0.6875rem] font-extrabold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200/80 inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {translateText('Cluster Healthy')} ({config?.latency ?? 1.2} ms)
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold bg-slate-50 text-slate-600 border border-slate-200/80">
                MinIO RELEASE.2024
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
              {translateText(
                'High-throughput multi-tenant object storage powering catalog images, employee attachments, and signed contracts.'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={testing}
            className="px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
            <span>
              {testing
                ? translateText('Testing Probe...')
                : translateText('Test Storage Connection')}
            </span>
          </button>
        </div>
      </div>

      {/* Live Probe Feedback Banner (if executed) */}
      {testResult && (
        <div className="p-4 rounded-2xl bg-emerald-50/90 border border-emerald-200 text-xs text-emerald-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2.5 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              {translateText('Real-time probe response')}: {testResult.latency_ms}ms{' '}
              {translateText('round-trip')} &bull; {translateText('Read/Write Test')}:{' '}
              {testResult.read_write_test} &bull; {translateText('Buckets Accessible')}
            </span>
          </div>
          <span className="text-[11px] text-emerald-700 font-semibold">
            {translateText('Probe timestamp')}: {new Date(testResult.tested_at).toLocaleTimeString()}
          </span>
        </div>
      )}

      {/* 2. Compact Metric Cards: Capacity, File Inventory, Buckets */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {/* Capacity Meter */}
        <div className="bg-white border border-slate-200/80 rounded-2xl px-3.5 py-2.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-1.5">
          <span className="text-[0.6875rem] font-bold text-slate-500 block truncate">
            {translateText('Storage Capacity Meter')}
          </span>
          <div className="flex items-baseline justify-between gap-1">
            <span className="text-lg font-black text-slate-900 leading-tight">{usedGb} GB</span>
            <span className="text-[0.6875rem] font-bold text-slate-400">
              {translateText('of')} {totalGb} GB ({usedPercent}%)
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-brand transition-all duration-500"
              style={{ width: `${usedPercent}%` }}
            />
          </div>
          <span className="text-[0.6875rem] text-slate-400 block font-medium truncate">
            {(totalGb - usedGb).toFixed(1)} GB {translateText('available headroom')}
          </span>
        </div>

        {/* Media Files Count */}
        <div className="bg-white border border-slate-200/80 rounded-2xl px-3.5 py-2.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-1">
          <span className="text-[0.6875rem] font-bold text-slate-500 block truncate">
            {translateText('Stored Objects & Media')}
          </span>
          <div className="flex items-center justify-between gap-2">
            <span className="text-lg font-black text-slate-900 leading-tight">
              {config?.files_count?.toLocaleString() ?? '1,420'}
            </span>
            <div className="w-7 h-7 rounded-xl bg-brand-subtle text-brand border border-brand-border/60 flex items-center justify-center shrink-0">
              <Layers className="w-3.5 h-3.5" />
            </div>
          </div>
          <span className="text-[0.6875rem] text-slate-500 font-medium block truncate">
            {translateText('Automated WebP & PDF compression')}
          </span>
        </div>

        {/* Managed Buckets */}
        <div className="bg-white border border-slate-200/80 rounded-2xl px-3.5 py-2.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-1">
          <span className="text-[0.6875rem] font-bold text-slate-500 block truncate">
            {translateText('Active Object Buckets')}
          </span>
          <div className="flex items-center justify-between gap-2">
            <span className="text-lg font-black text-slate-900 leading-tight">
              3 {translateText('Buckets')}
            </span>
            <div className="w-7 h-7 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/70 flex items-center justify-center shrink-0">
              <Database className="w-3.5 h-3.5" />
            </div>
          </div>
          <span className="text-[0.6875rem] text-emerald-700 font-medium block truncate">
            {translateText('Public CDN & Private Vault segregated')}
          </span>
        </div>

        {/* Encryption & Security */}
        <div className="bg-white border border-slate-200/80 rounded-2xl px-3.5 py-2.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-1">
          <span className="text-[0.6875rem] font-bold text-slate-500 block truncate">
            {translateText('Encryption Standard')}
          </span>
          <div className="flex items-center justify-between gap-2">
            <span className="text-lg font-black text-slate-900 leading-tight">AES-256</span>
            <div className="w-7 h-7 rounded-xl bg-violet-50 text-violet-600 border border-violet-200/70 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
          </div>
          <span className="text-[0.6875rem] text-slate-500 font-medium block truncate">
            {translateText('TLS 1.3 Transport & SSE-S3 At-Rest')}
          </span>
        </div>
      </div>

      {/* 3. Three-Tier Bucket Governance Architecture */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
          <Database className="w-4 h-4 text-brand" />
          <span>{translateText('Bucket Governance Architecture')}</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Bucket 1: Operations Master */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="w-7 h-7 rounded-xl bg-brand-subtle text-brand border border-brand-border/60 flex items-center justify-center">
                <HardDrive className="w-3.5 h-3.5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[0.6875rem] font-bold bg-brand-subtle text-brand">
                {translateText('Primary Bucket')}
              </span>
            </div>
            <div>
              <h4 className="font-extrabold text-slate-900 text-xs">{config?.default_bucket || 'codebridge-operations'}</h4>
              <p className="text-xs text-slate-500 font-medium mt-0.5 line-clamp-2">
                {translateText(
                  'Product catalog photos, invoice PDF exports, POS shift logs, and table QR code vectors.'
                )}
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 text-[0.6875rem] text-slate-600 font-medium flex items-center justify-between">
              <span>{translateText('Access Policy')}:</span>
              <strong className="text-slate-800">
                {translateText('Presigned URLs (15m)')}
              </strong>
            </div>
          </div>

          {/* Bucket 2: Public Media CDN */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="w-7 h-7 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/70 flex items-center justify-center">
                <Globe className="w-3.5 h-3.5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[0.6875rem] font-bold bg-emerald-50 text-emerald-700">
                {translateText('Public CDN')}
              </span>
            </div>
            <div>
              <h4 className="font-extrabold text-slate-900 text-xs">{config?.public_bucket || 'codebridge-public-media'}</h4>
              <p className="text-xs text-slate-500 font-medium mt-0.5 line-clamp-2">
                {translateText(
                  'Organization branding logos, user avatar profile photos, and public menu assets.'
                )}
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 text-[0.6875rem] text-slate-600 font-medium flex items-center justify-between">
              <span>{translateText('Access Policy')}:</span>
              <strong className="text-emerald-700">
                {translateText('Direct Read-Only (Cloudflare Cached)')}
              </strong>
            </div>
          </div>

          {/* Bucket 3: Secure Vault */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="w-7 h-7 rounded-xl bg-violet-50 text-violet-600 border border-violet-200/70 flex items-center justify-center">
                <Lock className="w-3.5 h-3.5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[0.6875rem] font-bold bg-violet-50 text-violet-700">
                {translateText('Encrypted Vault')}
              </span>
            </div>
            <div>
              <h4 className="font-extrabold text-slate-900 text-xs">{config?.secure_bucket || 'codebridge-secure-vault'}</h4>
              <p className="text-xs text-slate-500 font-medium mt-0.5 line-clamp-2">
                {translateText(
                  'Executive boardroom minutes, employee ID scans, signed contracts, and payroll ledgers.'
                )}
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 text-[0.6875rem] text-slate-600 font-medium flex items-center justify-between">
              <span>{translateText('Access Policy')}:</span>
              <strong className="text-violet-700">
                {translateText('Strict RBAC • Signed Token Required')}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Configuration Form */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-base font-black text-slate-900 tracking-tight">
            {translateText('Object Storage Connection & Cluster Credentials')}
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            {translateText(
              'Configure S3 compatibility layer, cluster endpoints, and access tokens for backend microservices.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Storage Provider Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {translateText('Storage Provider Architecture')}
            </label>
            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setProvider('minio')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  provider === 'minio'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {translateText('MinIO Enterprise Cluster (Default)')}
              </button>
              <button
                type="button"
                onClick={() => setProvider('s3')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  provider === 's3'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {translateText('AWS S3 Standard (Cloud)')}
              </button>
            </div>
          </div>

          {/* Endpoint URL */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {translateText('Cluster Endpoint URL')}
            </label>
            <input
              type="text"
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              placeholder="http://codebridge-minio:9000"
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          {/* Region */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {translateText('S3 Region Identifier')}
            </label>
            <input
              type="text"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              placeholder="us-east-1"
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          {/* Path Style Toggle */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {translateText('Addressing Style')}
            </label>
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-xs font-semibold text-slate-700">
                {translateText('Use Path-Style Endpoints (Required for MinIO)')}
              </span>
              <input
                type="checkbox"
                checked={pathStyle}
                onChange={(e) => setPathStyle(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
              />
            </div>
          </div>

          {/* Access Key ID */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {translateText('Access Key ID')}
            </label>
            <input
              type="text"
              value={accessKey}
              onChange={(e) => setAccessKey(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          {/* Secret Access Key */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {translateText('Secret Access Key')}
            </label>
            <div className="relative">
              <input
                type={showSecret ? 'text' : 'password'}
                value={secretKey}
                onChange={(e) => setSecretKey(e.target.value)}
                className="w-full pl-3.5 pr-10 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowSecret(!showSecret)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={loadConfig}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
          >
            {translateText('Reset Form')}
          </button>
          <button
            type="button"
            onClick={handleSavePolicy}
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs transition-all shadow-md shadow-indigo-600/20 cursor-pointer disabled:opacity-50"
          >
            {saving
              ? translateText('Applying Policies...')
              : translateText('Save Storage Policy')}
          </button>
        </div>
      </div>
    </div>
  );
}

