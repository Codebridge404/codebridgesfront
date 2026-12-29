/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { motion, Variants } from 'framer-motion';
import { Building2, Plus, Search, Edit3, Trash2 } from 'lucide-react';
import {
  getDepartmentsApi,
  createDepartmentApi,
  updateDepartmentApi,
  deleteDepartmentApi,
} from '@/lib/api';
import { DepartmentModal } from './DepartmentModal';
import { DepartmentMetricsCards } from './DepartmentMetricsCards';
import { useConfirm, useToast, useTranslation } from '@/components/common';

export const SuperAdminDepartmentsView: React.FC = () => {
  const { translateText } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadDepartments();
  }, []);

  const loadDepartments = async () => {
    try {
      setLoading(true);
      const res = await getDepartmentsApi(search || undefined);
      setDepartments(res.data || []);
    } catch (err: any) {
      console.error('Failed to load departments:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadDepartments();
  };

  const handleOpenCreateModal = () => {
    setEditingDepartment(null);
    setFormData({
      name: '',
      code: 'DEPT-' + Math.floor(100 + Math.random() * 900),
      description: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (dept: any) => {
    setEditingDepartment(dept);
    setFormData({
      name: dept.name,
      code: dept.code,
      description: dept.description || '',
    });
    setIsModalOpen(true);
  };

  const handleSaveDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);

      if (editingDepartment) {
        await updateDepartmentApi(editingDepartment.id, {
          name: formData.name,
          description: formData.description || null,
        });
        toast.success(translateText('Department updated successfully.'));
      } else {
        await createDepartmentApi({
          name: formData.name,
          code: formData.code,
          description: formData.description || null,
        });
        toast.success(translateText('Department created successfully.'));
      }

      setIsModalOpen(false);
      loadDepartments();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to save department.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDepartment = async (dept: any) => {
    const confirmed = await confirm({
      title: translateText('Delete Department'),
      description: `${translateText('Are you sure you want to delete department')} "${dept.name}"? ${translateText('Employees in this department will need to be reassigned.')}`,
      variant: 'danger',
      confirmText: translateText('Delete'),
      cancelText: translateText('Cancel'),
    });
    if (!confirmed) return;

    try {
      await deleteDepartmentApi(dept.id);
      toast.success(
        `${translateText('Department')} "${dept.name}" ${translateText('deleted.')}`
      );
      loadDepartments();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to delete department.'));
    }
  };

  const totalDepts = departments.length;
  const totalStaffAcrossDepts = departments.reduce(
    (sum, d) => sum + (d.employees_count || 0),
    0
  );
  const avgStaff = totalDepts > 0 ? (totalStaffAcrossDepts / totalDepts).toFixed(1) : '0';

  const cardVariants: Variants = {
    hidden: { opacity: 0, y: 12 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { delay: i * 0.04, duration: 0.25, ease: 'easeOut' as const },
    }),
  };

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
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-slate-100">
              {translateText('Organizational Departments')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {translateText(
                'Structure your operational workforce into functional business divisions'
              )}
            </p>
          </div>
        </div>

        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={handleOpenCreateModal}
          className="relative z-10 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover active:bg-brand-active text-white font-bold text-xs shadow-md shadow-brand/20 transition-colors flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {translateText('Create Department')}
        </motion.button>
      </div>

      {/* Metrics Cards */}
      <DepartmentMetricsCards
        totalDepts={totalDepts}
        totalStaffAcrossDepts={totalStaffAcrossDepts}
        avgStaff={avgStaff}
      />

      {/* Search Toolbar */}
      <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder={translateText('Search department name or code...')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand font-medium"
          />
        </form>
      </div>

      {/* Departments Grid */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-500 dark:text-slate-400 font-medium">
          {translateText('Loading departments...')}
        </div>
      ) : departments.length === 0 ? (
        <div className="p-12 text-center space-y-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <Building2 className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
            {translateText('No departments configured yet')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {departments.map((dept, idx) => (
            <motion.div
              key={dept.id}
              custom={idx}
              initial="hidden"
              animate="visible"
              variants={cardVariants}
              whileHover={{ y: -2 }}
              className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-shadow flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                      {dept.name}
                    </h3>
                    <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                      {dept.code}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {dept.employees_count || 0} {translateText('Staff')}
                  </span>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium line-clamp-2">
                  {dept.description ||
                    translateText('No description provided for this department.')}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleDeleteDepartment(dept)}
                  className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                  title={translateText('Delete Department')}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenEditModal(dept)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  {translateText('Edit')}
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <DepartmentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingDepartment={editingDepartment}
        formData={formData}
        setFormData={setFormData}
        onSave={handleSaveDepartment}
        saving={saving}
      />
    </div>
  );
};
