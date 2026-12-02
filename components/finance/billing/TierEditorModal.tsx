/**
 * Author: Antigravity Team
 * Date: 2026-12-02
 * Task: Dynamic Client Tier Create & Edit Modal
 */

'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';
import { ClientTierItem } from './types';

interface TierEditorModalProps {
  isOpen: boolean;
  editingTier: ClientTierItem | null;
  onClose: () => void;
  onSave: (payload: Record<string, any>, editingTier: ClientTierItem | null) => Promise<void>;
  saving: boolean;
}

export function TierEditorModal({
  isOpen,
  editingTier,
  onClose,
  onSave,
  saving,
}: TierEditorModalProps) {
  const { translateText } = useTranslation();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [outlets, setOutlets] = useState('5');
  const [registers, setRegisters] = useState('15');
  const [users, setUsers] = useState('25');
  const [sortOrder, setSortOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTier) {
      setName(editingTier.name);
      setCode(editingTier.code);
      setDescription(editingTier.description || '');
      setOutlets(String(editingTier.default_max_outlets));
      setRegisters(String(editingTier.default_max_registers));
      setUsers(String(editingTier.default_max_users));
      setSortOrder(String(editingTier.sort_order));
      setIsActive(Boolean(editingTier.is_active));
    } else {
      setName('');
      setCode('');
      setDescription('');
      setOutlets('5');
      setRegisters('15');
      setUsers('25');
      setSortOrder('0');
      setIsActive(true);
    }
  }, [isOpen, editingTier]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(
      {
        name: name.trim(),
        ...(editingTier ? {} : { code: code.trim() || undefined }),
        description: description.trim() || null,
        default_max_outlets: Math.max(1, parseInt(outlets, 10) || 1),
        default_max_registers: Math.max(1, parseInt(registers, 10) || 1),
        default_max_users: Math.max(1, parseInt(users, 10) || 1),
        sort_order: Math.max(0, parseInt(sortOrder, 10) || 0),
        is_active: isActive,
      },
      editingTier
    );
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs font-sans">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-black text-slate-900">
              {editingTier ? translateText('Edit Client Tier') : translateText('Create Client Tier')}
            </h3>
            <button type="button" onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Tier Name *')}</label>
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Tier Code')}</label>
                <input
                  type="text"
                  disabled={Boolean(editingTier)}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="auto_from_name"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Default Outlets')}</label>
                <input type="number" min="1" required value={outlets} onChange={(e) => setOutlets(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Default Registers')}</label>
                <input type="number" min="1" required value={registers} onChange={(e) => setRegisters(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Default Staff')}</label>
                <input type="number" min="1" required value={users} onChange={(e) => setUsers(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">{translateText('Description')}</label>
              <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                <span>{translateText('Active Tier')}</span>
              </label>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-500">{translateText('Sort Order')}</span>
                <input type="number" min="0" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="w-16 px-2 py-1 rounded-lg border border-slate-200 text-center" />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer">
                {translateText('Cancel')}
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-brand text-white font-extrabold cursor-pointer disabled:opacity-50">
                {saving ? translateText('Saving...') : editingTier ? translateText('Save Tier') : translateText('Create Tier')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
}
