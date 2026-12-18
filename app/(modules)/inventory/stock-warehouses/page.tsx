/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Inventory-Phase-1-5 - Warehouse Stock + Sub-Locations (#8) & Channel Buffers (#33)
 */

import { StockWarehousesView } from '@/components/inventory';
import { InventoryWarehouseSuitePanel } from '@/components/inventory/suite/InventoryWarehouseSuitePanel';

export default function StockWarehousesPage() {
  return (
    <div className="space-y-6">
      <StockWarehousesView />
      <InventoryWarehouseSuitePanel />
    </div>
  );
}
