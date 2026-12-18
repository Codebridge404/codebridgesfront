/**
 * Author: Antigravity Team
 * Date: 2026-12-17
 * Task: HRM-Phase-4 & 5 - Employee Onboarding/Offboarding (#11/#16), Inventory Custody (#15), Performance Reviews (#21)
 */

'use client';

import React, { useEffect, useState } from 'react';
import { X, UserPlus, UserX, Package, Award, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  createHrmReviewApi,
  getHrmEmployeeInventoryActionsApi,
  getHrmReviewsApi,
  offboardHrmEmployeeApi,
  provisionHrmEmployeeUserApi,
} from '@/lib/api/hrm';
import { useToast, useTranslation } from '@/components/common';

interface EmployeeLifecycleDrawerProps {
  employee: any | null;
  onClose: () => void;
  onUpdated: () => void;
}

export function EmployeeLifecycleDrawer({ employee, onClose, onUpdated }: EmployeeLifecycleDrawerProps) {
  const toast = useToast();
  const { translateText } = useTranslation();
  const [tab, setTab] = useState<'lifecycle' | 'custody' | 'reviews'>('lifecycle');
  const [provisionRole, setProvisionRole] = useState('employee');
  const [offboardReason, setOffboardReason] = useState('');
  const [offboardResult, setOffboardResult] = useState<any>(null);
  const [custody, setCustody] = useState<any[]>([]);
  const [custodyError, setCustodyError] = useState<string | null>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewForm, setReviewForm] = useState({
    review_type: 'probation' as 'probation' | 'quarterly' | 'annual' | 'ad_hoc',
    period_label: '90-Day Probation',
    review_date: new Date().toISOString().slice(0, 10),
    overall_score: 4,
    strengths: '',
    improvements: '',
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!employee) return;
    setOffboardResult(null);
    setOffboardReason('');
    if (tab === 'custody') {
      setCustodyError(null);
      getHrmEmployeeInventoryActionsApi(Number(employee.id))
        .then((res) => setCustody(Array.isArray(res?.data) ? res.data : []))
        .catch((err) => setCustodyError(err?.message || 'Operations service unavailable.'));
    } else if (tab === 'reviews') {
      getHrmReviewsApi(Number(employee.id))
        .then((res) => setReviews(Array.isArray(res?.data) ? res.data : []))
        .catch(() => setReviews([]));
    }
  }, [employee, tab]);

  if (!employee) return null;

  const fullName = `${employee.first_name || ''} ${employee.last_name || ''}`.trim() || employee.name || 'Employee';

  return (
    <div className="fixed inset-0 z-[85] bg-slate-900/40 backdrop-blur-xs flex justify-end" onClick={onClose}>
      <div className="w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-900">{fullName}</h3>
            <p className="text-[11px] text-slate-500 font-mono">{employee.employee_code} • {employee.status}</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>

        <div className="px-5 pt-3 flex gap-1 border-b border-slate-100 text-xs font-extrabold">
          <button type="button" onClick={() => setTab('lifecycle')} className={`px-3 py-2 border-b-2 cursor-pointer ${tab === 'lifecycle' ? 'border-brand text-brand' : 'border-transparent text-slate-500'}`}>{translateText('Lifecycle & Access')}</button>
          <button type="button" onClick={() => setTab('custody')} className={`px-3 py-2 border-b-2 cursor-pointer ${tab === 'custody' ? 'border-brand text-brand' : 'border-transparent text-slate-500'}`}>{translateText('Warehouse Custody')}</button>
          <button type="button" onClick={() => setTab('reviews')} className={`px-3 py-2 border-b-2 cursor-pointer ${tab === 'reviews' ? 'border-brand text-brand' : 'border-transparent text-slate-500'}`}>{translateText('Appraisals')}</button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {tab === 'lifecycle' && (
            <>
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                <div className="flex items-center gap-2 font-black text-slate-900">
                  <UserPlus className="w-4 h-4 text-brand" /> {translateText('Onboarding User Provisioner')}
                </div>
                {employee.user_id ? (
                  <p className="text-emerald-700 font-bold inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Linked to User Account #{employee.user_id}
                  </p>
                ) : (
                  <div className="flex items-center gap-2">
                    <select value={provisionRole} onChange={(e) => setProvisionRole(e.target.value)} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold">
                      <option value="employee">Employee</option>
                      <option value="cashier">Cashier</option>
                      <option value="inventory_clerk">Inventory Clerk</option>
                      <option value="accountant">Accountant</option>
                      <option value="outlet_manager">Outlet Manager</option>
                      <option value="supervisor">Supervisor</option>
                    </select>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await provisionHrmEmployeeUserApi(Number(employee.id), { role: provisionRole });
                          toast.success('User account provisioned & linked.');
                          onUpdated();
                        } catch (err: any) {
                          toast.error(err?.message || 'Provisioning failed.');
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl bg-brand text-white font-extrabold cursor-pointer disabled:opacity-60"
                    >
                      {translateText('Provision Login')}
                    </button>
                  </div>
                )}
              </div>

              <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50/40 space-y-3">
                <div className="flex items-center gap-2 font-black text-rose-800">
                  <UserX className="w-4 h-4" /> {translateText('Guided Offboarding Cascade')}
                </div>
                <p className="text-[11px] text-rose-700">
                  Marks employee terminated, revokes Sanctum tokens &amp; active sessions, disables POS PINs, and scans for orphaned paid SaaS seats.
                </p>
                <textarea
                  rows={2}
                  value={offboardReason}
                  onChange={(e) => setOffboardReason(e.target.value)}
                  placeholder="Mandatory termination / offboarding reason..."
                  className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                />
                <button
                  type="button"
                  disabled={busy || !offboardReason.trim() || employee.status === 'terminated'}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const res: any = await offboardHrmEmployeeApi(Number(employee.id), { reason: offboardReason.trim(), revoke_access: true });
                      setOffboardResult(res?.data || null);
                      toast.success('Employee offboarded and access revoked.');
                      onUpdated();
                    } catch (err: any) {
                      toast.error(err?.message || 'Offboarding failed.');
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {translateText('Execute Offboarding')}
                </button>
                {offboardResult && (
                  <div className="p-3 rounded-xl bg-white border border-rose-200 space-y-1 text-[11px]">
                    <div className="font-bold text-slate-900">Revocation Summary:</div>
                    <div>Tokens revoked: <strong>{offboardResult.tokens_revoked}</strong> • Sessions revoked: <strong>{offboardResult.sessions_revoked}</strong> • PINs disabled: <strong>{offboardResult.pins_disabled}</strong></div>
                    {Array.isArray(offboardResult.orphaned_saas_seats) && offboardResult.orphaned_saas_seats.length > 0 && (
                      <div className="mt-2 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800">
                        <div className="font-extrabold inline-flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Orphaned SaaS Seats to Reclaim:</div>
                        <ul className="list-disc pl-4 mt-1">
                          {offboardResult.orphaned_saas_seats.map((s: any) => (
                            <li key={s.member_id}>{s.tool_name} ({s.email})</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'custody' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-black text-slate-900"><Package className="w-4 h-4 text-brand" /> {translateText('Recent Inventory Custody Actions')}</div>
              {custodyError ? (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-semibold">{custodyError}</div>
              ) : custody.length === 0 ? (
                <div className="py-8 text-center text-slate-400 font-semibold">No inventory movements recorded for this staff member.</div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl">
                  {custody.map((m: any) => (
                    <div key={m.id} className="px-3 py-2 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-slate-800">{m.type || m.movement_type || 'movement'}</div>
                        <div className="text-[11px] font-mono text-slate-500">{m.created_at}</div>
                      </div>
                      <span className="font-mono font-extrabold text-slate-900">Qty: {m.quantity ?? m.quantity_change ?? 0}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'reviews' && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await createHrmReviewApi({ employee_id: Number(employee.id), ...reviewForm, overall_score: Number(reviewForm.overall_score) });
                    toast.success(translateText('Performance review saved.'));
                    const res = await getHrmReviewsApi(Number(employee.id));
                    setReviews(Array.isArray(res?.data) ? res.data : []);
                  } catch (err: any) {
                    toast.error(err?.message || translateText('Failed to save performance review.'));
                  }
                }}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5"
              >
                <div className="flex items-center gap-2 font-black text-slate-900"><Award className="w-4 h-4 text-brand" /> {translateText('Record Appraisal')}</div>
                <div className="grid grid-cols-2 gap-2">
                  <select value={reviewForm.review_type} onChange={(e) => setReviewForm((f) => ({ ...f, review_type: e.target.value as any }))} className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-semibold">
                    <option value="probation">Probation</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="annual">Annual</option>
                    <option value="ad_hoc">Ad-Hoc</option>
                  </select>
                  <input type="number" min={0} max={5} step="0.5" value={reviewForm.overall_score} onChange={(e) => setReviewForm((f) => ({ ...f, overall_score: Number(e.target.value) }))} className="px-2.5 py-1.5 rounded-xl border border-slate-200 font-mono font-bold" />
                </div>
                <input required value={reviewForm.period_label} onChange={(e) => setReviewForm((f) => ({ ...f, period_label: e.target.value }))} className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 font-semibold" placeholder="Period label" />
                <textarea rows={2} value={reviewForm.strengths} onChange={(e) => setReviewForm((f) => ({ ...f, strengths: e.target.value }))} className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200" placeholder="Key strengths..." />
                <button type="submit" className="px-3.5 py-1.5 rounded-xl bg-brand text-white font-extrabold cursor-pointer">{translateText('Save Review')}</button>
              </form>
              <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl">
                {reviews.length === 0 ? (
                  <div className="py-6 text-center text-slate-400 font-semibold">No reviews recorded yet.</div>
                ) : (
                  reviews.map((r) => (
                    <div key={r.id} className="p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{r.period_label} ({r.review_type})</span>
                        <span className="font-mono font-extrabold text-brand">{r.overall_score} / 5</span>
                      </div>
                      <div className="text-[11px] text-slate-500">{r.review_date} • {r.reviewer_name || 'HR'}</div>
                      {r.strengths && <p className="text-[11px] text-slate-700">{r.strengths}</p>}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
