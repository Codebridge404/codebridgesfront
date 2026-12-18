/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: Inventory-Phase-5 - Security + Master Data Audit Trail (#34)
 */

import { InventorySecurityView } from '@/components/inventory';
import { InventorySecurityAuditPanel } from '@/components/inventory/suite/InventorySecurityAuditPanel';

export default function SecurityPage() {
  return (
    <div className="space-y-6">
      <InventorySecurityView />
      <InventorySecurityAuditPanel />
    </div>
  );
}
