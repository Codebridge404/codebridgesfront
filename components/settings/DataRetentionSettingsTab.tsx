/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 1 — Super Admin Frontend Enhancements (#46-#48)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Database,
  Archive,
  Clock,
  Save,
  Loader2,
  CheckCircle2,
  Eye,
  AlertCircle,
  RefreshCw,
  ShieldAlert,
  Activity,
  FileText,
  Building2,
} from 'lucide-react';
import { PlatformSettings } from '@/lib/platformSettings';
import { useTranslation, useToast } from '@/components/common';
import { StepUpReauthModal } from '@/components/security/StepUpReauthModal';
import {
  getRetentionPoliciesApi,
  updateRetentionPoliciesApi,
  RetentionPolicyItem,
} from '@/lib/api';

interface DataRetentionSettingsTabProps {
  settings?: PlatformSettings;
  onChange?: <K extends keyof PlatformSettings>(key: K, value: PlatformSettings[K]) => void;
  saving?: boolean;
  saved?: boolean;
  onSave?: (e: React.FormEvent) => void;
}

const DOMAIN_META: Record<
  RetentionPolicyItem['domain'],
  {
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  audit_logs: {
    title: 'Audit Logs',
    description: 'Platform and tenant administrative audit trail records.',
    icon: FileText,
  },
  api_request_logs: {
    title: 'API Request Logs',
    description: 'HTTP telemetry, API gateway traces, and latency logs.',
    icon: Activity,
  },
  security_events: {
    title: 'Security Events',
    description: 'Authentication anomalies, lockouts, and step-up verification logs.',
    icon: ShieldAlert,
  },
  inactive_tenants: {
    title: 'Inactive Tenants',
    description: 'Dormant or terminated tenant workspace archives eligible for cleanup.',
    icon: Building2,
  },
};

const RETENTION_PRESETS = [30, 90, 180, 365] as const;

export function DataRetentionSettingsTab(_props: DataRetentionSettingsTabProps) {
  const { translateText } = useTranslation();
  const toast = useToast();

  const [policies, setPolicies] = useState<RetentionPolicyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [dryRunCounts, setDryRunCounts] = useState<Record<string, number> | null>(null);
  const [pendingAction, setPendingAction] = useState<'dry_run' | 'save' | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadPolicies = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await getRetentionPoliciesApi();
      if (res?.success && Array.isArray(res.data)) {
        setPolicies(res.data);
      } else {
        setLoadError(translateText('Failed to load cross-tenant retention policies.'));
      }
    } catch {
      setLoadError(translateText('Unable to fetch data retention policies from server.'));
    } finally {
      setLoading(false);
    }
  }, [translateText]);

  useEffect(() => {
    loadPolicies();
  }, [loadPolicies]);

  const updatePolicyField = <K extends keyof RetentionPolicyItem>(
    domain: RetentionPolicyItem['domain'],
    field: K,
    value: RetentionPolicyItem[K]
  ) => {
    setPolicies((prev) =>
      prev.map((item) => (item.domain === domain ? { ...item, [field]: value } : item))
    );
  };

  const handleVerifiedAction = async (grantToken: string) => {
    const mode = pendingAction;
    setPendingAction(null);
    if (!mode) return;

    setSubmitting(true);
    try {
      const payload = {
        policies: policies.map((p) => ({
          domain: p.domain,
          retention_days: Math.max(1, Number(p.retention_days) || 30),
          archive_before_delete: Boolean(p.archive_before_delete),
          is_enabled: Boolean(p.is_enabled),
        })),
        dry_run: mode === 'dry_run',
      };

      const res = await updateRetentionPoliciesApi(payload, grantToken);
      if (res?.success) {
        if (Array.isArray(res.data)) {
          setPolicies(res.data);
        }
        if (res.eligible_for_pruning) {
          setDryRunCounts(res.eligible_for_pruning);
        }

        if (mode === 'dry_run') {
          const totalEligible = Object.values(res.eligible_for_pruning || {}).reduce(
            (sum, n) => sum + (Number(n) || 0),
            0
          );
          toast.success(
            `${translateText('Dry-run preview complete:')} ${totalEligible.toLocaleString()} ${translateText('records eligible for pruning.')}`
          );
        } else {
          toast.success(translateText('Data retention policies saved successfully.'));
        }
      } else {
        toast.error(
          mode === 'dry_run'
            ? translateText('Failed to execute dry-run pruning preview.')
            : translateText('Failed to save data retention policies.')
        );
      }
    } catch {
      toast.error(
        mode === 'dry_run'
          ? translateText('Error executing dry-run pruning preview.')
          : translateText('Error saving data retention policies.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const totalDryRunEligible = dryRunCounts
    ? Object.values(dryRunCounts).reduce((sum, n) => sum + (Number(n) || 0), 0)
    : 0;

  return (
    <div className="space-y-5">
      <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] dark:shadow-none space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Database className="w-4 h-4" />
              </span>
              <span>{translateText('Cross-Tenant Data Retention & Pruning Governance')}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {translateText(
                'Configure per-domain retention windows, archival safeguards, and run non-destructive dry-run pruning previews.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={loadPolicies}
            disabled={loading || submitting}
            className="px-3.5 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-blue-600 dark:text-blue-400 ${loading ? 'animate-spin' : ''}`} />
            <span>{translateText('Refresh')}</span>
          </button>
        </div>

        {/* Dry-Run Preview Summary Banner */}
        {dryRunCounts && (
          <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200/80 dark:border-blue-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-extrabold text-blue-950 dark:text-blue-200">
                  {translateText('Dry-Run Pruning Preview Results')}
                </p>
                <p className="text-[11px] text-blue-800/90 dark:text-blue-300/90 font-medium mt-0.5">
                  {translateText('No records were deleted. Total records eligible across all domains:')}{' '}
                  <span className="font-mono font-black tabular-nums">
                    {totalDryRunEligible.toLocaleString()}
                  </span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDryRunCounts(null)}
              className="text-xs font-bold text-blue-700 dark:text-blue-300 hover:underline cursor-pointer self-end sm:self-auto"
            >
              {translateText('Dismiss')}
            </button>
          </div>
        )}

        {/* Loading / Error / Domain List */}
        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2.5 text-xs font-bold text-slate-500 dark:text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
            <span>{translateText('Loading retention policies...')}</span>
          </div>
        ) : loadError ? (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200/80 dark:border-rose-500/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={loadPolicies}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer shrink-0"
            >
              {translateText('Retry')}
            </button>
          </div>
        ) : policies.length === 0 ? (
          <div className="py-10 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
            {translateText('No retention policies configured yet.')}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {policies.map((policy) => {
              const meta = DOMAIN_META[policy.domain] || {
                title: policy.domain,
                description: '',
                icon: Database,
              };
              const Icon = meta.icon;
              const eligibleCount = dryRunCounts?.[policy.domain];

              return (
                <div
                  key={policy.domain}
                  className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-3.5"
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
                            {translateText(meta.title)}
                          </h3>
                          {eligibleCount !== undefined && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 tabular-nums">
                              {eligibleCount.toLocaleString()} {translateText('eligible')}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                          {translateText(meta.description)}
                        </p>
                      </div>
                    </div>

                    {/* Enable Policy Switch */}
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={policy.is_enabled}
                        onChange={(e) =>
                          updatePolicyField(policy.domain, 'is_enabled', e.target.checked)
                        }
                        aria-label={`${translateText('Enable')} ${translateText(meta.title)}`}
                        className="sr-only peer"
                      />
                      <div className="w-10 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-600/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 dark:after:border-slate-600 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600" />
                    </label>
                  </div>

                  {/* Retention Days Input + Quick Presets */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor={`retention-days-${policy.domain}`}
                      className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
                    >
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{translateText('Retention Window (Days)')}</span>
                    </label>
                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        id={`retention-days-${policy.domain}`}
                        type="number"
                        min={1}
                        max={3650}
                        value={policy.retention_days}
                        onChange={(e) =>
                          updatePolicyField(
                            policy.domain,
                            'retention_days',
                            Math.max(1, parseInt(e.target.value, 10) || 1)
                          )
                        }
                        className="w-24 px-3 py-1.5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-700/80 text-xs font-mono font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />
                      <div className="flex items-center gap-1 flex-wrap">
                        {RETENTION_PRESETS.map((days) => (
                          <button
                            key={days}
                            type="button"
                            onClick={() =>
                              updatePolicyField(policy.domain, 'retention_days', days)
                            }
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                              policy.retention_days === days
                                ? 'bg-blue-600 text-white'
                                : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {days}d
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Archive Before Delete + Last Pruned Timestamp */}
                  <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
                    <label className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={policy.archive_before_delete}
                        onChange={(e) =>
                          updatePolicyField(
                            policy.domain,
                            'archive_before_delete',
                            e.target.checked
                          )
                        }
                        className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500/40"
                      />
                      <Archive className="w-3.5 h-3.5 text-slate-400" />
                      <span>{translateText('Archive before delete')}</span>
                    </label>

                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      {translateText('Last pruned:')}{' '}
                      <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                        {policy.last_pruned_at
                          ? new Date(policy.last_pruned_at).toLocaleString()
                          : translateText('Never pruned')}
                      </span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-3 border-t border-slate-200/80 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setPendingAction('dry_run')}
            disabled={loading || submitting || policies.length === 0}
            className="px-4 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {submitting && pendingAction === 'dry_run' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Eye className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            )}
            <span>{translateText('Dry-Run Preview')}</span>
          </button>

          <button
            type="button"
            onClick={() => setPendingAction('save')}
            disabled={loading || submitting || policies.length === 0}
            className="px-6 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs font-bold shadow-xs transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{translateText('Save Retention Policies')}</span>
          </button>
        </div>
      </div>

      <StepUpReauthModal
        open={pendingAction !== null}
        purpose="platform_admin"
        title={
          pendingAction === 'dry_run'
            ? translateText('Authorize Dry-Run Pruning Preview')
            : translateText('Authorize Retention Policy Update')
        }
        description={
          pendingAction === 'dry_run'
            ? translateText(
                'Confirm your super admin credentials to calculate eligible records across all retention domains without deleting data.'
              )
            : translateText(
                'Confirm your super admin credentials to apply cross-tenant data retention policies.'
              )
        }
        onClose={() => setPendingAction(null)}
        onVerified={handleVerifiedAction}
      />
    </div>
  );
}
