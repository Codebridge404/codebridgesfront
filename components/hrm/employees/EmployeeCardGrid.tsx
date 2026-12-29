/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - HRM Suite Redesign
 */

'use client';

import React from 'react';
import { motion, Variants } from 'framer-motion';
import { Briefcase, Building2, Phone, Mail, UserX, Edit3, Eye } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/mediaUtils';
import { useTranslation } from '@/components/common';

interface EmployeeCardGridProps {
  employees: any[];
  loading: boolean;
  onEdit: (emp: any) => void;
  onDelete: (emp: any) => void;
  onView?: (emp: any) => void;
}

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.04, duration: 0.25, ease: 'easeOut' as const },
  }),
};

export const EmployeeCardGrid: React.FC<EmployeeCardGridProps> = ({
  employees,
  loading,
  onEdit,
  onDelete,
  onView,
}) => {
  const { translateText } = useTranslation();

  if (loading) {
    return (
      <div className="p-12 text-center text-xs text-slate-500 dark:text-slate-400 font-medium">
        {translateText('Loading employees...')}
      </div>
    );
  }

  if (employees.length === 0) {
    return (
      <div className="p-12 text-center space-y-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800">
        <Briefcase className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
        <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
          {translateText('No employees found in directory')}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {employees.map((emp, idx) => (
        <motion.div
          key={emp.id}
          custom={idx}
          initial="hidden"
          animate="visible"
          variants={cardVariants}
          whileHover={{ y: -2 }}
          className={`p-5 rounded-2xl border shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-shadow flex flex-col justify-between space-y-4 ${
            emp.status === 'active'
              ? 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'
              : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 opacity-70'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div
                className={`flex items-center gap-3 ${onView ? 'cursor-pointer group/emp' : ''}`}
                onClick={() => onView && onView(emp)}
                title={onView ? translateText('Click to view full employee profile') : undefined}
              >
                <div className="relative w-10 h-10 rounded-2xl bg-brand/10 dark:bg-brand/20 text-brand dark:text-blue-400 border border-brand/20 flex items-center justify-center font-bold text-sm overflow-hidden shrink-0 select-none">
                  <span>
                    {emp.first_name ? emp.first_name[0] : ''}
                    {emp.last_name ? emp.last_name[0] : ''}
                  </span>
                  {resolveMediaUrl(
                    emp.avatar_url || emp.avatar || emp.photo_url || emp.logo_url
                  ) && (
                    <img
                      src={
                        resolveMediaUrl(
                          emp.avatar_url || emp.avatar || emp.photo_url || emp.logo_url
                        )!
                      }
                      alt={`${emp.first_name || ''} ${emp.last_name || ''}`}
                      className="absolute inset-0 w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  )}
                </div>
                <div>
                  <h3
                    className={`font-bold text-slate-900 dark:text-slate-100 text-sm ${
                      onView
                        ? 'group-hover/emp:text-brand dark:group-hover/emp:text-blue-400 group-hover/emp:underline'
                        : ''
                    } transition-colors`}
                  >
                    {emp.first_name} {emp.last_name}
                  </h3>
                  <p className="text-[11px] text-brand dark:text-blue-400 font-semibold">
                    {emp.designation || translateText('Staff Member')}
                  </p>
                </div>
              </div>

              <span
                className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  emp.status === 'active'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {translateText(emp.status)}
              </span>
            </div>

            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 font-medium">
              {emp.email && (
                <p className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  <span className="truncate">{emp.email}</span>
                </p>
              )}
              {emp.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  <span>{emp.phone}</span>
                </p>
              )}
              <p className="flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                <span>
                  {emp.department_name || translateText('General Dept')} •{' '}
                  {emp.outlet_name || translateText('Main Outlet')}
                </span>
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">
                {emp.employment_type ? translateText(emp.employment_type) : ''}
              </span>
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                ${parseFloat(emp.salary || '0').toFixed(2)}/mo
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
            {onView && (
              <button
                type="button"
                onClick={() => onView(emp)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-brand dark:hover:text-blue-400 text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700"
                title={translateText('View Full Profile')}
              >
                <Eye className="w-3.5 h-3.5 text-brand dark:text-blue-400" />
                <span>{translateText('Profile')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onDelete(emp)}
              className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
              title={translateText('Terminate Staff Record')}
            >
              <UserX className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onEdit(emp)}
              className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              {translateText('Edit')}
            </button>
          </div>
        </motion.div>
      ))}
    </div>
  );
};
