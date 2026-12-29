/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { DollarSign, Plus, CheckCircle2, Printer, Send, Wallet, RefreshCw, X } from 'lucide-react';
import { getEmployeesApi } from '@/lib/api';
import {
  approveHrmPayrollRunApi,
  createHrmAdvanceApi,
  createHrmReimbursementApi,
  getHrmAdvancesApi,
  getHrmPayrollRunsApi,
  getHrmPayrollSlipsApi,
  getHrmPosCommissionsApi,
  getHrmReimbursementsApi,
  openAuthenticatedBlobUrl,
  postHrmPayrollLedgerApi,
  runHrmPayrollApi,
  updateHrmAdvanceStatusApi,
  updateHrmPayrollSlipAdjustmentApi,
  updateHrmReimbursementStatusApi,
} from '@/lib/api/hrm';
import { useToast, useTranslation } from '@/components/common';

export function HrmPayrollStudioView() {
  const toast = useToast();
  const { translateText } = useTranslation();
  const [subTab, setSubTab] = useState<'runs' | 'advances' | 'commissions'>('runs');
  const [runs, setRuns] = useState<any[]>([]);
  const [slips, setSlips] = useState<any[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<number | null>(null);
  const [advances, setAdvances] = useState<any[]>([]);
  const [reimbursements, setReimbursements] = useState<any[]>([]);
  const [commissions, setCommissions] = useState<any[]>([]);
  const [commError, setCommError] = useState<string | null>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [runModalOpen, setRunModalOpen] = useState(false);
  const [runForm, setRunForm] = useState({
    label: `${new Date().toLocaleString('default', { month: 'long' })} ${new Date().getFullYear()} Payroll`,
    period_start: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .slice(0, 10),
    period_end: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0)
      .toISOString()
      .slice(0, 10),
  });
  const [advForm, setAdvForm] = useState({
    employee_id: '',
    amount: '',
    installments: '1',
    reason: '',
  });
  const [reimbForm, setReimbForm] = useState({ employee_id: '', title: '', amount: '' });
  const [adjustSlip, setAdjustSlip] = useState<any | null>(null);
  const [adjustForm, setAdjustForm] = useState({
    commissions: '0',
    allowances: '0',
    other_deductions: '0',
    adjustment_notes: '',
  });
  const [adjustSaving, setAdjustSaving] = useState(false);

  useEffect(() => {
    if (!adjustSlip && !runModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAdjustSlip(null);
        setRunModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [adjustSlip, runModalOpen]);

  const loadData = useCallback(async () => {
    const [rRes, aRes, rmRes, eRes] = await Promise.allSettled([
      getHrmPayrollRunsApi(),
      getHrmAdvancesApi(),
      getHrmReimbursementsApi(),
      getEmployeesApi(),
    ]);
    if (rRes.status === 'fulfilled') {
      const list = Array.isArray(rRes.value?.data) ? rRes.value.data : [];
      setRuns(list);
      if (list.length > 0) setSelectedRunId((prev) => prev ?? Number(list[0].id));
    }
    if (aRes.status === 'fulfilled') {
      setAdvances(Array.isArray(aRes.value?.data) ? aRes.value.data : []);
    }
    if (rmRes.status === 'fulfilled') {
      setReimbursements(Array.isArray(rmRes.value?.data) ? rmRes.value.data : []);
    }
    if (eRes.status === 'fulfilled') {
      const list = Array.isArray(eRes.value?.data)
        ? eRes.value.data
        : eRes.value?.data?.data || [];
      setEmployees(list);
      if (list.length > 0) {
        const defaultId = String(list[0].id);
        setAdvForm((f) => (f.employee_id ? f : { ...f, employee_id: defaultId }));
        setReimbForm((f) => (f.employee_id ? f : { ...f, employee_id: defaultId }));
      }
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!selectedRunId) {
      setSlips([]);
      return;
    }
    getHrmPayrollSlipsApi(selectedRunId)
      .then((res) => setSlips(Array.isArray(res?.data) ? res.data : []))
      .catch(() => setSlips([]));
  }, [selectedRunId]);

  useEffect(() => {
    if (subTab !== 'commissions') return;
    setCommError(null);
    getHrmPosCommissionsApi()
      .then((res) => setCommissions(Array.isArray(res?.data) ? res.data : []))
      .catch((err) => setCommError(err?.message || translateText('Operations service unavailable.')));
  }, [subTab, translateText]);

  const selectedRun = runs.find((r) => Number(r.id) === selectedRunId) || null;

  const openAdjustModal = (slip: any) => {
    setAdjustSlip(slip);
    setAdjustForm({
      commissions: String(Number(slip.commissions ?? 0)),
      allowances: String(Number(slip.allowances ?? 0)),
      other_deductions: String(Number(slip.other_deductions ?? 0)),
      adjustment_notes: String(slip.adjustment_notes ?? ''),
    });
  };

  const handleSaveAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustSlip) return;
    const commissions = Number(adjustForm.commissions);
    const allowances = Number(adjustForm.allowances);
    const other_deductions = Number(adjustForm.other_deductions);
    if (
      !Number.isFinite(commissions) ||
      commissions < 0 ||
      !Number.isFinite(allowances) ||
      allowances < 0 ||
      !Number.isFinite(other_deductions) ||
      other_deductions < 0
    ) {
      toast.error(translateText('Adjustment amounts must be valid non-negative numbers.'));
      return;
    }
    setAdjustSaving(true);
    try {
      await updateHrmPayrollSlipAdjustmentApi(Number(adjustSlip.id), {
        commissions,
        allowances,
        other_deductions,
        adjustment_notes: adjustForm.adjustment_notes.trim() || null,
      });
      toast.success(translateText('Payslip adjusted and taxes recalculated.'));
      setAdjustSlip(null);
      if (selectedRunId) {
        const res = await getHrmPayrollSlipsApi(selectedRunId);
        setSlips(Array.isArray(res?.data) ? res.data : []);
      }
      loadData();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to adjust payslip.'));
    } finally {
      setAdjustSaving(false);
    }
  };

  const handleRunPayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res: any = await runHrmPayrollApi(runForm);
      toast.success(translateText('Payroll batch calculated in draft mode.'));
      setRunModalOpen(false);
      if (res?.data?.id) setSelectedRunId(Number(res.data.id));
      loadData();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to run payroll.'));
    }
  };

  return (
    <div className="space-y-4 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex bg-white dark:bg-slate-900 p-1 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs font-extrabold">
          <button
            type="button"
            onClick={() => setSubTab('runs')}
            className={`px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              subTab === 'runs'
                ? 'bg-brand text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" /> {translateText('Payroll Runs & Slips')}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('advances')}
            className={`px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              subTab === 'advances'
                ? 'bg-brand text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" /> {translateText('Advances & Claims')}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('commissions')}
            className={`px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              subTab === 'commissions'
                ? 'bg-brand text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" /> {translateText('POS Shift Commissions')}
          </button>
        </div>
        {subTab === 'runs' && (
          <button
            type="button"
            onClick={() => setRunModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> {translateText('Run New Payroll Batch')}
          </button>
        )}
      </div>

      {subTab === 'runs' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-2.5">{translateText('Batch')}</th>
                    <th className="px-4 py-2.5">{translateText('Staff')}</th>
                    <th className="px-4 py-2.5">{translateText('Gross')}</th>
                    <th className="px-4 py-2.5">{translateText('Deductions')}</th>
                    <th className="px-4 py-2.5">{translateText('Net Pay')}</th>
                    <th className="px-4 py-2.5">{translateText('Status')}</th>
                    <th className="px-4 py-2.5 text-right">{translateText('Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {runs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-slate-500 dark:text-slate-400 font-semibold"
                      >
                        {translateText('No payroll runs yet.')}
                      </td>
                    </tr>
                  ) : (
                    runs.map((r) => (
                      <tr
                        key={r.id}
                        onClick={() => setSelectedRunId(Number(r.id))}
                        className={`cursor-pointer transition-colors ${
                          selectedRunId === Number(r.id)
                            ? 'bg-brand/10 dark:bg-brand/20'
                            : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <td className="px-4 py-2.5">
                          <div className="font-bold text-slate-900 dark:text-slate-100">
                            {r.label}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {r.period_start} → {r.period_end}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 font-bold">{r.employee_count}</td>
                        <td className="px-4 py-2.5 font-mono">
                          ${Number(r.total_gross).toFixed(2)}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-rose-600 dark:text-rose-400">
                          ${Number(r.total_deductions).toFixed(2)}
                        </td>
                        <td className="px-4 py-2.5 font-mono font-extrabold text-emerald-700 dark:text-emerald-400">
                          ${Number(r.total_net).toFixed(2)}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {translateText(r.status)}
                          </span>
                          {r.ledger_voucher_ref && (
                            <span className="ml-1 text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                              {r.ledger_voucher_ref}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                          {r.status === 'draft' && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await approveHrmPayrollRunApi(r.id);
                                  toast.success(
                                    translateText('Payroll approved & payslips published.')
                                  );
                                  loadData();
                                } catch (err: any) {
                                  toast.error(
                                    err?.message || translateText('Failed to approve payroll run.')
                                  );
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 hover:text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <CheckCircle2 className="w-3 h-3" /> {translateText('Approve')}
                            </button>
                          )}
                          {r.status === 'approved' && !r.ledger_voucher_ref && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await postHrmPayrollLedgerApi(r.id);
                                  toast.success(translateText('Payroll posted to Financial ledger.'));
                                  loadData();
                                } catch (err: any) {
                                  toast.error(err?.message || translateText('Ledger posting failed.'));
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-brand/10 dark:bg-brand/20 hover:bg-brand text-brand dark:text-blue-400 hover:text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <Send className="w-3 h-3" /> {translateText('Post to Ledger')}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {selectedRunId && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 text-xs font-black text-slate-900 dark:text-slate-100">
                {translateText('Payslips for Selected Batch')} ({slips.length})
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="px-4 py-2">{translateText('Employee')}</th>
                      <th className="px-4 py-2">{translateText('Base')}</th>
                      <th className="px-4 py-2">{translateText('OT')}</th>
                      <th className="px-4 py-2">{translateText('NSSF (Emp)')}</th>
                      <th className="px-4 py-2">{translateText('Tax (ToS)')}</th>
                      <th className="px-4 py-2">{translateText('Net Pay')}</th>
                      <th className="px-4 py-2 text-right">{translateText('Payslip')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {slips.map((s) => (
                      <tr
                        key={s.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors"
                      >
                        <td className="px-4 py-2 font-bold text-slate-900 dark:text-slate-100">
                          {s.employee_name}
                        </td>
                        <td className="px-4 py-2 font-mono">
                          ${Number(s.base_salary).toFixed(2)}
                        </td>
                        <td className="px-4 py-2 font-mono">
                          ${Number(s.overtime_pay).toFixed(2)}
                        </td>
                        <td className="px-4 py-2 font-mono">
                          ${Number(s.nssf_employee).toFixed(2)}
                        </td>
                        <td className="px-4 py-2 font-mono">
                          ${Number(s.salary_tax).toFixed(2)}
                        </td>
                        <td className="px-4 py-2 font-mono font-extrabold text-emerald-700 dark:text-emerald-400">
                          ${Number(s.net_pay).toFixed(2)}
                        </td>
                        <td className="px-4 py-2 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {selectedRun?.status === 'draft' && (
                              <button
                                type="button"
                                onClick={() => openAdjustModal(s)}
                                className="px-2 py-1 rounded-lg border border-brand/30 bg-brand/10 dark:bg-brand/20 hover:bg-brand text-brand dark:text-blue-400 hover:text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                {translateText('Adjust')}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                openAuthenticatedBlobUrl(`/hrm/payroll/slips/${s.id}/html`).catch(
                                  (e) => toast.error(e.message)
                                )
                              }
                              className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <Printer className="w-3 h-3" /> {translateText('View / Print')}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'advances' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3 text-xs shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
            <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
              {translateText('Salary Advances & Loans')}
            </h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await createHrmAdvanceApi({
                    employee_id: Number(advForm.employee_id),
                    amount: Number(advForm.amount),
                    installments: Number(advForm.installments),
                    reason: advForm.reason,
                  });
                  toast.success(translateText('Advance recorded.'));
                  setAdvForm((f) => ({ ...f, amount: '', reason: '' }));
                  loadData();
                } catch (err: any) {
                  toast.error(err?.message || translateText('Failed to record advance.'));
                }
              }}
              className="flex flex-wrap gap-2"
            >
              <select
                value={advForm.employee_id}
                onChange={(e) => setAdvForm((f) => ({ ...f, employee_id: e.target.value }))}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold"
              >
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.first_name} {e.last_name}
                  </option>
                ))}
              </select>
              <input
                required
                type="number"
                step="0.01"
                placeholder={translateText('Amount $')}
                value={advForm.amount}
                onChange={(e) => setAdvForm((f) => ({ ...f, amount: e.target.value }))}
                className="w-24 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
              />
              <input
                type="number"
                min={1}
                max={36}
                placeholder={translateText('Inst.')}
                value={advForm.installments}
                onChange={(e) => setAdvForm((f) => ({ ...f, installments: e.target.value }))}
                className="w-16 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold cursor-pointer transition-colors"
              >
                {translateText('Add')}
              </button>
            </form>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {advances.map((a) => (
                <div key={a.id} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      {a.employee_name} — ${Number(a.amount).toFixed(2)}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {translateText('Remaining:')} ${Number(a.remaining_amount).toFixed(2)} •{' '}
                      {translateText(a.status)}
                    </div>
                  </div>
                  {a.status === 'pending' && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateHrmAdvanceStatusApi(a.id, 'approved');
                          toast.success(translateText('Advance approved.'));
                          loadData();
                        } catch (err: any) {
                          toast.error(err?.message || translateText('Failed to approve advance.'));
                        }
                      }}
                      className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold cursor-pointer"
                    >
                      {translateText('Approve')}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3 text-xs shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
            <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
              {translateText('Expense Reimbursements')}
            </h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await createHrmReimbursementApi({
                    employee_id: Number(reimbForm.employee_id),
                    title: reimbForm.title,
                    amount: Number(reimbForm.amount),
                  });
                  toast.success(translateText('Reimbursement submitted.'));
                  setReimbForm((f) => ({ ...f, title: '', amount: '' }));
                  loadData();
                } catch (err: any) {
                  toast.error(err?.message || translateText('Failed to submit reimbursement.'));
                }
              }}
              className="flex flex-wrap gap-2"
            >
              <select
                value={reimbForm.employee_id}
                onChange={(e) => setReimbForm((f) => ({ ...f, employee_id: e.target.value }))}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold"
              >
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.first_name} {e.last_name}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder={translateText('Claim title')}
                value={reimbForm.title}
                onChange={(e) => setReimbForm((f) => ({ ...f, title: e.target.value }))}
                className="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
              <input
                required
                type="number"
                step="0.01"
                placeholder="$"
                value={reimbForm.amount}
                onChange={(e) => setReimbForm((f) => ({ ...f, amount: e.target.value }))}
                className="w-20 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold cursor-pointer transition-colors"
              >
                {translateText('Add')}
              </button>
            </form>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {reimbursements.map((r) => (
                <div key={r.id} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      {r.employee_name} — {r.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      ${Number(r.amount).toFixed(2)} • {translateText(r.status)}
                    </div>
                  </div>
                  {r.status === 'pending' && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateHrmReimbursementStatusApi(r.id, 'approved');
                          toast.success(translateText('Reimbursement approved.'));
                          loadData();
                        } catch (err: any) {
                          toast.error(
                            err?.message || translateText('Failed to approve reimbursement.')
                          );
                        }
                      }}
                      className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold cursor-pointer"
                    >
                      {translateText('Approve')}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'commissions' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 text-xs space-y-3 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
            {translateText('POS Shift Sales & Commission Feed')}
          </h3>
          {commError ? (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-semibold">
              {commError}
            </div>
          ) : commissions.length === 0 ? (
            <div className="py-6 text-center text-slate-500 dark:text-slate-400 font-semibold">
              {translateText('No POS cashier shift totals returned for this period.')}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {commissions.map((c: any) => (
                <div key={c.user_id} className="py-2 flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {translateText('User')} #{c.user_id} ({c.shift_count} {translateText('shifts')})
                  </span>
                  <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-400">
                    ${Number(c.total_sales || 0).toFixed(2)} {translateText('sales')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {adjustSlip && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setAdjustSlip(null)}
        >
          <form
            onSubmit={handleSaveAdjustment}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
                {translateText('Adjust Draft Payslip')} — {adjustSlip.employee_name}
              </h3>
              <button
                type="button"
                onClick={() => setAdjustSlip(null)}
                aria-label={translateText('Close modal')}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 dark:text-slate-400 mb-1">
                  {translateText('Commissions')}
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  step="0.01"
                  value={adjustForm.commissions}
                  onChange={(e) => setAdjustForm((f) => ({ ...f, commissions: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 dark:text-slate-400 mb-1">
                  {translateText('Allowances')}
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  step="0.01"
                  value={adjustForm.allowances}
                  onChange={(e) => setAdjustForm((f) => ({ ...f, allowances: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 dark:text-slate-400 mb-1">
                  {translateText('Other Deductions')}
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  step="0.01"
                  value={adjustForm.other_deductions}
                  onChange={(e) =>
                    setAdjustForm((f) => ({ ...f, other_deductions: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-black uppercase text-slate-500 dark:text-slate-400 mb-1">
                {translateText('Notes')}
              </label>
              <input
                value={adjustForm.adjustment_notes}
                onChange={(e) => setAdjustForm((f) => ({ ...f, adjustment_notes: e.target.value }))}
                placeholder={translateText('Optional reason for adjustment')}
                className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdjustSlip(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                {translateText('Cancel')}
              </button>
              <button
                type="submit"
                disabled={adjustSaving}
                className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold cursor-pointer disabled:opacity-60 transition-colors"
              >
                {adjustSaving ? translateText('Saving...') : translateText('Save Adjustment')}
              </button>
            </div>
          </form>
        </div>
      )}

      {runModalOpen && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setRunModalOpen(false)}
        >
          <form
            onSubmit={handleRunPayroll}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
                {translateText('Run Monthly Payroll Batch')}
              </h3>
              <button
                type="button"
                onClick={() => setRunModalOpen(false)}
                aria-label={translateText('Close modal')}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              required
              value={runForm.label}
              onChange={(e) => setRunForm((f) => ({ ...f, label: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={runForm.period_start}
                onChange={(e) => setRunForm((f) => ({ ...f, period_start: e.target.value }))}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
              />
              <input
                type="date"
                required
                value={runForm.period_end}
                onChange={(e) => setRunForm((f) => ({ ...f, period_end: e.target.value }))}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {translateText(
                'Automatically computes base salary, overtime from attendance, approved advances/reimbursements, NSSF, and Cambodia progressive Tax on Salary (ToS).'
              )}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRunModalOpen(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                {translateText('Cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold cursor-pointer transition-colors"
              >
                {translateText('Calculate Draft')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
