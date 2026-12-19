'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  getAuthUser,
  getActiveShiftApi,
  getSalesListApi,
  getReceiptApi,
} from '@/lib/api';
import { PosOrdersFilterBar } from './PosOrdersFilterBar';
import { PosOrdersTable } from './PosOrdersTable';
import { PosOnlineOrdersQueue } from '../suite/PosOnlineOrdersQueue';
import { ThermalReceiptModal } from '@/components/receipt/ThermalReceiptModal';
import { SalesReturnModal } from '@/components/returns/SalesReturnModal';
import { useTranslation } from '@/components/common';

export function PosOrdersManagementView() {
  const { translateText } = useTranslation();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [activeShift, setActiveShift] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTender, setFilterTender] = useState<string>('all');
  const [activeView, setActiveView] = useState<'transactions' | 'online'>('transactions');
  const [loading, setLoading] = useState(true);

  // Modals
  const [completedSale, setCompletedSale] = useState<any>(null);
  const [showReturnModal, setShowReturnModal] = useState(false);

  useEffect(() => {
    const currentUser = getAuthUser();
    if (!currentUser) {
      router.push('/login');
      return;
    }
    setUser(currentUser);
    loadOrdersData();
  }, [router]);

  const loadOrdersData = async () => {
    try {
      setLoading(true);
      const shiftRes = await getActiveShiftApi();
      if (shiftRes.data?.shift) {
        setActiveShift(shiftRes.data.shift);
      }

      try {
        const salesRes = await getSalesListApi();
        const salesList = salesRes.data || salesRes || [];
        setTransactions(Array.isArray(salesList) ? salesList : []);
      } catch {
        setTransactions([]);
      }
    } catch (err) {
      console.error('Failed to load transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleReprintReceipt = async (transaction: any) => {
    try {
      if (transaction.invoice_number) {
        const res = await getReceiptApi(transaction.invoice_number);
        setCompletedSale(res.data?.sale || res.sale || transaction);
      } else {
        setCompletedSale(transaction);
      }
    } catch {
      setCompletedSale(transaction);
    }
  };

  const filteredTransactions = transactions.filter((tx) => {
    const tenderMatch =
      filterTender === 'all' ||
      (tx.payment_method || tx.tender_type || 'cash').toLowerCase() === filterTender.toLowerCase();

    const searchMatch =
      !searchQuery ||
      tx.invoice_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tx.receipt_number?.toLowerCase().includes(searchQuery.toLowerCase());

    return tenderMatch && searchMatch;
  });

  return (
    <div className="space-y-3 w-full font-sans">
      {/* Header Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {translateText('Orders & Receipts')}
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            {translateText('Search completed checkout transactions, re-print thermal receipts, and initiate customer returns')}
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-brand-subtle text-brand border border-brand/20 w-fit">
          {filteredTransactions.length} {translateText('Transactions')}
        </span>
      </div>

      {/* View Switcher */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveView('transactions')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-colors cursor-pointer ${
            activeView === 'transactions'
              ? 'bg-brand text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          {translateText('Store Transactions')}
        </button>
        <button
          type="button"
          onClick={() => setActiveView('online')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-colors cursor-pointer ${
            activeView === 'online'
              ? 'bg-brand text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          {translateText('Online Orders Queue')}
        </button>
      </div>

      {activeView === 'online' ? (
        <PosOnlineOrdersQueue onOrderUpdated={loadOrdersData} />
      ) : (
        <>
          <PosOrdersFilterBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filterTender={filterTender}
            onFilterTenderChange={setFilterTender}
            onOpenReturnModal={() => setShowReturnModal(true)}
          />

          <PosOrdersTable
            transactions={filteredTransactions}
            loading={loading}
            onReprintReceipt={handleReprintReceipt}
          />
        </>
      )}

      {/* Modals */}
      {completedSale && (
        <ThermalReceiptModal
          isOpen={Boolean(completedSale)}
          onClose={() => setCompletedSale(null)}
          saleData={completedSale}
        />
      )}

      <SalesReturnModal
        isOpen={showReturnModal}
        onClose={() => setShowReturnModal(false)}
        onReturnProcessed={() => {
          setShowReturnModal(false);
          loadOrdersData();
        }}
      />
    </div>
  );
}
