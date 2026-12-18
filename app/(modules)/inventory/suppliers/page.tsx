/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Inventory-Phase-5 - Suppliers + ASN (#28), RTV (#32), Consignment/VMI (#37)
 */

import React from 'react';
import { Metadata } from 'next';
import { SuperAdminSuppliersView } from '@/components/crm/suppliers';
import { InventorySupplierSuitePanel } from '@/components/inventory/suite/InventorySupplierSuitePanel';

export const metadata: Metadata = {
  title: 'Suppliers & Vendors Directory | Inventory Hub',
  description: 'Manage procurement vendors, supply partners, and contact profiles.',
};

export default function InventorySuppliersPage() {
  return (
    <div className="space-y-6">
      <SuperAdminSuppliersView />
      <InventorySupplierSuitePanel />
    </div>
  );
}
