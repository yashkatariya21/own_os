// IndexedDB layer — repositories + change_log sync seam (ARCHITECTURE §6)
import { openDB, type IDBPDatabase } from 'idb';
import type { GrowthEvent } from './types';
import { bus, onEventPersist } from './eventBus';

export const TABLES = [
  'events', 'change_log', 'quests', 'habits', 'habit_checkins', 'streaks',
  'journal_entries', 'notes', 'xp_ledger', 'xp_rules', 'achievements', 'skills',
  'timeline_events', 'projects', 'memories', 'insights', 'dashboards',
  'profile', 'settings', 'decisions', 'meta',
] as const;

export type TableName = (typeof TABLES)[number];

let dbPromise: Promise<IDBPDatabase> | null = null;

export function getDB(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB('growthos', 1, {
      upgrade(db) {
        for (const t of TABLES) {
          if (!db.objectStoreNames.contains(t)) db.createObjectStore(t);
        }
        // events indexed by type/occurredAt for analytics
        const ev = db.transaction('events').objectStore('events') as unknown as {
          indexNames: DOMStringList;
          createIndex(n: string, k: string): IDBIndex;
        };
        if (!ev.indexNames.contains('type')) ev.createIndex('type', 'type');
        if (!ev.indexNames.contains('occurredAt')) ev.createIndex('occurredAt', 'occurredAt');

      },
    });
  }
  return dbPromise;
}

export async function getAll<T>(table: TableName): Promise<T[]> {
  const db = await getDB();
  return (await db.getAll(table)) as T[];
}


export async function put<T>(table: TableName, value: T): Promise<void> {
  const db = await getDB();
  await db.put(table, value);
  await markChange(table, 'put', (value as { id?: string }).id ?? 'unknown', value);
}

export async function putBulk<T>(table: TableName, values: T[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(table, 'readwrite');
  for (const v of values) {
    await tx.store.put(v);
    await markChange(table, 'put', (v as { id?: string }).id ?? 'unknown', v, tx.db);
  }
  await tx.done;
}

export async function del(table: TableName, id: string): Promise<void> {
  const db = await getDB();
  await db.delete(table, id);
  await markChange(table, 'del', id, null);
}

export async function clearTable(table: TableName): Promise<void> {
  const db = await getDB();
  await db.clear(table);
}

async function markChange(
  table: TableName, op: 'put' | 'del', recordId: string, data: unknown,
  dbArg?: IDBPDatabase,
): Promise<void> {
  try {
    const db = dbArg ?? (await getDB());
    await db.put('change_log', {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      table, recordId, op,
      at: new Date().toISOString(),
      dataJson: data === null ? null : JSON.stringify(data),
      syncedAt: null,
    });
  } catch { /* change_log best-effort */ }
}

// Persist every bus event to `events` table (append-only)
onEventPersist(async (e: GrowthEvent) => {
  try {
    const db = await getDB();
    await db.put('events', e);
  } catch { /* offline/upgrade race — non-fatal */ }
});

export async function loadEvents(limit = 5000): Promise<GrowthEvent[]> {
  const db = await getDB();
  const all = (await db.getAll('events')) as GrowthEvent[];
  all.sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
  return all.slice(-limit);
}

// ── Repository helper ──────────────────────────────────────────
export function repo<T extends { id: string; updatedAt?: string }>(table: TableName) {
  return {
    async all(): Promise<T[]> {
      const rows = await getAll<T & { deletedAt?: string }>(table);
      return rows.filter((r) => !r.deletedAt);
    },
    async save(item: T): Promise<T> {
      const now = new Date().toISOString();
      const next = { ...item, updatedAt: item.updatedAt ?? now } as T;
      await put(table, next);
      return next;
    },
    async remove(id: string): Promise<void> {
      await del(table, id);
    },
  };
}

// ── Export / Import (NFR-003) ─────────────────────────────────
export async function exportAll(): Promise<string> {
  const db = await getDB();
  const tables: Record<string, unknown[]> = {};
  for (const t of TABLES) {
    tables[t] = await db.getAll(t);
  }
  const bundle = {
    format: 'growthos-export',
    version: 1,
    exportedAt: new Date().toISOString(),
    tables,
    checksum: '',
  };
  const json = JSON.stringify(bundle);
  bundle.checksum = await sha256(json);
  return JSON.stringify(bundle, null, 2);
}

export async function importAll(json: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const bundle = JSON.parse(json);
    if (bundle.format !== 'growthos-export') return { ok: false, error: 'Not a GrowthOS export' };
    const db = await getDB();
    for (const [table, rows] of Object.entries(bundle.tables ?? {})) {
      if (!(TABLES as readonly string[]).includes(table)) continue;
      const tx = db.transaction(table as TableName, 'readwrite');
      await tx.store.clear();
      for (const row of rows as unknown[]) await tx.store.put(row);
      await tx.done;
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export { bus };
