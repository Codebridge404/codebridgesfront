/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Inventory-Phase-2-3 - Purchase Orders + 3-Way Match (#19), Landed Cost (#27), FX (#30)
 */

import { PurchaseOrdersView } from '@/components/inventory';
import { InventoryProcurementSuitePanel } from '@/components/inventory/suite/InventoryProcurementSuitePanel';

export default function PurchaseOrdersPage() {
  return (
    <div className="space-y-6">
      <PurchaseOrdersView />
      <InventoryProcurementSuitePanel />
    </div>
  );
}
