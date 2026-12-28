/**
 * Author: Antigravity Team
 * Date: 2026-12-28
 * Task: Track 1 — Super Admin Frontend Enhancements (#46-#48)
 */

'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, X, Wand2 } from 'lucide-react';
import { CreateOrgModal, TenantDetailDrawer, ImpersonateModal } from '@/components/tenant';
import { ConfirmDialog, useTranslation } from '@/components/common';
import { Tenant } from './types';
import { useTenantsManager } from './useTenantsManager';
import { TenantFilterBar } from './TenantFilterBar';
import { TenantTable } from './TenantTable';
import { EditTenantModal } from './EditTenantModal';
import { TenantSubscriptionModal } from './TenantSubscriptionModal';
import { TenantTrialModal } from './TenantTrialModal';
import { TenantDomainsModal } from './TenantDomainsModal';
import { TenantProvisionWizardModal } from './TenantProvisionWizardModal';

export function SuperAdminTenantsView() {
  const { translateText } = useTranslation();
  const m = useTenantsManager();
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [showProvisionWizard, setShowProvisionWizard] = useState(false);

  return (
    <div className="space-y-3 w-full font-sans pb-6">
      {/* Toast Notification */}
      <AnimatePresence>
        {m.notification && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`px-4 py-3 rounded-2xl border flex items-center justify-between text-xs font-bold shadow-sm ${
              m.notification.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {m.notification.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              {m.notification.message}
            </div>
            <button
              type="button"
              onClick={() => {}}
              className="cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* White-Label Provisioning Wizard Quick Action Header (#47) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 rounded-2xl px-4 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Wand2 className="w-4 h-4" />
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 font-medium truncate">
            {translateText(
              'Launch the 4-step guided wizard to provision a white-label organization with custom domain, owner, branch, plan, and modules.'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowProvisionWizard(true)}
          className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-xs shadow-sm shadow-blue-600/25 inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0"
        >
          <Wand2 className="w-3.5 h-3.5" />
          <span>{translateText('Provision Wizard')}</span>
        </button>
      </div>

      {/* Filter & Metric Bar */}
      <TenantFilterBar
        stats={m.stats}
        loading={m.loading}
        search={m.search}
        setSearch={m.setSearch}
        filterTier={m.filterTier}
        setFilterTier={m.setFilterTier}
        filterStatus={m.filterStatus}
        setFilterStatus={m.setFilterStatus}
        viewMode={viewMode}
        setViewMode={setViewMode}
        onRefresh={m.loadTenants}
        onOpenCreateModal={() => m.setShowCreateModal(true)}
      />

      {/* Tenants Data Grid (Table & Cards) */}
      <TenantTable
        tenants={m.tenants}
        loading={m.loading}
        viewMode={viewMode}
        onOpenCreateModal={() => m.setShowCreateModal(true)}
        onOpenDrawer={(tenant: Tenant) => m.setDrawerTenant(tenant)}
        onOpenImpersonate={(tenant: Tenant) => m.setImpersonateTenant(tenant)}
        onOpenEdit={(tenant: Tenant, e: React.MouseEvent) => m.handleOpenEditModal(tenant, e)}
        onOpenSub={(tenant: Tenant, e: React.MouseEvent) => {
          e.stopPropagation();
          m.setSelectedTenant(tenant);
          m.setShowSubModal(true);
        }}
        onOpenTrial={(tenant: Tenant, e: React.MouseEvent) => {
          e.stopPropagation();
          m.setTrialTenant(tenant);
        }}
        onOpenDomains={(tenant: Tenant, e: React.MouseEvent) => {
          e.stopPropagation();
          m.setDomainsTenant(tenant);
        }}
        onToggleSuspend={(tenant: Tenant, e: React.MouseEvent) => m.handleSuspendToggle(tenant, e)}
        onDelete={(tenant: Tenant, e: React.MouseEvent) => m.handleDeleteTenant(tenant, e)}
      />

      {/* Create Tenant Modal */}
      <CreateOrgModal
        isOpen={m.showCreateModal}
        onClose={() => m.setShowCreateModal(false)}
        onOrgCreated={() => {
          m.setShowCreateModal(false);
          m.loadTenants();
        }}
      />

      {/* 4-Step White-Label Tenant Provisioning Wizard (#47) */}
      <TenantProvisionWizardModal
        isOpen={showProvisionWizard}
        onClose={() => setShowProvisionWizard(false)}
        onProvisioned={() => {
          setShowProvisionWizard(false);
          m.loadTenants();
        }}
      />

      {/* Edit Tenant & Owner Modal */}
      <EditTenantModal
        isOpen={m.showEditModal}
        onClose={() => m.setShowEditModal(false)}
        selectedTenant={m.selectedTenant}
        editForm={m.editForm}
        setEditForm={m.setEditForm}
        onSubmit={m.handleSaveEditTenant}
        actionLoading={m.actionLoading}
      />

      {/* Tenant Detail & Module Drawer */}
      <TenantDetailDrawer
        isOpen={Boolean(m.drawerTenant)}
        onClose={() => m.setDrawerTenant(null)}
        tenant={m.drawerTenant}
        onEditQuotas={(tenant: any) => m.handleOpenEditModal(tenant)}
        onImpersonate={(tenant: any) => m.setImpersonateTenant(tenant)}
        onToggleModule={() => m.loadTenants()}
      />

      {/* Impersonate Modal */}
      <ImpersonateModal
        isOpen={Boolean(m.impersonateTenant)}
        onClose={() => m.setImpersonateTenant(null)}
        tenant={m.impersonateTenant}
        onConfirm={m.handleStartImpersonate}
      />

      {/* Tenant Subscription Manager Modal */}
      <TenantSubscriptionModal
        isOpen={m.showSubModal}
        onClose={() => m.setShowSubModal(false)}
        tenant={m.selectedTenant}
        onUpdated={m.loadTenants}
      />

      {/* Trial Period Extender & VIP Pass Modal (FE #8) */}
      <TenantTrialModal
        isOpen={Boolean(m.trialTenant)}
        onClose={() => m.setTrialTenant(null)}
        tenant={m.trialTenant}
        onUpdated={m.loadTenants}
      />

      {/* Custom Domain & SSL Certificate Manager Modal (FE #41) */}
      <TenantDomainsModal
        isOpen={Boolean(m.domainsTenant)}
        onClose={() => m.setDomainsTenant(null)}
        tenant={m.domainsTenant}
      />

      {/* Confirm Action Dialog */}
      <ConfirmDialog
        isOpen={m.confirmModal.isOpen}
        title={m.confirmModal.title}
        description={m.confirmModal.description}
        variant={m.confirmModal.variant}
        confirmText={m.confirmModal.confirmText}
        requireTypingMatch={m.confirmModal.requireTypingMatch}
        details={m.confirmModal.details}
        onConfirm={m.confirmModal.onConfirm}
        onClose={() => m.setConfirmModal((prev: any) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
