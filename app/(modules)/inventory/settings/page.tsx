/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Inventory-Phase-5 - Settings + Alerts (#31), Period Locks (#41), Webhooks (#43)
 */

import { InventorySettingsCard } from '@/components/inventory';
import { InventoryGovernanceSuitePanel } from '@/components/inventory/suite/InventoryGovernanceSuitePanel';

export default function InventorySettingsPage() {
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <InventorySettingsCard />
      <InventoryGovernanceSuitePanel />
    </div>
  );
}
