/**
 * Offline Persistence Layer for SmartPOS Terminal (IndexedDB via `idb`)
 * Stores POS product catalog, categories, active cart, and pending offline sales
 * scoped strictly by (tenant_id, outlet_id, device_id).
 *
 * Security: Never stores passwords, cookies, or authentication tokens.
 */

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

const DB_NAME = 'CodeBridge_POS_OfflineDB';
const DB_VERSION = 2;

export interface OfflineScope {
  tenant_id: string;
  outlet_id: string;
  device_id: string;
}

export type OfflineSyncStatus = 'pending' | 'syncing' | 'synced' | 'failed';

export interface OfflineSaleRecord {
  offline_id: string;
  receipt_number: string;
  scope_key?: string;
  tenant_id?: string;
  outlet_id?: string;
  device_id?: string;
  register_id?: string;
  items: any[];
  tenders: { method?: string; tender_type?: string; amount: number; reference?: string }[];
  grand_total?: number;
  created_at: string;
  sync_status?: OfflineSyncStatus;
  sync_attempts?: number;
  error_message?: string;
  last_attempt_at?: string;
}

export interface OfflineSyncStats {
  pending: number;
  syncing: number;
  failed: number;
  totalUnsynced: number;
}

interface ScopedCatalogRecord {
  scoped_id: string;
  scope_key: string;
  tenant_id: string;
  outlet_id: string;
  device_id: string;
  id: string;
  payload: any;
  updated_at: string;
}

interface ScopedCartRecord {
  id: string; // scope_key
  scope_key: string;
  tenant_id: string;
  outlet_id: string;
  device_id: string;
  items: any[];
  updated_at: string;
}

interface PosOfflineDBSchema extends DBSchema {
  catalog: {
    key: string;
    value: ScopedCatalogRecord;
    indexes: { by_scope: string };
  };
  categories: {
    key: string;
    value: ScopedCatalogRecord;
    indexes: { by_scope: string };
  };
  active_cart: {
    key: string;
    value: ScopedCartRecord;
  };
  offline_sales: {
    key: string;
    value: OfflineSaleRecord;
    indexes: { by_scope: string; by_status: string };
  };
}

let dbPromise: Promise<IDBPDatabase<PosOfflineDBSchema>> | null = null;

export function resolveOfflineScope(override?: Partial<OfflineScope>): OfflineScope {
  let tenantId = override?.tenant_id || '';
  let outletId = override?.outlet_id || '';
  let deviceId = override?.device_id || '';

  if (typeof window !== 'undefined') {
    try {
      if (!tenantId) {
        const rawUser = localStorage.getItem('cb_auth_user');
        const parsed = rawUser ? JSON.parse(rawUser) : null;
        const targetTenantId = localStorage.getItem('cb_target_tenant_id');
        if (targetTenantId && String(parsed?.role || '').toLowerCase() === 'super_admin') {
          tenantId = targetTenantId;
        } else if (parsed) {
          tenantId = String(parsed?.tenant_id || parsed?.tenant?.id || '');
        }
        if (!tenantId) {
          tenantId = localStorage.getItem('active_tenant_id') || '';
        }
      }
      if (!outletId) {
        outletId = localStorage.getItem('cb_pos_active_outlet_id') || 'default_outlet';
      }
      if (!deviceId) {
        deviceId = localStorage.getItem('cb_device_install_id') || 'default_device';
      }
    } catch {
      // Fallback safely when storage is unavailable
    }
  }

  return {
    tenant_id: tenantId || 'default_tenant',
    outlet_id: outletId || 'default_outlet',
    device_id: deviceId || 'default_device',
  };
}

export function buildScopeKey(scope?: Partial<OfflineScope>): string {
  const s = resolveOfflineScope(scope);
  return `${s.tenant_id}::${s.outlet_id}::${s.device_id}`;
}

async function openDatabase(): Promise<IDBPDatabase<PosOfflineDBSchema>> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    throw new Error('IndexedDB is not available in this environment.');
  }
  if (!dbPromise) {
    dbPromise = openDB<PosOfflineDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion, _newVersion, transaction) {
        // Recreate catalog/categories stores cleanly on v2 so they use scoped keys + by_scope index
        if (oldVersion < 2) {
          if (db.objectStoreNames.contains('catalog')) {
            db.deleteObjectStore('catalog');
          }
          if (db.objectStoreNames.contains('categories')) {
            db.deleteObjectStore('categories');
          }
          const catStore = db.createObjectStore('catalog', { keyPath: 'scoped_id' });
          catStore.createIndex('by_scope', 'scope_key', { unique: false });

          const grpStore = db.createObjectStore('categories', { keyPath: 'scoped_id' });
          grpStore.createIndex('by_scope', 'scope_key', { unique: false });

          if (!db.objectStoreNames.contains('active_cart')) {
            db.createObjectStore('active_cart', { keyPath: 'id' });
          }

          if (!db.objectStoreNames.contains('offline_sales')) {
            const salesStore = db.createObjectStore('offline_sales', { keyPath: 'offline_id' });
            salesStore.createIndex('by_scope', 'scope_key', { unique: false });
            salesStore.createIndex('by_status', 'sync_status', { unique: false });
          } else {
            const salesStore = transaction.objectStore('offline_sales');
            if (!salesStore.indexNames.contains('by_scope')) {
              salesStore.createIndex('by_scope', 'scope_key', { unique: false });
            }
            if (!salesStore.indexNames.contains('by_status')) {
              salesStore.createIndex('by_status', 'sync_status', { unique: false });
            }
          }
        }
      },
      blocked() {
        console.warn('[IndexedDB] Upgrade blocked by another open tab.');
      },
      blocking() {
        dbPromise = null;
      },
      terminated() {
        dbPromise = null;
      },
    });
  }
  return dbPromise;
}

function isQuotaError(err: unknown): boolean {
  return (
    err instanceof DOMException &&
    (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED')
  );
}

async function withQuotaRecovery<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (isQuotaError(err)) {
      await clearSyncedOfflineSales();
      return await fn();
    }
    throw err;
  }
}

function sanitizeProductForStorage(item: any): any {
  if (!item || typeof item !== 'object') return item;
  const { access_token: _a, refresh_token: _r, password: _p, cookie: _c, ...safe } = item;
  return safe;
}

/* -------------------------------------------------------------------------- */
/* Product Catalog & Categories (Scoped by tenant_id, outlet_id, device_id)   */
/* -------------------------------------------------------------------------- */

export async function cacheCatalog(products: any[], scopeOverride?: Partial<OfflineScope>): Promise<void> {
  try {
    const scope = resolveOfflineScope(scopeOverride);
    const scopeKey = buildScopeKey(scope);
    await withQuotaRecovery(async () => {
      const db = await openDatabase();
      const tx = db.transaction('catalog', 'readwrite');
      const index = tx.store.index('by_scope');
      const existingKeys = await index.getAllKeys(scopeKey);
      for (const key of existingKeys) {
        await tx.store.delete(key);
      }
      const now = new Date().toISOString();
      for (const p of products) {
        if (!p || p.id === undefined || p.id === null) continue;
        const idStr = String(p.id);
        await tx.store.put({
          scoped_id: `${scopeKey}::${idStr}`,
          scope_key: scopeKey,
          tenant_id: scope.tenant_id,
          outlet_id: scope.outlet_id,
          device_id: scope.device_id,
          id: idStr,
          payload: sanitizeProductForStorage(p),
          updated_at: now,
        });
      }
      await tx.done;
    });
  } catch (err) {
    console.warn('[IndexedDB] Failed to cache catalog:', err);
  }
}

export async function getCachedCatalog(scopeOverride?: Partial<OfflineScope>): Promise<any[]> {
  try {
    const scopeKey = buildScopeKey(scopeOverride);
    const db = await openDatabase();
    const rows = await db.getAllFromIndex('catalog', 'by_scope', scopeKey);
    return rows.map((r) => r.payload);
  } catch (err) {
    console.warn('[IndexedDB] Failed to read cached catalog:', err);
    return [];
  }
}

export async function cacheCategories(categories: any[], scopeOverride?: Partial<OfflineScope>): Promise<void> {
  try {
    const scope = resolveOfflineScope(scopeOverride);
    const scopeKey = buildScopeKey(scope);
    await withQuotaRecovery(async () => {
      const db = await openDatabase();
      const tx = db.transaction('categories', 'readwrite');
      const index = tx.store.index('by_scope');
      const existingKeys = await index.getAllKeys(scopeKey);
      for (const key of existingKeys) {
        await tx.store.delete(key);
      }
      const now = new Date().toISOString();
      for (const c of categories) {
        if (!c || c.id === undefined || c.id === null) continue;
        const idStr = String(c.id);
        await tx.store.put({
          scoped_id: `${scopeKey}::${idStr}`,
          scope_key: scopeKey,
          tenant_id: scope.tenant_id,
          outlet_id: scope.outlet_id,
          device_id: scope.device_id,
          id: idStr,
          payload: sanitizeProductForStorage(c),
          updated_at: now,
        });
      }
      await tx.done;
    });
  } catch (err) {
    console.warn('[IndexedDB] Failed to cache categories:', err);
  }
}

export async function getCachedCategories(scopeOverride?: Partial<OfflineScope>): Promise<any[]> {
  try {
    const scopeKey = buildScopeKey(scopeOverride);
    const db = await openDatabase();
    const rows = await db.getAllFromIndex('categories', 'by_scope', scopeKey);
    return rows.map((r) => r.payload);
  } catch (err) {
    console.warn('[IndexedDB] Failed to read cached categories:', err);
    return [];
  }
}

/* -------------------------------------------------------------------------- */
/* Active Cart Persistence (Scoped by tenant_id, outlet_id, device_id)        */
/* -------------------------------------------------------------------------- */

export async function savePersistentCart(
  cartData: { items: any[]; customer_name?: string; discount?: number } | any[],
  scopeOverride?: Partial<OfflineScope>
): Promise<void> {
  try {
    const scope = resolveOfflineScope(scopeOverride);
    const scopeKey = buildScopeKey(scope);
    const items = Array.isArray(cartData) ? cartData : (Array.isArray(cartData?.items) ? cartData.items : []);
    await withQuotaRecovery(async () => {
      const db = await openDatabase();
      await db.put('active_cart', {
        id: scopeKey,
        scope_key: scopeKey,
        tenant_id: scope.tenant_id,
        outlet_id: scope.outlet_id,
        device_id: scope.device_id,
        items: items.map(sanitizeProductForStorage),
        updated_at: new Date().toISOString(),
      });
    });
  } catch (err) {
    console.warn('[IndexedDB] Failed to save cart:', err);
  }
}

export async function getPersistentCart(
  scopeOverride?: Partial<OfflineScope>
): Promise<{ items: any[]; updated_at?: string } | null> {
  try {
    const scopeKey = buildScopeKey(scopeOverride);
    const db = await openDatabase();
    const record = await db.get('active_cart', scopeKey);
    if (!record) return null;
    return {
      items: Array.isArray(record.items) ? record.items : [],
      updated_at: record.updated_at,
    };
  } catch (err) {
    console.warn('[IndexedDB] Failed to read cart:', err);
    return null;
  }
}

export async function clearPersistentCart(scopeOverride?: Partial<OfflineScope>): Promise<void> {
  try {
    const scopeKey = buildScopeKey(scopeOverride);
    const db = await openDatabase();
    await db.delete('active_cart', scopeKey);
  } catch (err) {
    console.warn('[IndexedDB] Failed to clear cart:', err);
  }
}

/* -------------------------------------------------------------------------- */
/* Offline Sales Sync Queue (Scoped & Deduplicated by offline_id)             */
/* -------------------------------------------------------------------------- */

export function generateOfflineReceiptNumber(): string {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `OFF-${dateStr}-${randomSuffix}`;
}

export async function enqueueOfflineSale(
  sale: OfflineSaleRecord,
  scopeOverride?: Partial<OfflineScope>
): Promise<{ ok: boolean; duplicate?: boolean; error?: string }> {
  try {
    const scope = resolveOfflineScope({
      tenant_id: scopeOverride?.tenant_id || sale.tenant_id,
      outlet_id: scopeOverride?.outlet_id || sale.outlet_id,
      device_id: scopeOverride?.device_id || sale.device_id,
    });
    const scopeKey = buildScopeKey(scope);

    return await withQuotaRecovery(async () => {
      const db = await openDatabase();
      const existing = await db.get('offline_sales', sale.offline_id);
      if (existing) {
        return { ok: true, duplicate: true };
      }

      const record: OfflineSaleRecord = {
        ...sale,
        scope_key: scopeKey,
        tenant_id: scope.tenant_id,
        outlet_id: sale.outlet_id || scope.outlet_id,
        device_id: sale.device_id || scope.device_id,
        sync_status: sale.sync_status || 'pending',
        sync_attempts: sale.sync_attempts ?? 0,
      };
      await db.put('offline_sales', record);
      return { ok: true, duplicate: false };
    });
  } catch (err: any) {
    const message = err?.message || 'Failed to persist offline sale in IndexedDB';
    console.error('[IndexedDB] Failed to enqueue offline sale:', err);
    return { ok: false, error: message };
  }
}

export async function getPendingOfflineSales(scopeOverride?: Partial<OfflineScope>): Promise<OfflineSaleRecord[]> {
  try {
    const scopeKey = buildScopeKey(scopeOverride);
    const db = await openDatabase();
    const scopedRows = await db.getAllFromIndex('offline_sales', 'by_scope', scopeKey);
    const legacyRows = await db.getAll('offline_sales');

    // Include scoped rows plus any pre-v2 legacy rows without scope_key
    const seen = new Set<string>();
    const combined: OfflineSaleRecord[] = [];
    for (const row of [...scopedRows, ...legacyRows.filter((r) => !r.scope_key)]) {
      if (seen.has(row.offline_id)) continue;
      seen.add(row.offline_id);
      if (row.sync_status !== 'synced') {
        combined.push(row);
      }
    }
    return combined;
  } catch (err) {
    console.warn('[IndexedDB] Failed to fetch pending sales:', err);
    return [];
  }
}

export async function getOfflineSyncStats(scopeOverride?: Partial<OfflineScope>): Promise<OfflineSyncStats> {
  const rows = await getPendingOfflineSales(scopeOverride);
  let pending = 0;
  let syncing = 0;
  let failed = 0;
  for (const r of rows) {
    if (r.sync_status === 'syncing') syncing++;
    else if (r.sync_status === 'failed') failed++;
    else pending++;
  }
  return {
    pending,
    syncing,
    failed,
    totalUnsynced: rows.length,
  };
}

export async function getOfflineQueueCount(scopeOverride?: Partial<OfflineScope>): Promise<number> {
  const pending = await getPendingOfflineSales(scopeOverride);
  return pending.length;
}

export async function markOfflineSaleSyncing(offlineId: string): Promise<void> {
  try {
    const db = await openDatabase();
    const existing = await db.get('offline_sales', offlineId);
    if (existing) {
      await db.put('offline_sales', {
        ...existing,
        sync_status: 'syncing',
        sync_attempts: (existing.sync_attempts ?? 0) + 1,
        last_attempt_at: new Date().toISOString(),
      });
    }
  } catch (err) {
    console.warn('[IndexedDB] Failed to mark syncing:', err);
  }
}

export async function markOfflineSaleFailed(offlineId: string, errorMessage: string): Promise<void> {
  try {
    const db = await openDatabase();
    const existing = await db.get('offline_sales', offlineId);
    if (existing) {
      await db.put('offline_sales', {
        ...existing,
        sync_status: 'failed',
        error_message: errorMessage,
        last_attempt_at: new Date().toISOString(),
      });
    }
  } catch (err) {
    console.warn('[IndexedDB] Failed to mark failed:', err);
  }
}

export async function markOfflineSaleSynced(offlineId: string): Promise<void> {
  try {
    const db = await openDatabase();
    const existing = await db.get('offline_sales', offlineId);
    if (existing) {
      await db.put('offline_sales', {
        ...existing,
        sync_status: 'synced',
        error_message: undefined,
      });
    }
  } catch (err) {
    console.warn('[IndexedDB] Failed to mark synced:', err);
  }
}

export async function removeOfflineSale(offlineId: string): Promise<void> {
  try {
    const db = await openDatabase();
    await db.delete('offline_sales', offlineId);
  } catch (err) {
    console.warn('[IndexedDB] Failed to remove offline sale:', err);
  }
}

export async function clearSyncedOfflineSales(): Promise<void> {
  try {
    const db = await openDatabase();
    const tx = db.transaction('offline_sales', 'readwrite');
    const all = await tx.store.getAll();
    for (const item of all) {
      if (item.sync_status === 'synced') {
        await tx.store.delete(item.offline_id);
      }
    }
    await tx.done;
  } catch (err) {
    console.warn('[IndexedDB] Failed to clear synced sales:', err);
  }
}

/**
 * Safely clears cached catalog, categories, and active cart for the current
 * scope on logout or business switch while preserving unsynced offline sales.
 */
export async function clearOfflineNonQueueData(scopeOverride?: Partial<OfflineScope>): Promise<void> {
  try {
    const scopeKey = buildScopeKey(scopeOverride);
    const db = await openDatabase();

    const tx = db.transaction(['catalog', 'categories', 'active_cart'], 'readwrite');
    const catKeys = await tx.objectStore('catalog').index('by_scope').getAllKeys(scopeKey);
    for (const key of catKeys) {
      await tx.objectStore('catalog').delete(key);
    }
    const grpKeys = await tx.objectStore('categories').index('by_scope').getAllKeys(scopeKey);
    for (const key of grpKeys) {
      await tx.objectStore('categories').delete(key);
    }
    await tx.objectStore('active_cart').delete(scopeKey);
    await tx.done;
  } catch (err) {
    console.warn('[IndexedDB] Failed to clear scoped cache on logout/switch:', err);
  }
}
