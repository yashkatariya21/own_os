// Event bus — typed, append-only log (ARCHITECTURE §3)
import type { GrowthEvent } from './types';

type Handler = (e: GrowthEvent) => void;

const handlers = new Map<string, Set<Handler>>();
const anyHandlers = new Set<Handler>();
const log: GrowthEvent[] = [];

function ulid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export const bus = {
  on(type: string, h: Handler): () => void {
    if (!handlers.has(type)) handlers.set(type, new Set());
    handlers.get(type)!.add(h);
    return () => handlers.get(type)?.delete(h);
  },
  onAny(h: Handler): () => void {
    anyHandlers.add(h);
    return () => anyHandlers.delete(h);
  },
  emit(
    type: string,
    payload: Record<string, unknown>,
    meta: { source: string; actor?: 'user' | 'system' | 'ai'; correlationId?: string },
  ): GrowthEvent {
    const event: GrowthEvent = {
      id: ulid(),
      type,
      occurredAt: new Date().toISOString(),
      source: meta.source,
      actor: meta.actor ?? 'user',
      payload,
      correlationId: meta.correlationId,
    };
    log.push(event);
    if (log.length > 50000) log.splice(0, 10000);
    for (const h of handlers.get(type) ?? []) {
      try { h(event); } catch (err) { console.error(`[bus] handler error for ${type}`, err); }
    }
    for (const h of anyHandlers) {
      try { h(event); } catch (err) { console.error('[bus] any-handler error', err); }
    }
    // fire-and-forget persistence hook (db layer subscribes via onAny)
    persistHooks.forEach((fn) => { try { fn(event); } catch { /* noop */ } });
    return event;
  },
  getLog(): GrowthEvent[] {
    return [...log];
  },
  hydrate(events: GrowthEvent[]): void {
    log.push(...events);
  },
};

const persistHooks = new Set<(e: GrowthEvent) => void>();
export function onEventPersist(fn: (e: GrowthEvent) => void): void {
  persistHooks.add(fn);
}
