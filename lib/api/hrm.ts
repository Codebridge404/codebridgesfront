/**
 * Author: Antigravity Team
 * Date: 2026-12-17
 * Task: HRM-Phases-1-5 - Complete Typed HRM API Client
 */

import { apiFetch, getApiUrl, getAuthToken } from './client';

export interface AttendanceRecord {
  id: string | number;
  user_id?: string | number;
  employee_id?: string | number;
  outlet_id?: string;
  staff_name?: string;
  staff_email?: string;
  outlet_name?: string;
  clock_in: string;
  clock_out?: string;
  status: 'present' | 'late' | 'completed';
  attendance_method?: 'manual' | 'qr_kiosk' | 'gps';
  notes?: string;
  created_at?: string;
}

export async function getAttendancesApi(params?: { date?: string; q?: string }) {
  const query = new URLSearchParams();
  if (params?.date) query.append('date', params.date);
  if (params?.q) query.append('q', params.q);
  const qStr = query.toString();
  return await apiFetch(`/attendance${qStr ? `?${qStr}` : ''}`);
}

export async function clockInApi(payload?: {
  user_id?: string | number;
  employee_id?: string | number;
  outlet_id?: string | number;
  notes?: string;
  qr_token?: string;
  latitude?: number;
  longitude?: number;
}) {
  return await apiFetch('/attendance/clock-in', {
    method: 'POST',
    body: JSON.stringify(payload || {}),
  });
}

export async function clockOutApi(payload?: { attendance_id?: string | number; notes?: string }) {
  return await apiFetch('/attendance/clock-out', {
    method: 'POST',
    body: JSON.stringify(payload || {}),
  });
}

// Phase 1: Policies, Holidays & Leaves
export async function getHrmSettingsApi() {
  return await apiFetch('/hrm/settings');
}

export async function updateHrmSettingsApi(payload: Record<string, any>) {
  return await apiFetch('/hrm/settings', { method: 'PUT', body: JSON.stringify(payload) });
}

export async function getHrmHolidaysApi(year?: number) {
  return await apiFetch(`/hrm/holidays${year ? `?year=${year}` : ''}`);
}

export async function createHrmHolidayApi(payload: {
  name: string;
  holiday_date: string;
  outlet_id?: number;
  is_recurring?: boolean;
  country_code?: string;
  notes?: string;
}) {
  return await apiFetch('/hrm/holidays', { method: 'POST', body: JSON.stringify(payload) });
}

export async function deleteHrmHolidayApi(id: number) {
  return await apiFetch(`/hrm/holidays/${id}`, { method: 'DELETE' });
}

export async function importHrmHolidayPresetApi(year: number, country_code = 'KH') {
  return await apiFetch('/hrm/holidays/import-preset', {
    method: 'POST',
    body: JSON.stringify({ year, country_code }),
  });
}

export async function getHrmLeaveTypesApi() {
  return await apiFetch('/hrm/leave-types');
}

export async function getHrmLeaveBalancesApi(params?: { year?: number; employee_id?: number }) {
  const qs = new URLSearchParams();
  if (params?.year) qs.set('year', String(params.year));
  if (params?.employee_id) qs.set('employee_id', String(params.employee_id));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return await apiFetch(`/hrm/leaves/balances${suffix}`);
}

export async function getHrmLeavesApi(params?: { status?: string; employee_id?: number }) {
  const qs = new URLSearchParams();
  if (params?.status) qs.set('status', params.status);
  if (params?.employee_id) qs.set('employee_id', String(params.employee_id));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return await apiFetch(`/hrm/leaves${suffix}`);
}

export async function createHrmLeaveApi(payload: {
  employee_id: number;
  leave_type_id: number;
  start_date: string;
  end_date: string;
  reason?: string;
}) {
  return await apiFetch('/hrm/leaves', { method: 'POST', body: JSON.stringify(payload) });
}

export async function approveHrmLeaveApi(id: number, review_notes?: string) {
  return await apiFetch(`/hrm/leaves/${id}/approve`, { method: 'PATCH', body: JSON.stringify({ review_notes }) });
}

export async function rejectHrmLeaveApi(id: number, review_notes?: string) {
  return await apiFetch(`/hrm/leaves/${id}/reject`, { method: 'PATCH', body: JSON.stringify({ review_notes }) });
}

export async function cancelHrmLeaveApi(id: number) {
  return await apiFetch(`/hrm/leaves/${id}/cancel`, { method: 'PATCH' });
}

// Phase 2: Schedules, QR Attendance & Documents
export async function getHrmSchedulesApi(params?: { from?: string; to?: string; outlet_id?: number }) {
  const qs = new URLSearchParams();
  if (params?.from) qs.set('from', params.from);
  if (params?.to) qs.set('to', params.to);
  if (params?.outlet_id) qs.set('outlet_id', String(params.outlet_id));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return await apiFetch(`/hrm/schedules${suffix}`);
}

export async function createHrmScheduleApi(payload: {
  employee_id: number;
  outlet_id?: number;
  shift_date: string;
  start_time?: string;
  end_time?: string;
  shift_name?: string;
  is_rest_day?: boolean;
  notes?: string;
}) {
  return await apiFetch('/hrm/schedules', { method: 'POST', body: JSON.stringify(payload) });
}

export async function deleteHrmScheduleApi(id: number) {
  return await apiFetch(`/hrm/schedules/${id}`, { method: 'DELETE' });
}

export async function getOutletAttendanceQrApi(outletId: number) {
  return await apiFetch(`/hrm/outlets/${outletId}/attendance-qr`);
}

export async function getHrmDocumentsApi(params?: { employee_id?: number; category?: string }) {
  const qs = new URLSearchParams();
  if (params?.employee_id) qs.set('employee_id', String(params.employee_id));
  if (params?.category) qs.set('category', params.category);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return await apiFetch(`/hrm/documents${suffix}`);
}

export async function uploadHrmDocumentApi(formData: FormData) {
  return await apiFetch('/hrm/documents', { method: 'POST', body: formData });
}

export async function deleteHrmDocumentApi(id: number) {
  return await apiFetch(`/hrm/documents/${id}`, { method: 'DELETE' });
}

export async function openAuthenticatedBlobUrl(path: string, filename?: string) {
  const token = getAuthToken();
  const base = getApiUrl().replace(/\/$/, '');
  const resp = await fetch(`${base}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: 'include',
  });
  if (!resp.ok) {
    throw new Error(`Request failed with status ${resp.status}`);
  }
  const blob = await resp.blob();
  const url = URL.createObjectURL(blob);
  if (filename) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// Phase 3: Advances, Reimbursements, Payroll & Statutory Reports
export async function getHrmAdvancesApi() {
  return await apiFetch('/hrm/advances');
}

export async function createHrmAdvanceApi(payload: {
  employee_id: number;
  type?: 'advance' | 'loan';
  amount: number;
  installments?: number;
  reason?: string;
}) {
  return await apiFetch('/hrm/advances', { method: 'POST', body: JSON.stringify(payload) });
}

export async function updateHrmAdvanceStatusApi(id: number, status: 'approved' | 'rejected') {
  return await apiFetch(`/hrm/advances/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
}

export async function getHrmReimbursementsApi() {
  return await apiFetch('/hrm/reimbursements');
}

export async function createHrmReimbursementApi(payload: {
  employee_id: number;
  title: string;
  category?: string;
  amount: number;
  expense_date?: string;
}) {
  return await apiFetch('/hrm/reimbursements', { method: 'POST', body: JSON.stringify(payload) });
}

export async function updateHrmReimbursementStatusApi(id: number, status: 'approved' | 'rejected') {
  return await apiFetch(`/hrm/reimbursements/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
}

export async function getHrmPayrollRunsApi() {
  return await apiFetch('/hrm/payroll/runs');
}

export async function runHrmPayrollApi(payload: {
  label: string;
  period_start: string;
  period_end: string;
  pay_date?: string;
  currency?: string;
}) {
  return await apiFetch('/hrm/payroll/run', { method: 'POST', body: JSON.stringify(payload) });
}

export async function approveHrmPayrollRunApi(id: number) {
  return await apiFetch(`/hrm/payroll/runs/${id}/approve`, { method: 'POST' });
}

export async function getHrmPayrollSlipsApi(payrollRunId?: number) {
  return await apiFetch(`/hrm/payroll/slips${payrollRunId ? `?payroll_run_id=${payrollRunId}` : ''}`);
}

export async function updateHrmPayrollSlipAdjustmentApi(
  id: number,
  payload: { commissions?: number; allowances?: number; other_deductions?: number; adjustment_notes?: string }
) {
  return await apiFetch(`/hrm/payroll/slips/${id}/adjustment`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function getHrmStatutoryReportApi(year?: number, month?: number) {
  const qs = new URLSearchParams();
  if (year) qs.set('year', String(year));
  if (month) qs.set('month', String(month));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return await apiFetch(`/hrm/reports/statutory${suffix}`);
}

// Phase 4: Integrations
export async function provisionHrmEmployeeUserApi(employeeId: number, payload: { role: string; password?: string }) {
  return await apiFetch(`/hrm/employees/${employeeId}/provision-user`, { method: 'POST', body: JSON.stringify(payload) });
}

export async function offboardHrmEmployeeApi(employeeId: number, payload: { reason: string; revoke_access?: boolean }) {
  return await apiFetch(`/hrm/employees/${employeeId}/offboard`, { method: 'POST', body: JSON.stringify(payload) });
}

export async function getHrmPosCommissionsApi(from?: string, to?: string) {
  const qs = new URLSearchParams();
  if (from) qs.set('from', from);
  if (to) qs.set('to', to);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return await apiFetch(`/hrm/pos-commissions${suffix}`);
}

export async function postHrmPayrollLedgerApi(runId: number) {
  return await apiFetch(`/hrm/payroll/${runId}/post-ledger`, { method: 'POST' });
}

export async function getHrmAvailabilityApi(date?: string) {
  return await apiFetch(`/hrm/availability${date ? `?date=${date}` : ''}`);
}

export async function getHrmEmployeeInventoryActionsApi(employeeId: number) {
  return await apiFetch(`/hrm/employees/${employeeId}/inventory-actions`);
}

// Phase 5: ESS Portal, Reviews & Alerts
export async function getHrmMyProfileApi() {
  return await apiFetch('/hrm/me/profile');
}

export async function getHrmMyPayslipsApi() {
  return await apiFetch('/hrm/me/payslips');
}

export async function getHrmMyLeaveBalanceApi() {
  return await apiFetch('/hrm/me/leave-balance');
}

export async function getHrmMyLeavesApi() {
  return await apiFetch('/hrm/me/leaves');
}

export async function submitHrmMyLeaveApi(payload: {
  leave_type_id: number;
  start_date: string;
  end_date: string;
  reason?: string;
}) {
  return await apiFetch('/hrm/me/leaves', { method: 'POST', body: JSON.stringify(payload) });
}

export async function getHrmReviewsApi(employeeId?: number) {
  return await apiFetch(`/hrm/reviews${employeeId ? `?employee_id=${employeeId}` : ''}`);
}

export async function createHrmReviewApi(payload: {
  employee_id: number;
  review_type: 'probation' | 'quarterly' | 'annual' | 'ad_hoc';
  period_label: string;
  review_date: string;
  overall_score: number;
  strengths?: string;
  improvements?: string;
  salary_recommendation?: number;
}) {
  return await apiFetch('/hrm/reviews', { method: 'POST', body: JSON.stringify(payload) });
}

export async function dispatchHrmExpiringAlertsApi() {
  return await apiFetch('/hrm/alerts/dispatch-expiring', { method: 'POST' });
}
