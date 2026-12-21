/**
 * Author: Antigravity Team
 * Date: 2026-12-21
 * Task: QA-CONSOLIDATE-DUPLICATES - Remove duplicate OrgStaffTransferPanel (canonical in /organization/staff)
 */

'use client';

import React from 'react';
import { SuperAdminStoresView } from '@/components/security/stores';
import { OrgMultiStorePolicyCard } from '@/components/organization/suite/OrgMultiStorePolicyCard';

export default function OrganizationOutletsPage() {
  return (
    <div className="space-y-6 w-full font-sans pb-10">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Store Outlets &amp; Hubs</h1>
        <p className="text-xs text-slate-500 font-medium mt-1">
          Manage physical store locations, warehouses, receipt headers, and branch credentials.
        </p>
      </div>

      <OrgMultiStorePolicyCard />
      <SuperAdminStoresView />
    </div>
  );
}
