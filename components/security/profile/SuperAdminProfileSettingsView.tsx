'use client';

import React, { useState, useEffect } from 'react';
import { Settings, Save, CheckCircle2 } from 'lucide-react';
import { getAuthUser } from '@/lib/api';
import { useTranslation } from '@/components/common';

export const SuperAdminProfileSettingsView: React.FC = () => {
  const { translateText } = useTranslation();
  const [user, setUser] = useState<any>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const u = getAuthUser();
    setUser(u);
    if (u) {
      setName(u.name || '');
      setEmail(u.email || '');
    }
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="p-8 space-y-6 max-w-4xl mx-auto font-sans text-slate-800">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
          <Settings className="w-7 h-7 text-brand" />
          {translateText('Profile Settings & Password Security')}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {translateText('Update display name, contact email, and account login password')}
        </p>
      </div>

      {saved && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {translateText('Profile settings updated successfully!')}
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-3xl p-8 shadow-xs space-y-6">
        <div className="space-y-4 text-xs">
          <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider text-slate-400">
            {translateText('Personal Details')}
          </h2>

          <div>
            <label className="block font-bold text-slate-700 mb-1">{translateText('Display Name')}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-900"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">{translateText('Email Address')}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-900"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-6 space-y-4 text-xs">
          <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider text-slate-400">
            {translateText('Security & Password')}
          </h2>

          <div>
            <label className="block font-bold text-slate-700 mb-1">{translateText('Current Password')}</label>
            <input
              type="password"
              placeholder="••••••••"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-900"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">{translateText('New Password')}</label>
            <input
              type="password"
              placeholder={translateText('Enter new strong password')}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-900"
            />
          </div>
        </div>

        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            className="px-6 py-3 bg-brand hover:bg-brand-hover font-bold text-xs text-white rounded-xl shadow-md shadow-brand/20 transition-all flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" /> {translateText('Save Profile Changes')}
          </button>
        </div>
      </form>
    </div>
  );
};
