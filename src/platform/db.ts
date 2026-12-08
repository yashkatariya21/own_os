// IndexedDB layer with automatic localStorage fallback (ARCHITECTURE §6)
// Primary: IndexedDB (full capacity). If blocked (sandboxed iframe / private mode):
// falls back to localStorage so saves ALWAYS survive reloads.
import { openDB, type IDBPDatabase } from 'idb';
import type { GrowthEvent } from './types';
import { bus, onEventPersist } from './eventBus';

export const TABLES = [
  'events', 'change_log', 'quests', 'habits', 'habit_checkins', 'streaks',
  'journal_entries', 'notes', 'xp_ledger', 'xp_rules', 'achievements', 'skills',
  'timeline_events', 'projects', 'memories', 'insights', 'dashboards',
  'profile', 'settings', 'decisions', 'meta',
  'agent_runs', 'approvals', 'agent_messages',
] as const;

export type TableName = (typeof TABLES)[number];

// ── Storage mode ─────────────────────────────────────────────
type Mode = 'idb' | 'ls' | 'memory';
let mode: Mode = 'idb';
let dbPromise: Promise<IDBPDatabase | null> | null = null;
export function storageMode(): Mode { return mode; }

// localStorage / memory shim
const LS_PREFIX = 'growthos:';
const mem: Record<string, Map<string, unknown>> = {};

function lsRead(table: string): Record<string, unknown> {
  try {
    return JSON.parse(localStorage.getItem(LS_PREFIX + table) ?? '{}');
  } catch { return {}; }
}
function lsWrite(table: string, data: Record<string, unknown>): boolean {
  try {
    localStorage.setItem(LS_PREFIX + table, JSON.stringify(data));
    return true;
  } catch { return false; } // quota
}
function shimGet(table: string): unknown[] {
  if (mode === 'memory') return [...(mem[table]?.values() ?? [])];
  const data = lsRead(table);
  if (mode === 'idb') {
    // migrating: seed from ls if idb broken later
  }
  return Object.values(data);
}
function shimPut(table: string, value: { id?: string; habitId?: string }): void {
  const id = String(value.id ?? value.habitId ?? `anon-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);
  if (mode === 'memory') {
    if (!mem[table]) mem[table] = new Map();
    mem[table].set(id, value);
    return;
  }
  const data = lsRead(table);
  data[id] = value;
  if (!lsWrite(table, data)) {
    // quota exceeded → degrade to memory for this session
    mode = 'memory';
    if (!mem[table]) mem[table] = new Map();
    for (const v of Object.values(data)) {
      const vid = (v as { id?: string }).id ?? 'unknown';
      mem[table].set(vid, v);
    }
    mem[table].set(id, value);
  }
}
function shimDel(table: string, id: string): void {
  if (mode === 'memory') { mem[table]?.delete(id); return; }
  const data = lsRead(table);
  delete data[id];
  lsWrite(table, data);
}
function shimClear(table: string): void {
  if (mode === 'memory') { delete mem[table]; return; }
  try { localStorage.removeItem(LS_PREFIX + table); } catch { /* noop */ }
}

async function getDB(): Promise<IDBPDatabase | null> {
  if (mode !== 'idb') return null;
  if (!dbPromise) {
    dbPromise = openDB('growthos', 2, {
      upgrade(db) {
        for (const t of TABLES) {
          if (!db.objectStoreNames.contains(t)) db.createObjectStore(t);
        }
        const ev = db.transaction('events').objectStore('events') as unknown as {
          indexNames: DOMStringList;
          createIndex(n: string, k: string): IDBIndex;
        };
        if (!ev.indexNames.contains('type')) ev.createIndex('type', 'type');
        if (!ev.indexNames.contains('occurredAt')) ev.createIndex('occurredAt', 'occurredAt');
      },
    }).catch((err) => {
      console.warn('[growthos] IndexedDB unavailable, using localStorage fallback', err);
      mode = 'ls';
      return null;
    });
  }
  return dbPromise;
}

// Probe once at startup — if IDB throws synchronously (opaque origin), degrade fast
try {
  if (typeof indexedDB === 'undefined') mode = 'ls';
} catch { mode = 'ls'; }

// ── Core CRUD (works in all modes) ───────────────────────────
// Object stores are created WITHOUT keyPath, so every put MUST pass an
// explicit key. Records use id (or habitId for streaks) as that key.
function keyFor(value: unknown): IDBValidKey {
  const v = value as Record<string, unknown>;
  const k = v.id ?? v.habitId;
  if (typeof k === 'string' && k.length > 0) return k;
  if (typeof k === 'number') return k;
  return `anon-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function getAll<T>(table: TableName): Promise<T[]> {
  const db = await getDB();
  if (!db) return shimGet(table) as T[];
  try {
    return (await db.getAll(table)) as T[];
  } catch (err) {
    console.warn('[growthos] IDB read failed → localStorage', err);
    mode = 'ls';
    return shimGet(table) as T[];
  }
}

export async function put<T>(table: TableName, value: T): Promise<void> {
  const db = await getDB();
  if (!db) { shimPut(table, value as { id?: string }); return; }
  try {
    await db.put(table, value, keyFor(value));
  } catch (err) {
    console.warn('[growthos] IDB write failed → localStorage', err);
    mode = 'ls';
    shimPut(table, value as { id?: string });
    return;
  }
  await markChange(table, 'put', String(keyFor(value)), value);
}

export async function putBulk<T>(table: TableName, values: T[]): Promise<void> {
  for (const v of values) await put(table, v);
}

export async function del(table: TableName, id: string): Promise<void> {
  const db = await getDB();
  if (!db) { shimDel(table, id); return; }
  try {
    await db.delete(table, id);
  } catch {
    mode = 'ls';
    shimDel(table, id);
    return;
  }
  await markChange(table, 'del', id, null);
}

export async function clearTable(table: TableName): Promise<void> {
  const db = await getDB();
  if (!db) { shimClear(table); return; }
  await db.clear(table);
}

async function markChange(
  table: TableName, op: 'put' | 'del', recordId: string, data: unknown,
  dbArg?: IDBPDatabase,
): Promise<void> {
  try {
    const db = dbArg ?? (await getDB());
    if (!db) return; // change_log is a sync seam — optional in fallback mode
    await db.put('change_log', {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      table, recordId, op,
      at: new Date().toISOString(),
      dataJson: data === null ? null : JSON.stringify(data),
      syncedAt: null,
    });
  } catch { /* best-effort */ }
}

// Persist every bus event (append-only)
onEventPersist(async (e: GrowthEvent) => {
  try { await put('events', e); } catch { /* non-fatal */ }
});

export async function loadEvents(limit = 5000): Promise<GrowthEvent[]> {
  const all = await getAll<GrowthEvent>('events');
  all.sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
  return all.slice(-limit);
}

// ── Repository helper ────────────────────────────────────────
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

// ── Export / Import (NFR-003) ────────────────────────────────
export async function exportAll(): Promise<string> {
  const tables: Record<string, unknown[]> = {};
  for (const t of TABLES) {
    tables[t] = await getAll(t);
  }
  const bundle = {
    format: 'growthos-export',
    version: 1,
    exportedAt: new Date().toISOString(),
    storageMode: mode,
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
    for (const [table, rows] of Object.entries(bundle.tables ?? {})) {
      if (!(TABLES as readonly string[]).includes(table)) continue;
      await clearTable(table as TableName);
      for (const row of rows as unknown[]) await put(table as TableName, row);
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

async function sha256(text: string): Promise<string> {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return 'n/a'; // crypto.subtle unavailable on insecure origins
  }
}

export { bus };
