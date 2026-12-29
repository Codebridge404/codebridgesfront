/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Briefcase, UserPlus, Search, Filter } from 'lucide-react';
import {
  getEmployeesApi,
  createEmployeeApi,
  updateEmployeeApi,
  deleteEmployeeApi,
  getDepartmentsApi,
  getOutletsApi,
} from '@/lib/api';
import { EmployeeModal } from './EmployeeModal';
import { EmployeeMetricsCards } from './EmployeeMetricsCards';
import { EmployeeCardGrid } from './EmployeeCardGrid';
import { EmployeeLifecycleDrawer } from './EmployeeLifecycleDrawer';
import { useConfirm, useToast, useTranslation } from '@/components/common';

export const SuperAdminEmployeesView: React.FC = () => {
  const { translateText } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();
  const [employees, setEmployees] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [outlets, setOutlets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<any>(null);
  const [viewingEmployee, setViewingEmployee] = useState<any | null>(null);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    department_id: '',
    outlet_id: '',
    designation: 'Cashier',
    employment_type: 'Full-time',
    salary: '450',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadEmployees();
    loadOptions();
  }, [selectedDept]);

  const loadEmployees = async () => {
    try {
      setLoading(true);
      const res = await getEmployeesApi(
        selectedDept ? parseInt(selectedDept, 10) : undefined,
        search || undefined
      );
      setEmployees(res.data || []);
    } catch (err: any) {
      console.error('Failed to load employees:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadOptions = async () => {
    try {
      const [deptRes, outletRes] = await Promise.all([getDepartmentsApi(), getOutletsApi()]);
      setDepartments(deptRes.data || []);
      setOutlets(outletRes.data || []);
    } catch (err: any) {
      console.error('Failed to load HRM options:', err);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadEmployees();
  };

  const handleOpenCreateModal = () => {
    setEditingEmployee(null);
    setFormData({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      department_id: departments[0]?.id ? departments[0].id.toString() : '',
      outlet_id: outlets[0]?.id ? outlets[0].id.toString() : '',
      designation: 'Cashier',
      employment_type: 'Full-time',
      salary: '450',
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (emp: any) => {
    setEditingEmployee(emp);
    setFormData({
      first_name: emp.first_name,
      last_name: emp.last_name,
      email: emp.email || '',
      phone: emp.phone || '',
      department_id: emp.department_id ? emp.department_id.toString() : '',
      outlet_id: emp.outlet_id ? emp.outlet_id.toString() : '',
      designation: emp.designation || 'Staff Member',
      employment_type: emp.employment_type || 'Full-time',
      salary: emp.salary ? emp.salary.toString() : '0',
    });
    setIsModalOpen(true);
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);

      const payload = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        phone: formData.phone,
        department_id: formData.department_id ? parseInt(formData.department_id, 10) : undefined,
        outlet_id: formData.outlet_id ? parseInt(formData.outlet_id, 10) : undefined,
        designation: formData.designation,
        employment_type: formData.employment_type,
        salary: parseFloat(formData.salary) || 0,
      };

      if (editingEmployee) {
        await updateEmployeeApi(editingEmployee.id, payload);
        toast.success(translateText('Employee profile updated'));
      } else {
        await createEmployeeApi(payload);
        toast.success(translateText('New employee onboarded'));
      }

      setIsModalOpen(false);
      loadEmployees();
    } catch (err: any) {
      toast.error(err?.message || translateText('Operation failed. Check server connection.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEmployee = async (emp: any) => {
    const confirmed = await confirm({
      title: translateText('Terminate Staff Record'),
      description: `${translateText('Are you sure you want to terminate/remove')} "${emp.first_name} ${emp.last_name}"?`,
      variant: 'danger',
      confirmText: translateText('Remove'),
      cancelText: translateText('Cancel'),
    });
    if (!confirmed) return;

    try {
      setLoading(true);
      await deleteEmployeeApi(emp.id);
      toast.success(translateText('Employee removed from records'));
      loadEmployees();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to remove employee.'));
      setLoading(false);
    }
  };

  const totalEmployees = employees.length;
  const activeStaff = employees.filter((e) => e.status === 'active').length;
  const totalPayroll = employees.reduce((acc, curr) => acc + (parseFloat(curr.salary) || 0), 0);

  return (
    <div className="space-y-4 max-w-7xl mx-auto text-slate-900 dark:text-slate-100">
      {/* Executive Header Card */}
      <div className="relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full bg-rose-500/10 dark:bg-rose-500/15 blur-3xl"
        />
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/70 dark:border-rose-900/60 flex items-center justify-center shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-slate-100">
              {translateText('Human Resources & Employee Directory')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {translateText(
                'Track staff profiles, payroll allocations, departmental structures, and store placement'
              )}
            </p>
          </div>
        </div>

        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={handleOpenCreateModal}
          className="relative z-10 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover active:bg-brand-active text-white font-bold text-xs shadow-md shadow-brand/20 transition-colors flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          {translateText('Onboard New Employee')}
        </motion.button>
      </div>

      {/* Metrics Cards */}
      <EmployeeMetricsCards
        totalEmployees={totalEmployees}
        activeStaff={activeStaff}
        totalPayroll={totalPayroll}
      />

      {/* Search & Department Filters Toolbar */}
      <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder={translateText('Search employee name, code, or email...')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand font-medium"
          />
        </form>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Filter className="w-4 h-4 text-slate-400 dark:text-slate-500" />
            {translateText('Department')}:
          </div>
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
          >
            <option value="">{translateText('All Departments')}</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Employees Grid */}
      <EmployeeCardGrid
        employees={employees}
        loading={loading}
        onEdit={handleOpenEditModal}
        onDelete={handleDeleteEmployee}
        onView={(emp) => setViewingEmployee(emp)}
      />

      {/* Employee Lifecycle, Custody & Appraisals Drawer */}
      <EmployeeLifecycleDrawer
        employee={viewingEmployee}
        onClose={() => setViewingEmployee(null)}
        onUpdated={() => {
          loadEmployees();
          setViewingEmployee(null);
        }}
      />

      <EmployeeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingEmployee={editingEmployee}
        formData={formData}
        setFormData={setFormData}
        onSave={handleSaveEmployee}
        saving={saving}
        departments={departments}
        outlets={outlets}
      />
    </div>
  );
};
