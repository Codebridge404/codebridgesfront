/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Inventory-Phase-4 - Transfers + Par-Level Matrix & Auto-Replenishment (#39)
 */

import { TransfersManagementView } from '@/components/inventory';
import { InventoryParLevelPanel } from '@/components/inventory/suite/InventoryParLevelPanel';

export default function TransfersPage() {
  return (
    <div className="space-y-6">
      <TransfersManagementView />
      <InventoryParLevelPanel />
    </div>
  );
}
