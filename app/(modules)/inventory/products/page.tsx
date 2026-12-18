/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Inventory-Phase-5 - Products + Branch Catalog Push & Override (#42)
 */

import { ProductsCatalogView } from '@/components/inventory';
import { InventoryCatalogPushPanel } from '@/components/inventory/suite/InventoryCatalogPushPanel';

export default function ProductsPage() {
  return (
    <div className="space-y-6">
      <ProductsCatalogView />
      <InventoryCatalogPushPanel />
    </div>
  );
}
