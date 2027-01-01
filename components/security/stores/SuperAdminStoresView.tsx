'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import {
  getOutletsApi,
  createOutletApi,
  updateOutletApi,
  getPlatformBillingSubscriptionApi,
  getAuthUser,
  TenantBillingUsage,
} from '@/lib/api';
import { SubscriptionHubModal } from '@/components/ui/SubscriptionHubModal';
import { StoreModal } from './StoreModal';
import { StoreMetricsCards } from './StoreMetricsCards';
import { StoreCardGrid } from './StoreCardGrid';
import { useTranslation } from '@/components/common';

export const SuperAdminStoresView: React.FC = () => {
  const { translateText } = useTranslation();
  const [stores, setStores] = useState<any[]>([]);
  const [billingUsage, setBillingUsage] = useState<TenantBillingUsage | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStore, setEditingStore] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    phone: '',
    address: '',
    receipt_header: 'Thank you for shopping at Dreams POS!',
    receipt_footer: 'Please visit us again soon!',
  });
  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    loadStores();
  }, []);

  const loadStores = async () => {
    try {
      setLoading(true);
      const [outletsRes, billingRes] = await Promise.allSettled([
        getOutletsApi(search || undefined),
        getPlatformBillingSubscriptionApi(),
      ]);
      if (outletsRes.status === 'fulfilled') {
        setStores(outletsRes.value.data || []);
      }
      if (billingRes.status === 'fulfilled' && billingRes.value?.data?.usage) {
        setBillingUsage(billingRes.value.data.usage);
      }
    } catch (err: any) {
      console.error('Failed to load store outlets:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadStores();
  };

  const handleOpenCreateModal = () => {
    setEditingStore(null);
    setFormData({
      name: '',
      code: 'STORE-' + Math.floor(100 + Math.random() * 900),
      phone: '',
      address: '',
      receipt_header: 'Thank you for shopping at Dreams POS!',
      receipt_footer: 'Please visit us again soon!',
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (st: any) => {
    setEditingStore(st);
    setFormData({
      name: st.name,
      code: st.code,
      phone: st.phone || '',
      address: st.address || '',
      receipt_header: st.receipt_header || 'Thank you for shopping at Dreams POS!',
      receipt_footer: st.receipt_footer || 'Please visit us again soon!',
    });
    setIsModalOpen(true);
  };

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setNotification(null);

      if (editingStore) {
        await updateOutletApi(editingStore.id, {
          name: formData.name,
          phone: formData.phone,
          address: formData.address,
          receipt_header: formData.receipt_header,
          receipt_footer: formData.receipt_footer,
        });
        setNotification({ type: 'success', message: 'Store outlet details updated' });
      } else {
        await createOutletApi({
          name: formData.name,
          code: formData.code,
          phone: formData.phone,
          address: formData.address,
          receipt_header: formData.receipt_header,
          receipt_footer: formData.receipt_footer,
        });
        setNotification({ type: 'success', message: 'New store branch created' });
      }

      setIsModalOpen(false);
      loadStores();
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err.message || 'Operation failed. Check server connection.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (st: any) => {
    try {
      setLoading(true);
      await updateOutletApi(st.id, { is_active: !st.is_active });
      setNotification({
        type: 'success',
        message: `Store "${st.name}" status changed to ${!st.is_active ? 'Active' : 'Inactive'}`,
      });
      loadStores();
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Failed to toggle status.' });
      setLoading(false);
    }
  };

  const totalStores = billingUsage?.outlets_used ?? stores.length;
  const maxStores = billingUsage?.max_outlets ?? null;
  const maxRegisters = billingUsage?.max_registers ?? null;
  const isStoreLimitReached = maxStores !== null && maxStores > 0 && totalStores >= maxStores;
  const activeStores = stores.filter((s) => s.is_active).length;
  const totalRegisters = stores.reduce((acc, curr) => acc + (curr.registers_count || 0), 0);

  return (
    <div className="space-y-3 w-full pb-6">
      {/* Header Bar */}
      <motion.div
        initial={{ opacity: 0, x: -15 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2.5">
            <Building2 className="w-6 h-6 text-brand" />
            {translateText('Retail Branches & Store Outlets')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {translateText('Configure multi-location branches, thermal receipt headers, and branch terminal assignments')}
          </p>
        </div>

        <motion.button
          whileHover={isStoreLimitReached ? undefined : { scale: 1.03 }}
          whileTap={isStoreLimitReached ? undefined : { scale: 0.97 }}
          onClick={handleOpenCreateModal}
          disabled={isStoreLimitReached}
          title={
            isStoreLimitReached
              ? translateText('Store limit reached for your current subscription plan. Upgrade to add more outlets.')
              : undefined
          }
          className={`px-4 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center gap-2 self-start sm:self-auto ${
            isStoreLimitReached
              ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
              : 'bg-brand hover:bg-brand-hover text-white shadow-md shadow-brand/20 cursor-pointer'
          }`}
        >
          {isStoreLimitReached ? <Lock className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {isStoreLimitReached
            ? `${translateText('Store Limit Reached')} (${totalStores}/${maxStores})`
            : translateText('Create New Store')}
        </motion.button>
      </motion.div>

      {/* Subscription Quota Limit Banner */}
      {isStoreLimitReached && (
        <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/90 dark:border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold text-amber-900 dark:text-amber-200">
                {translateText('Store Outlet Quota Reached')} ({totalStores} / {maxStores})
              </p>
              <p className="text-amber-800/90 dark:text-amber-300/90 font-medium">
                {translateText(
                  'Your current subscription plan allows up to'
                )}{' '}
                <strong>{maxStores}</strong> {translateText('store outlet(s). Upgrade your plan to add more branches.')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowUpgradeModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{translateText('Upgrade Plan')}</span>
          </button>
        </div>
      )}

      {/* Metrics Cards */}
      <StoreMetricsCards
        totalStores={totalStores}
        activeStores={activeStores}
        totalRegisters={totalRegisters}
        maxStores={maxStores}
        maxRegisters={maxRegisters}
      />

      {/* Notifications */}
      {notification && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold flex items-center justify-between shadow-xs ${
            notification.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            )}
            <span>{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search Bar */}
      <div className="p-4 rounded-2xl bg-transparent border border-slate-300/80 flex items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder={translateText('Search store name or code...')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-transparent border border-slate-300/80 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand font-medium"
          />
        </form>
      </div>

      {/* Store Outlets Grid */}
      <StoreCardGrid
        stores={stores}
        loading={loading}
        onToggleActive={handleToggleActive}
        onEdit={handleOpenEditModal}
      />

      <StoreModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingStore={editingStore}
        formData={formData}
        setFormData={setFormData}
        onSave={handleSaveStore}
        saving={saving}
      />

      <SubscriptionHubModal
        isOpen={showUpgradeModal}
        onClose={() => {
          setShowUpgradeModal(false);
          loadStores();
        }}
        user={getAuthUser()}
        initialTab="plans"
      />
    </div>
  );
};
