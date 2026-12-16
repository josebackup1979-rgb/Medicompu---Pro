import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { defaultWarranties, nextCode } from './orders';
import { createEmptyDB, LocalStorageStore, normalizeDB, type DataStore } from './storage';
import type {
  CatalogItem,
  Client,
  DB,
  Equipment,
  Order,
  OrderItem,
  OrderKind,
  Settings,
  Warranty,
} from './types';
import { norm, nowISO, todayISO, uid } from './util';
import { validateDoc, normalizePhone, isValidEmail } from './validators';

export interface ClientInput {
  docType: Client['docType'];
  docNumber: string;
  name: string;
  phone: string;
  email: string;
}

export interface NewOrderInput {
  clientId: string;
  kind: OrderKind;
  equipment: Equipment | null;
  issue: string;
  items: OrderItem[];
}

function checkClient(input: ClientInput): ClientInput {
  const docNumber = input.docNumber.replace(/\D/g, '');
  const docErr = validateDoc(input.docType, docNumber);
  if (docErr) throw new Error(docErr);
  const name = input.name.trim();
  if (name.length < 3) throw new Error('Ingresa el nombre completo o la razón social.');
  const phone = normalizePhone(input.phone);
  if (!phone) throw new Error('Ingresa un celular válido de 9 dígitos (WhatsApp).');
  const email = input.email.trim();
  if (email && !isValidEmail(email)) throw new Error('El correo electrónico no es válido.');
  return { docType: input.docType, docNumber, name, phone, email };
}

function createActions(
  getDB: () => DB,
  commit: (next: DB) => void,
) {
  const patchOrder = (id: string, fn: (o: Order) => Order) => {
    const db = getDB();
    commit({
      ...db,
      orders: db.orders.map((o) => (o.id === id ? { ...fn(o), updatedAt: nowISO() } : o)),
    });
  };

  return {
    addClient(input: ClientInput): Client {
      const db = getDB();
      const data = checkClient(input);
      if (db.clients.some((c) => c.docNumber === data.docNumber)) {
        throw new Error(`Ya existe un cliente con el documento ${data.docNumber}.`);
      }
      const client: Client = { id: uid(), ...data, createdAt: nowISO() };
      commit({ ...db, clients: [...db.clients, client] });
      return client;
    },

    updateClient(id: string, input: ClientInput): Client {
      const db = getDB();
      const data = checkClient(input);
      if (db.clients.some((c) => c.id !== id && c.docNumber === data.docNumber)) {
        throw new Error(`Ya existe otro cliente con el documento ${data.docNumber}.`);
      }
      const prev = db.clients.find((c) => c.id === id);
      if (!prev) throw new Error('Cliente no encontrado.');
      const client = { ...prev, ...data };
      commit({ ...db, clients: db.clients.map((c) => (c.id === id ? client : c)) });
      return client;
    },

    createOrder(input: NewOrderInput): Order {
      const db = getDB();
      if (!db.clients.some((c) => c.id === input.clientId)) throw new Error('Selecciona un cliente.');
      const issue = input.issue.trim();
      if (issue.length < 3) throw new Error('Describe la falla o el pedido.');
      const now = nowISO();
      const { code, counters } = nextCode(
        db.counters,
        new Date().getFullYear(),
        db.orders.map((o) => o.code),
      );
      const order: Order = {
        id: uid(),
        code,
        clientId: input.clientId,
        kind: input.kind,
        equipment: input.kind === 'venta' ? null : input.equipment,
        issue,
        items: input.items,
        status: 'en_proceso',
        observations: [],
        report: null,
        warranties: [],
        notifications: [],
        createdAt: now,
        updatedAt: now,
      };
      commit({ ...db, counters, orders: [...db.orders, order] });
      return order;
    },

    setItems(orderId: string, items: OrderItem[]) {
      patchOrder(orderId, (o) => ({ ...o, items }));
    },

    addObservation(orderId: string, text: string) {
      const t = text.trim();
      if (!t) return;
      patchOrder(orderId, (o) => ({
        ...o,
        observations: [...o.observations, { id: uid(), at: nowISO(), text: t }],
      }));
    },

    /** Paso 5: informe técnico + garantías → estado "Listo". */
    closeOrder(
      orderId: string,
      report: { actions: string; recommendations: string },
      warranties: Warranty[],
    ) {
      const now = nowISO();
      patchOrder(orderId, (o) => ({
        ...o,
        status: 'listo',
        readyAt: now,
        report: { actions: report.actions.trim(), recommendations: report.recommendations.trim(), closedAt: now },
        warranties: warranties.filter((w) => w.days > 0),
      }));
    },

    reopenOrder(orderId: string) {
      patchOrder(orderId, (o) => ({ ...o, status: 'en_proceso', readyAt: undefined, deliveredAt: undefined }));
    },

    deliverOrder(orderId: string) {
      patchOrder(orderId, (o) => ({ ...o, status: 'entregado', deliveredAt: nowISO() }));
    },

    markNotified(orderId: string, via: 'whatsapp' | 'email') {
      patchOrder(orderId, (o) => ({ ...o, notifications: [...o.notifications, { at: nowISO(), via }] }));
    },

    saveCatalogItem(item: Omit<CatalogItem, 'id'> & { id?: string }) {
      const db = getDB();
      const name = item.name.trim();
      if (!name) throw new Error('Ingresa el nombre del concepto.');
      if (!(item.price >= 0)) throw new Error('El precio no es válido.');
      if (db.catalog.some((c) => c.id !== item.id && norm(c.name) === norm(name))) {
        throw new Error('Ya existe un concepto con ese nombre.');
      }
      if (item.id) {
        commit({
          ...db,
          catalog: db.catalog.map((c) => (c.id === item.id ? { ...c, ...item, name, id: c.id } : c)),
        });
      } else {
        commit({ ...db, catalog: [...db.catalog, { ...item, name, id: uid() }] });
      }
    },

    deleteCatalogItem(id: string) {
      const db = getDB();
      commit({ ...db, catalog: db.catalog.filter((c) => c.id !== id) });
    },

    updateSettings(settings: Settings) {
      commit({ ...getDB(), settings });
    },

    replaceAll(next: DB) {
      commit(next);
    },

    suggestWarranties(items: OrderItem[], startDate = todayISO()): Warranty[] {
      return defaultWarranties(items, getDB().settings, startDate);
    },
  };
}

export type Actions = ReturnType<typeof createActions>;

interface Ctx extends Actions {
  db: DB;
  storageError: string | null;
}

const DataContext = createContext<Ctx | null>(null);

export function DataProvider({
  children,
  store,
}: {
  children: ReactNode;
  store?: DataStore;
}) {
  const storeRef = useRef<DataStore>(store ?? new LocalStorageStore());
  const [db, setDb] = useState<DB>(() => storeRef.current.load() ?? createEmptyDB());
  const dbRef = useRef(db);
  const [storageError, setStorageError] = useState<string | null>(null);

  const actions = useMemo(
    () =>
      createActions(
        () => dbRef.current,
        (next) => {
          dbRef.current = next;
          setDb(next);
          try {
            storeRef.current.save(next);
            setStorageError(null);
          } catch {
            setStorageError(
              'No se pudo guardar en este dispositivo (almacenamiento lleno o bloqueado). Exporta un respaldo desde Ajustes.',
            );
          }
        },
      ),
    [],
  );

  // Sincroniza varias pestañas abiertas del mismo navegador.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== 'medicompu:v1' || !e.newValue) return;
      try {
        const next = normalizeDB(JSON.parse(e.newValue));
        if (next) {
          dbRef.current = next;
          setDb(next);
        }
      } catch {
        /* ignorar */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const value = useMemo<Ctx>(() => ({ db, storageError, ...actions }), [db, storageError, actions]);
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): Ctx {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData debe usarse dentro de <DataProvider>');
  return ctx;
}
