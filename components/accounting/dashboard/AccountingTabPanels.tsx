/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Financial-Phases-1-5 - Wire Full Bilingual Financial & Accounting Suite Views
 */

'use client';

import React from 'react';
import {
  AccountingKpiCards,
  CashFlowTrajectoryCard,
  InvoicesArCard,
  BillsApCard,
} from './index';
import { FinanceCoaAndAssetsView } from '../coa/FinanceCoaAndAssetsView';
import { FinanceJournalsView } from '../journals/FinanceJournalsView';
import { FinanceInvoicesView } from '../invoices/FinanceInvoicesView';
import { FinanceBillsView } from '../bills/FinanceBillsView';
import { FinanceBankReconView } from '../bank/FinanceBankReconView';
import { FinanceReportsHubView } from '../reports/FinanceReportsHubView';
import { FinanceCostAllocationsView } from '../expenses/FinanceCostAllocationsView';
import { FinanceApprovalsAuditView } from '../access/FinanceApprovalsAuditView';
import { FinanceSettingsPeriodsView } from '../settings/FinanceSettingsPeriodsView';

export interface AccountingBankAccount {
  id: number;
  bank_name?: string;
  account_name?: string;
  account_number?: string;
  currency?: string;
  balance?: number;
  current_balance?: number;
  status?: string;
}

interface AccountingTabPanelsProps {
  currentTab: string;
  bankAccounts: AccountingBankAccount[];
  loadingAccounts?: boolean;
  reconciliationStats?: { resolved: number; pending: number; discrepancy: number };
  loadingRecon?: boolean;
  journalVouchersCount?: number;
  staffCounts?: { accountants: number; clerks: number; auditors: number };
  loadingStaff?: boolean;
  settingsSaved?: boolean;
  setSettingsSaved?: (v: boolean) => void;
}

export function AccountingTabPanels({
  currentTab,
  bankAccounts,
}: AccountingTabPanelsProps) {
  if (currentTab === 'overview') {
    return (
      <div className="space-y-6">
        <AccountingKpiCards />
        <CashFlowTrajectoryCard />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <InvoicesArCard />
          <BillsApCard />
        </div>
      </div>
    );
  }

  if (currentTab === 'coa') return <FinanceCoaAndAssetsView />;
  if (currentTab === 'journals') return <FinanceJournalsView />;
  if (currentTab === 'invoices') return <FinanceInvoicesView />;
  if (currentTab === 'bills') return <FinanceBillsView />;
  if (currentTab === 'bank') return <FinanceBankReconView bankAccounts={bankAccounts || []} />;
  if (currentTab === 'reports') return <React.Suspense fallback={null}><FinanceReportsHubView /></React.Suspense>;
  if (currentTab === 'expenses') return <FinanceCostAllocationsView />;
  if (currentTab === 'access') return <FinanceApprovalsAuditView />;
  if (currentTab === 'settings') return <FinanceSettingsPeriodsView />;

  return null;
}
