/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 2 - Governance Modal (Price History, Splits, Contracts, Cancellation)
 */

'use client';

import React, { useEffect, useState } from 'react';
import { ExternalLink, FileText, GitFork, History, Plus, Trash2, Upload, X } from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';
import {
  SaasSubscriptionItem,
  SubscriptionAttachmentItem,
  SubscriptionSplitItem,
  deleteSubscriptionAttachmentApi,
  getSubscriptionAttachmentsApi,
  getSubscriptionPriceHistoryApi,
  getSubscriptionSplitsApi,
  saveSubscriptionSplitsApi,
  uploadSubscriptionAttachmentApi,
} from '@/lib/api/subscriptions';
import { getApiUrl } from '@/lib/api/client';

interface SubscriptionGovernanceModalProps {
  subscription: SaasSubscriptionItem | null;
  onClose: () => void;
}

type GovTab = 'history' | 'splits' | 'attachments' | 'cancel';

export function SubscriptionGovernanceModal({
  subscription,
  onClose,
}: SubscriptionGovernanceModalProps) {
  const { translateText } = useTranslation();
  const [tab, setTab] = useState<GovTab>('history');
  const [history, setHistory] = useState<any[]>([]);
  const [splits, setSplits] = useState<SubscriptionSplitItem[]>([]);
  const [attachments, setAttachments] = useState<SubscriptionAttachmentItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!subscription) return;
    setError(null);
    const id = subscription.uuid || subscription.id;
    getSubscriptionPriceHistoryApi(id).then((r) => setHistory(r?.data ?? [])).catch(() => {});
    getSubscriptionSplitsApi(id).then((r) => setSplits(r?.data ?? [])).catch(() => {});
    getSubscriptionAttachmentsApi(id).then((r) => setAttachments(r?.data ?? [])).catch(() => {});
  }, [subscription]);

  if (!subscription) return null;

  const id = subscription.uuid || subscription.id;
  const totalSplitPct = splits.reduce((acc, s) => acc + (Number(s.split_percentage) || 0), 0);

  const handleSaveSplits = async () => {
    try {
      setSaving(true);
      setError(null);
      const res = await saveSubscriptionSplitsApi(id, splits);
      if (res?.success) {
        setSplits(res.data ?? []);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to save cost splits.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setSaving(true);
      setError(null);
      await uploadSubscriptionAttachmentApi(id, file, 'contract');
      const res = await getSubscriptionAttachmentsApi(id);
      setAttachments(res?.data ?? []);
    } catch (err: any) {
      setError(err?.message || 'Upload failed (PDF/Image max 10 MB).');
    } finally {
      setSaving(false);
      e.target.value = '';
    }
  };

  const handleDeleteAttachment = async (attachUuid: string) => {
    await deleteSubscriptionAttachmentApi(id, attachUuid);
    const res = await getSubscriptionAttachmentsApi(id);
    setAttachments(res?.data ?? []);
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs font-sans">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">{subscription.name}</h3>
              <p className="text-xs text-slate-500">
                {subscription.currency} {subscription.amount.toFixed(2)} / {subscription.billing_interval}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="px-6 pt-3 border-b border-slate-100 flex gap-2 text-xs font-bold overflow-x-auto">
            {[
              { key: 'history', label: 'Price History', icon: History },
              { key: 'splits', label: 'Cost Splits', icon: GitFork },
              { key: 'attachments', label: 'Contracts & Receipts', icon: FileText },
              { key: 'cancel', label: 'Cancel Playbook', icon: ExternalLink },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key as GovTab)}
                  className={`px-3 py-2 border-b-2 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    tab === item.key
                      ? 'border-brand text-brand'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{translateText(item.label)}</span>
                </button>
              );
            })}
          </div>

          <div className="p-6 overflow-y-auto flex-1 space-y-4 text-xs">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold">
                {error}
              </div>
            )}

            {tab === 'history' && (
              <div className="space-y-2">
                {history.length === 0 ? (
                  <p className="text-slate-400 py-8 text-center">{translateText('No price adjustments recorded yet.')}</p>
                ) : (
                  history.map((h) => (
                    <div key={h.id} className="p-3 rounded-xl border border-slate-200/80 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-slate-800">
                          {h.currency} {Number(h.old_amount).toFixed(2)} → {Number(h.new_amount).toFixed(2)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {new Date(h.recorded_at).toLocaleDateString()} • {h.source}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                          Number(h.variance_pct) > 0
                            ? 'bg-rose-50 text-rose-700'
                            : Number(h.variance_pct) < 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {Number(h.variance_pct) > 0 ? `+${h.variance_pct}%` : `${h.variance_pct}%`}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'splits' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">
                    {translateText('Total Allocation')}:{' '}
                    <strong className={Math.abs(totalSplitPct - 100) < 0.01 ? 'text-emerald-600' : 'text-rose-600'}>
                      {totalSplitPct.toFixed(1)}%
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSplits([...splits, { target_type: 'department', target_name: '', split_percentage: 0 }])
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{translateText('Add Split')}</span>
                  </button>
                </div>

                {splits.map((s, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <select
                      value={s.target_type}
                      onChange={(e) => {
                        const next = [...splits];
                        next[idx].target_type = e.target.value as 'department' | 'outlet';
                        setSplits(next);
                      }}
                      className="col-span-3 px-2 py-1.5 rounded-lg border border-slate-200 font-semibold"
                    >
                      <option value="department">Department</option>
                      <option value="outlet">Outlet</option>
                    </select>
                    <input
                      type="text"
                      value={s.target_name}
                      onChange={(e) => {
                        const next = [...splits];
                        next[idx].target_name = e.target.value;
                        setSplits(next);
                      }}
                      placeholder="e.g. Engineering / HQ"
                      className="col-span-5 px-2.5 py-1.5 rounded-lg border border-slate-200"
                    />
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={s.split_percentage}
                      onChange={(e) => {
                        const next = [...splits];
                        next[idx].split_percentage = parseFloat(e.target.value) || 0;
                        setSplits(next);
                      }}
                      className="col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => setSplits(splits.filter((_, i) => i !== idx))}
                      className="col-span-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    disabled={saving || splits.length === 0}
                    onClick={handleSaveSplits}
                    className="px-4 py-2 rounded-xl bg-brand text-white font-bold hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? translateText('Saving...') : translateText('Save Allocation')}
                  </button>
                </div>
              </div>
            )}

            {tab === 'attachments' && (
              <div className="space-y-4">
                <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/70 hover:border-brand cursor-pointer">
                  <Upload className="w-5 h-5 text-brand mb-1.5" />
                  <span className="font-bold text-slate-700">{translateText('Upload Contract or Invoice Receipt')}</span>
                  <span className="text-[11px] text-slate-400">PDF, PNG, JPG, WEBP (max 10 MB)</span>
                  <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={handleUpload} className="hidden" />
                </label>

                <div className="space-y-2">
                  {attachments.map((att) => (
                    <div key={att.uuid} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-slate-800">{att.file_name}</div>
                        <div className="text-[11px] text-slate-400">
                          {(att.file_size / 1024).toFixed(1)} KB • {att.document_type}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={`${getApiUrl()}/subscriptions/${id}/attachments/${att.uuid}/download`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-700"
                        >
                          {translateText('Download')}
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDeleteAttachment(att.uuid)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'cancel' && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <h4 className="font-extrabold text-slate-900">{translateText('Direct Cancellation Playbook')}</h4>
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-600">
                    <li>{translateText('Export workspace data, audit logs, and billing receipts before cancelling.')}</li>
                    <li>{translateText('Reassign or revoke active staff seats to prevent orphaned billing.')}</li>
                    <li>{translateText('Open the vendor billing portal below before your next renewal date')}: <strong>{subscription.next_renewal_date}</strong></li>
                  </ol>
                </div>

                {subscription.cancellation_url ? (
                  <a
                    href={subscription.cancellation_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 text-white font-extrabold hover:bg-rose-700"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>{translateText('Open Vendor Cancellation Portal')}</span>
                  </a>
                ) : (
                  <p className="text-slate-400">
                    {translateText('No direct cancellation URL on file for this custom vendor.')}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
}
