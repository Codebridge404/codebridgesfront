/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { FileText, Upload, Download, Trash2, AlertTriangle, X } from 'lucide-react';
import { getEmployeesApi } from '@/lib/api';
import {
  deleteHrmDocumentApi,
  getHrmDocumentsApi,
  openAuthenticatedBlobUrl,
  uploadHrmDocumentApi,
} from '@/lib/api/hrm';
import { useToast, useTranslation } from '@/components/common';

export function HrmDocumentsVaultView() {
  const toast = useToast();
  const { translateText } = useTranslation();
  const [docs, setDocs] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    employee_id: '',
    title: '',
    category: 'contract',
    expires_at: '',
  });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, eRes] = await Promise.allSettled([
        getHrmDocumentsApi(category ? { category } : undefined),
        getEmployeesApi(),
      ]);
      if (dRes.status === 'fulfilled') {
        setDocs(Array.isArray(dRes.value?.data) ? dRes.value.data : []);
      }
      if (eRes.status === 'fulfilled') {
        const list = Array.isArray(eRes.value?.data)
          ? eRes.value.data
          : eRes.value?.data?.data || [];
        setEmployees(list);
        if (list.length > 0) {
          setForm((f) => (f.employee_id ? f : { ...f, employee_id: String(list[0].id) }));
        }
      }
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !form.employee_id) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('employee_id', form.employee_id);
      fd.append('title', form.title.trim());
      fd.append('category', form.category);
      if (form.expires_at) fd.append('expires_at', form.expires_at);
      fd.append('file', file);
      await uploadHrmDocumentApi(fd);
      toast.success(translateText('Document uploaded to vault.'));
      setModalOpen(false);
      setFile(null);
      setForm((f) => ({ ...f, title: '', expires_at: '' }));
      loadData();
    } catch (err: any) {
      toast.error(err?.message || translateText('Upload failed.'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden text-slate-900 dark:text-slate-100">
      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-brand" />
          <h2 className="text-sm font-black text-slate-900 dark:text-slate-100">
            {translateText('HR Documents & Contract Vault')}
          </h2>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {docs.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            <option value="">{translateText('All Categories')}</option>
            <option value="contract">{translateText('Contract')}</option>
            <option value="national_id">{translateText('National ID')}</option>
            <option value="passport">{translateText('Passport')}</option>
            <option value="work_permit">{translateText('Work Permit')}</option>
            <option value="certificate">{translateText('Certificate')}</option>
            <option value="other">{translateText('Other')}</option>
          </select>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Upload className="w-3.5 h-3.5" /> {translateText('Upload Document')}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="px-4 py-2.5">{translateText('Title / File')}</th>
              <th className="px-4 py-2.5">{translateText('Employee')}</th>
              <th className="px-4 py-2.5">{translateText('Category')}</th>
              <th className="px-4 py-2.5">{translateText('Expiry')}</th>
              <th className="px-4 py-2.5 text-right">{translateText('Actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-slate-500 dark:text-slate-400 font-semibold"
                >
                  {translateText('Loading vault...')}
                </td>
              </tr>
            ) : docs.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-slate-500 dark:text-slate-400 font-semibold"
                >
                  {translateText('No HR documents uploaded yet.')}
                </td>
              </tr>
            ) : (
              docs.map((d) => (
                <tr
                  key={d.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <td className="px-4 py-2.5">
                    <div className="font-bold text-slate-900 dark:text-slate-100">{d.title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      {d.original_name}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-slate-700 dark:text-slate-300">
                    {d.employee_name}
                  </td>
                  <td className="px-4 py-2.5 uppercase text-[11px] font-extrabold text-slate-600 dark:text-slate-400">
                    {String(d.category).replace('_', ' ')}
                  </td>
                  <td className="px-4 py-2.5">
                    {d.expires_at ? (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                          d.is_expired
                            ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                            : d.expiring_soon
                              ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {(d.is_expired || d.expiring_soon) && <AlertTriangle className="w-3 h-3" />}
                        {d.expires_at}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          openAuthenticatedBlobUrl(
                            `/hrm/documents/${d.id}/download`,
                            d.original_name
                          ).catch((e) => toast.error(e.message))
                        }
                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-brand dark:hover:text-blue-400 cursor-pointer transition-colors"
                        title={translateText('Download')}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteHrmDocumentApi(d.id);
                            toast.success(translateText('Document deleted.'));
                            loadData();
                          } catch (err: any) {
                            toast.error(err?.message || translateText('Failed to delete document.'));
                          }
                        }}
                        className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/60 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer transition-colors"
                        title={translateText('Delete')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleUpload}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
                {translateText('Upload Employee Document')}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <select
              required
              value={form.employee_id}
              onChange={(e) => setForm((f) => ({ ...f, employee_id: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold"
            >
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.first_name} {e.last_name}
                </option>
              ))}
            </select>
            <input
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder={translateText('Document title (e.g., 2026 Employment Contract)')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 font-semibold"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold"
              >
                <option value="contract">{translateText('Contract')}</option>
                <option value="national_id">{translateText('National ID')}</option>
                <option value="passport">{translateText('Passport')}</option>
                <option value="work_permit">{translateText('Work Permit')}</option>
                <option value="certificate">{translateText('Certificate')}</option>
                <option value="other">{translateText('Other')}</option>
              </select>
              <input
                type="date"
                value={form.expires_at}
                onChange={(e) => setForm((f) => ({ ...f, expires_at: e.target.value }))}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold"
              />
            </div>
            <input
              required
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-600 dark:text-slate-400"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                {translateText('Cancel')}
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold cursor-pointer disabled:opacity-60 transition-colors"
              >
                {uploading ? translateText('Uploading...') : translateText('Upload')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
