/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 1 - Create & Edit Drawer Modal with Catalog Quick-Select
 */

'use client';

import React, { useEffect, useState } from 'react';
import { X, Search, Sparkles } from 'lucide-react';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';
import {
  BillingInterval,
  SaasCatalogItem,
  SaasSubscriptionItem,
  SubscriptionStatus,
  getSubscriptionCatalogApi,
} from '@/lib/api/subscriptions';

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, any>, editingItem: SaasSubscriptionItem | null) => Promise<void>;
  editingItem: SaasSubscriptionItem | null;
  saving: boolean;
}

const CATEGORIES = [
  'Productivity',
  'Communication',
  'Engineering',
  'Design',
  'Cloud & Hosting',
  'CRM & Marketing',
  'Security',
  'Finance',
  'Other',
];

export function SubscriptionModal({
  isOpen,
  onClose,
  onSave,
  editingItem,
  saving,
}: SubscriptionModalProps) {
  const { translateText } = useTranslation();
  const [catalog, setCatalog] = useState<SaasCatalogItem[]>([]);
  const [catalogSearch, setCatalogSearch] = useState('');

  const [name, setName] = useState('');
  const [vendorDomain, setVendorDomain] = useState('');
  const [catalogId, setCatalogId] = useState<number | null>(null);
  const [logoUrl, setLogoUrl] = useState('');
  const [category, setCategory] = useState('Productivity');
  const [amount, setAmount] = useState('0');
  const [currency, setCurrency] = useState('USD');
  const [billingInterval, setBillingInterval] = useState<BillingInterval>('monthly');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [trialEndsAt, setTrialEndsAt] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Corporate Card');
  const [seatsPurchased, setSeatsPurchased] = useState('1');
  const [seatsAssigned, setSeatsAssigned] = useState('1');
  const [rating, setRating] = useState('5');
  const [status, setStatus] = useState<SubscriptionStatus>('active');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    getSubscriptionCatalogApi(catalogSearch)
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setCatalog(res.data);
        }
      })
      .catch(() => {});
  }, [isOpen, catalogSearch]);

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      setName(editingItem.name || '');
      setVendorDomain(editingItem.vendor_domain || '');
      setCatalogId(editingItem.catalog_id ?? null);
      setLogoUrl(editingItem.logo_url || '');
      setCategory(editingItem.category || 'Productivity');
      setAmount(String(editingItem.amount ?? 0));
      setCurrency(editingItem.currency || 'USD');
      setBillingInterval(editingItem.billing_interval || 'monthly');
      setStartDate(editingItem.start_date || new Date().toISOString().slice(0, 10));
      setTrialEndsAt(editingItem.trial_ends_at || '');
      setPaymentMethod(editingItem.payment_method || '');
      setSeatsPurchased(String(editingItem.seats_purchased ?? 1));
      setSeatsAssigned(String(editingItem.seats_assigned ?? 1));
      setRating(String(editingItem.rating ?? 5));
      setStatus(editingItem.status || 'active');
      setNotes(editingItem.notes || '');
    } else {
      setName('');
      setVendorDomain('');
      setCatalogId(null);
      setLogoUrl('');
      setCategory('Productivity');
      setAmount('');
      setCurrency('USD');
      setBillingInterval('monthly');
      setStartDate(new Date().toISOString().slice(0, 10));
      setTrialEndsAt('');
      setPaymentMethod('Corporate Card');
      setSeatsPurchased('1');
      setSeatsAssigned('1');
      setRating('5');
      setStatus('active');
      setNotes('');
    }
  }, [isOpen, editingItem]);

  if (!isOpen) return null;

  const handleSelectCatalog = (item: SaasCatalogItem) => {
    setCatalogId(item.id);
    setName(item.name);
    setVendorDomain(item.domain);
    setLogoUrl(item.logo_url || '');
    setCategory(item.category || 'Productivity');
    setBillingInterval(item.default_interval || 'monthly');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(
      {
        name: name.trim(),
        vendor_domain: vendorDomain.trim() || null,
        catalog_id: catalogId,
        logo_url: logoUrl.trim() || null,
        category,
        amount: parseFloat(amount) || 0,
        currency: currency.toUpperCase(),
        billing_interval: billingInterval,
        start_date: startDate,
        trial_ends_at: trialEndsAt || null,
        payment_method: paymentMethod.trim() || null,
        seats_purchased: Math.max(1, parseInt(seatsPurchased, 10) || 1),
        seats_assigned: Math.max(0, parseInt(seatsAssigned, 10) || 0),
        rating: Math.min(5, Math.max(1, parseInt(rating, 10) || 5)),
        status,
        notes: notes.trim() || null,
      },
      editingItem
    );
  };

  return (
    <Portal>
      <div className="fixed inset-0 cb-modal-backdrop z-[9999] flex items-center justify-end bg-slate-900/40 backdrop-blur-xs font-sans">
        <div className="bg-white h-full w-full max-w-xl shadow-2xl border-l border-slate-200 flex flex-col">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                {editingItem ? translateText('Edit Subscription') : translateText('Add SaaS Subscription')}
              </h3>
              <p className="text-xs text-slate-500">
                {translateText('Track recurring software costs, seats, and renewal dates')}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
            {/* Quick-Select Catalog */}
            {!editingItem && (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-700 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-brand" />
                    {translateText('Catalog Quick-Select')}
                  </span>
                  <div className="relative w-48">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      placeholder={translateText('Search Slack, Figma...')}
                      className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {catalog.slice(0, 12).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectCatalog(item)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer ${
                        catalogId === item.id
                          ? 'bg-brand text-white border-brand'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-brand/50'
                      }`}
                    >
                      {item.logo_url && (
                        <img src={item.logo_url} alt="" className="w-3.5 h-3.5 rounded-sm object-contain" />
                      )}
                      <span>{item.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Tool / Vendor Name *')}</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Figma Organization"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 focus:ring-2 focus:ring-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Vendor Domain')}</label>
                <input
                  type="text"
                  value={vendorDomain}
                  onChange={(e) => setVendorDomain(e.target.value)}
                  placeholder="figma.com"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 focus:ring-2 focus:ring-brand focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Category')}</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 focus:ring-2 focus:ring-brand focus:outline-none cursor-pointer"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{translateText(c)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Amount *')}</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="45.00"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 focus:ring-2 focus:ring-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Billing Interval')}</label>
                <select
                  value={billingInterval}
                  onChange={(e) => setBillingInterval(e.target.value as BillingInterval)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 focus:ring-2 focus:ring-brand focus:outline-none cursor-pointer"
                >
                  <option value="weekly">{translateText('Weekly')}</option>
                  <option value="monthly">{translateText('Monthly')}</option>
                  <option value="quarterly">{translateText('Quarterly')}</option>
                  <option value="annual">{translateText('Annual')}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Start Date *')}</label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 focus:ring-2 focus:ring-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Trial Ends At')}</label>
                <input
                  type="date"
                  value={trialEndsAt}
                  onChange={(e) => setTrialEndsAt(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 focus:ring-2 focus:ring-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Status')}</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as SubscriptionStatus)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 focus:ring-2 focus:ring-brand focus:outline-none cursor-pointer"
                >
                  <option value="active">{translateText('Active')}</option>
                  <option value="trial">{translateText('Trial')}</option>
                  <option value="paused">{translateText('Paused')}</option>
                  <option value="cancelled">{translateText('Cancelled')}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Currency')}</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 focus:ring-2 focus:ring-brand focus:outline-none cursor-pointer"
                >
                  <option value="USD">USD ($)</option>
                  <option value="KHR">KHR (៛)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Seats Purchased')}</label>
                <input
                  type="number"
                  min="1"
                  value={seatsPurchased}
                  onChange={(e) => setSeatsPurchased(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 focus:ring-2 focus:ring-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Seats Assigned')}</label>
                <input
                  type="number"
                  min="0"
                  value={seatsAssigned}
                  onChange={(e) => setSeatsAssigned(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 focus:ring-2 focus:ring-brand focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Payment Method')}</label>
                <input
                  type="text"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  placeholder="Corporate Visa •••• 4242 / Bakong KHQR"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 focus:ring-2 focus:ring-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">{translateText('Team Usage Rating (1-5)')}</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 focus:ring-2 focus:ring-brand focus:outline-none cursor-pointer"
                >
                  <option value="5">5 - Essential</option>
                  <option value="4">4 - Frequently Used</option>
                  <option value="3">3 - Moderate</option>
                  <option value="2">2 - Low Usage (Ghost Risk)</option>
                  <option value="1">1 - Unused</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">{translateText('Notes')}</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={translateText('Contract terms, owner, or cancellation reminders...')}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 focus:ring-2 focus:ring-brand focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 cursor-pointer"
              >
                {translateText('Cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-extrabold shadow-md shadow-brand/25 cursor-pointer disabled:opacity-50"
              >
                {saving
                  ? translateText('Saving...')
                  : editingItem
                    ? translateText('Save Changes')
                    : translateText('Add Subscription')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
}
