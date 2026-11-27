/**
 * Author: Antigravity Team
 * Date: 2026-11-19
 * Task: Full-Screen Popup Backdrop Audit
 */

'use client';

import React, { useState } from 'react';
import { X, ArrowDownRight, ArrowUpRight, Loader2, CheckCircle2, DollarSign } from 'lucide-react';
import { createExpenseApi, createIncomeApi } from '@/lib/api';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';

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
  const [entryType, setEntryType] = useState<'expense' | 'income'>(defaultType);
  const [category, setCategory] = useState(defaultType === 'expense' ? 'Rent & Utilities' : 'Consulting / Sales');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!description.trim() || isNaN(numAmount) || numAmount <= 0) {
      alert(translateText('Please fill out all required fields with a valid amount.'));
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
      } else {
        await createIncomeApi({
          source: category,
          description: description.trim(),
          amount: numAmount,
          date_received: date,
        });
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      alert(err.message || translateText('Failed to record ledger entry'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Portal><div className="fixed inset-0 z-[9999] cb-modal-backdrop flex items-center justify-center p-4 font-sans select-none">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shadow-xs text-white ${
              entryType === 'expense' ? 'bg-rose-500' : 'bg-emerald-600'
            }`}>
              {entryType === 'expense' ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="font-black text-sm text-slate-900">
                {entryType === 'expense' ? translateText('Record General Expense') : translateText('Record Operating Income')}
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">{translateText('Post journal voucher to general ledger')}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-3.5">
          {/* Type Selector */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => {
                setEntryType('expense');
                setCategory('Rent & Utilities');
              }}
              className={`py-2 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                entryType === 'expense'
                  ? 'bg-rose-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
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
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>{translateText('Income (Credit)')}</span>
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {entryType === 'expense' ? translateText('Expense Category *') : translateText('Income Source *')}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white focus:outline-none focus:ring-1 focus:ring-brand"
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
            <label className="block text-xs font-bold text-slate-700 mb-1">{translateText('Description / Memo *')}</label>
            <input
              type="text"
              required
              placeholder={translateText('e.g. Monthly electricity bill for Main Store')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{translateText('Amount ($) *')}</label>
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
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold focus:outline-none focus:ring-1 focus:ring-brand"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{translateText('Transaction Date *')}</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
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
    </div></Portal>
  );
}

export default AddIncomeExpenseModal;
