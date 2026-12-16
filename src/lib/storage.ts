import { seedCatalog } from './catalog';
import type { DB, Settings } from './types';

export const STORAGE_KEY = 'medicompu:v1';

export const DEFAULT_SETTINGS: Settings = {
  businessName: 'Medicompu',
  phone: '',
  address: '',
  laborWarrantyDays: 30,
  partsWarrantyDays: 90,
};

export function createEmptyDB(): DB {
  return {
    version: 1,
    counters: {},
    clients: [],
    orders: [],
    catalog: seedCatalog(),
    settings: { ...DEFAULT_SETTINGS },
  };
}

/**
 * Valida y normaliza datos (localStorage o archivo importado).
 * Devuelve null si la estructura no corresponde a una copia de Medicompu.
 */
export function normalizeDB(x: unknown): DB | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (o.version !== 1) return null;
  if (!Array.isArray(o.clients) || !Array.isArray(o.orders) || !Array.isArray(o.catalog)) return null;
  const orders = (o.orders as Array<Record<string, unknown>>).map((ord) => ({
    observations: [],
    warranties: [],
    notifications: [],
    report: null,
    equipment: null,
    items: [],
    ...ord,
  }));
  return {
    version: 1,
    counters: o.counters && typeof o.counters === 'object' ? (o.counters as Record<string, number>) : {},
    clients: o.clients as DB['clients'],
    orders: orders as unknown as DB['orders'],
    catalog: o.catalog as DB['catalog'],
    settings: { ...DEFAULT_SETTINGS, ...((o.settings as Partial<Settings>) ?? {}) },
  };
}

/**
 * Capa de persistencia. Hoy usa localStorage; para sincronizar con la nube
 * (Supabase, Firebase, API propia) basta con implementar esta misma interfaz.
 */
export interface DataStore {
  load(): DB | null;
  save(db: DB): void;
  clear(): void;
}

export class LocalStorageStore implements DataStore {
  load(): DB | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? normalizeDB(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  }
  save(db: DB): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }
  clear(): void {
    localStorage.removeItem(STORAGE_KEY);
  }
}
