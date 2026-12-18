/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Inventory-Phase-3 - Reports + ABC Pareto (#25), Forecast (#35), Shrinkage (#40)
 */

import { InventoryReportsView } from '@/components/inventory';
import { InventoryAnalyticsSuitePanel } from '@/components/inventory/suite/InventoryAnalyticsSuitePanel';

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <InventoryReportsView />
      <InventoryAnalyticsSuitePanel />
    </div>
  );
}
