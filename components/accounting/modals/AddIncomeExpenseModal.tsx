/**
 * Author: Antigravity Team
 * Date: 2026-12-29
 * Task: Wave 2B - Financial Suite Redesign
 */

'use client';

import React, { useState, useEffect } from 'react';
import { X, ArrowDownRight, ArrowUpRight, Loader2, CheckCircle2, DollarSign } from 'lucide-react';
import { createExpenseApi, createIncomeApi } from '@/lib/api';
import { Portal } from '@/components/ui/Portal';
import { useTranslation, useToast } from '@/components/common';

interface AddIncomeExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultType?: 'expense' | 'income';
}

export function AddIncomeExpenseModal({
  isOpen,
  onClose,
  onSuccess,
  defaultType = 'expense',
}: AddIncomeExpenseModalProps) {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [entryType, setEntryType] = useState<'expense' | 'income'>(defaultType);
  const [category, setCategory] = useState(defaultType === 'expense' ? 'Rent & Utilities' : 'Consulting / Sales');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setEntryType(defaultType);
      setCategory(defaultType === 'expense' ? 'Rent & Utilities' : 'Consulting / Sales');
    }
  }, [isOpen, defaultType]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, saving, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!description.trim() || isNaN(numAmount) || numAmount <= 0) {
      toast.error(translateText('Please fill out all required fields with a valid amount.'));
      return;
    }

    try {
      setSaving(true);
      if (entryType === 'expense') {
        await createExpenseApi({
          category,
          description: description.trim(),
          amount: numAmount,
          date_paid: date,
        });
        toast.success(translateText('Expense recorded successfully.'));
      } else {
        await createIncomeApi({
          source: category,
          description: description.trim(),
          amount: numAmount,
          date_received: date,
        });
        toast.success(translateText('Income recorded successfully.'));
      }
      setDescription('');
      setAmount('');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || translateText('Failed to record ledger entry'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Portal>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget && !saving) onClose();
        }}
        className="fixed inset-0 z-[9999] bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4 font-sans select-none"
      >
        <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden flex flex-col">
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-800/60">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shadow-xs text-white ${
                  entryType === 'expense' ? 'bg-rose-500' : 'bg-emerald-600'
                }`}
              >
                {entryType === 'expense' ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
              </div>
              <div>
                <h3 className="font-black text-sm text-slate-900 dark:text-slate-100">
                  {entryType === 'expense' ? translateText('Record General Expense') : translateText('Record Operating Income')}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">{translateText('Post journal voucher to general ledger')}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Form Body */}
          <form onSubmit={handleSubmit} className="p-6 space-y-3.5">
            {/* Type Selector */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  setEntryType('expense');
                  setCategory('Rent & Utilities');
                }}
                className={`py-2 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  entryType === 'expense'
                    ? 'bg-rose-500 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <ArrowDownRight className="w-3.5 h-3.5" />
                <span>{translateText('Expense (Debit)')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEntryType('income');
                  setCategory('Consulting / Sales');
                }}
                className={`py-2 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  entryType === 'income'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>{translateText('Income (Credit)')}</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {entryType === 'expense' ? translateText('Expense Category *') : translateText('Income Source *')}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-brand"
              >
                {entryType === 'expense' ? (
                  <>
                    <option value="Rent & Utilities">{translateText('Rent & Utilities')}</option>
                    <option value="Salaries & Payroll">{translateText('Salaries & Payroll')}</option>
                    <option value="Office & Store Supplies">{translateText('Office & Store Supplies')}</option>
                    <option value="Marketing & Advertising">{translateText('Marketing & Advertising')}</option>
                    <option value="Hardware & Software Maintenance">{translateText('Hardware & Maintenance')}</option>
                    <option value="Logistics & Delivery">{translateText('Logistics & Delivery')}</option>
                    <option value="Other Operating Expense">{translateText('Other Operating Expense')}</option>
                  </>
                ) : (
                  <>
                    <option value="Consulting / Sales">{translateText('Consulting & Direct Sales')}</option>
                    <option value="Service Fees">{translateText('Service Fees & Retainers')}</option>
                    <option value="Interest & Treasury Dividends">{translateText('Interest & Dividends')}</option>
                    <option value="Sublease & Rental">{translateText('Sublease & Rental')}</option>
                    <option value="Miscellaneous Revenue">{translateText('Miscellaneous Revenue')}</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{translateText('Description / Memo *')}</label>
              <input
                type="text"
                required
                placeholder={translateText('e.g. Monthly electricity bill for Main Store')}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{translateText('Amount ($) *')}</label>
                <div className="relative">
                  <DollarSign className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 text-xs font-mono font-bold focus:outline-none focus:ring-1 focus:ring-brand"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{translateText('Transaction Date *')}</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                {translateText('Cancel')}
              </button>
              <button
                type="submit"
                disabled={saving || !description.trim() || !amount}
                className={`flex-1 py-2.5 rounded-xl text-white text-xs font-black shadow-md disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5 transition-all ${
                  entryType === 'expense'
                    ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/20'
                    : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                }`}
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>{translateText('Post Ledger Entry')}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
}

export default AddIncomeExpenseModal;
