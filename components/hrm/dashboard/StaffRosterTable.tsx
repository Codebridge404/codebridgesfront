/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Search, Loader2, Store, Eye } from 'lucide-react';
import { getEmployeesApi, getAuthToken } from '@/lib/api';
import { UserDetailModal } from '@/components/security/users/UserDetailModal';
import { resolveMediaUrl } from '@/lib/mediaUtils';
import { useTranslation } from '@/components/common';

interface Employee {
  id: string | number;
  name: string;
  code?: string;
  department?: string;
  role: string;
  outlet?: string;
  status: 'Active' | 'On Leave' | 'Probation';
  salary?: string;
  avatar_url?: string;
  raw?: any;
}

export function StaffRosterTable() {
  const { translateText } = useTranslation();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewingProfile, setViewingProfile] = useState<any | null>(null);

  useEffect(() => {
    async function loadStaff() {
      try {
        setLoading(true);
        const token = getAuthToken();
        if (!token) {
          setEmployees([]);
          return;
        }

        const empRes = await getEmployeesApi();
        const roster: Employee[] = [];

        if (empRes?.data) {
          const rawEmps = Array.isArray(empRes.data)
            ? empRes.data
            : empRes.data.data || [];
          rawEmps.forEach((e: any) => {
            roster.push({
              id: e.id,
              name:
                e.name ||
                e.full_name ||
                `${e.first_name || ''} ${e.last_name || ''}`.trim() ||
                'Employee',
              code: e.employee_code || e.code || `EMP-${String(e.id).substring(0, 6)}`,
              department: e.department_name || e.department?.name || 'General Operations',
              role: e.designation || e.position || e.role || 'Staff',
              outlet: e.outlet_name || 'All Outlets',
              status: e.is_active ? 'Active' : 'Probation',
              salary:
                e.salary && parseFloat(e.salary) > 0
                  ? `$${parseFloat(e.salary).toFixed(2)}/mo`
                  : 'Unassigned',
              avatar_url: e.avatar_url || e.avatar || e.photo_url || e.logo_url,
              raw: e,
            });
          });
        }

        setEmployees(roster);
      } catch (err) {
        console.error('Failed to load staff roster:', err);
      } finally {
        setLoading(false);
      }
    }
    loadStaff();
  }, []);

  const filteredEmployees = employees.filter(
    (e) =>
      e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (e.department && e.department.toLowerCase().includes(searchTerm.toLowerCase())) ||
      e.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
            {translateText('Employees Directory')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {translateText('Live headcount directory across store outlets and warehouse')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              placeholder={translateText('Search staff, code, or department...')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center justify-center gap-1.5">
          <Loader2 className="w-4 h-4 animate-spin text-brand" />
          <span>{translateText('Loading staff directory...')}</span>
        </div>
      ) : filteredEmployees.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400 font-medium space-y-1">
          <p>{translateText('No employee profiles found in this organization.')}</p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            {translateText('Click "Add Employee" above to add your first staff member.')}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase font-black text-[11px] tracking-wider border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">{translateText('Staff Member')}</th>
                <th className="py-3 px-4">{translateText('Department')}</th>
                <th className="py-3 px-4">{translateText('Store Outlet')}</th>
                <th className="py-3 px-4">{translateText('Designation')}</th>
                <th className="py-3 px-4">{translateText('Base Salary')}</th>
                <th className="py-3 px-4 text-right">{translateText('Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredEmployees.map((emp) => (
                <tr
                  key={emp.id}
                  onClick={() => setViewingProfile(emp.raw || emp)}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors cursor-pointer group/roster"
                  title={translateText('Click to view staff profile')}
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="relative w-8 h-8 rounded-xl bg-brand/10 dark:bg-brand/20 text-brand dark:text-blue-400 border border-brand/20 flex items-center justify-center font-black text-xs shrink-0 overflow-hidden select-none">
                        <span>{emp.name.substring(0, 2).toUpperCase()}</span>
                        {resolveMediaUrl(emp.avatar_url) && (
                          <img
                            src={resolveMediaUrl(emp.avatar_url)!}
                            alt={emp.name}
                            className="absolute inset-0 w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                            }}
                          />
                        )}
                      </div>
                      <div>
                        <p className="font-extrabold text-slate-900 dark:text-slate-100 text-xs group-hover/roster:text-brand dark:group-hover/roster:text-blue-400 group-hover/roster:underline transition-colors">
                          {emp.name}
                        </p>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                          {emp.code}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-700 dark:text-slate-300">
                    {emp.department}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <Store className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                      <span>{emp.outlet}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200 capitalize">
                    {emp.role}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-slate-100">
                    {emp.salary === 'Unassigned' ? translateText('Unassigned') : emp.salary}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider ${
                          emp.status === 'Active'
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                            : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {translateText(emp.status)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setViewingProfile(emp.raw || emp);
                        }}
                        className="p-1 rounded-lg text-slate-400 dark:text-slate-500 hover:text-brand dark:hover:text-blue-400 hover:bg-brand/10 dark:hover:bg-brand/20 transition-colors"
                        title={translateText('Display Profile')}
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Profile Detail Preview Modal */}
      {viewingProfile && (
        <UserDetailModal
          user={viewingProfile}
          onClose={() => setViewingProfile(null)}
          readOnly
        />
      )}
    </div>
  );
}
