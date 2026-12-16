import { defaultWarranties, nextCode } from './orders';
import type { Client, DB, Equipment, Order, OrderItem, OrderKind, OrderStatus } from './types';
import { uid } from './util';

/** Agrega clientes y atenciones de ejemplo para probar la plataforma. */
export function withDemoData(db: DB): DB {
  const now = Date.now();
  const at = (daysAgo: number) => new Date(now - daysAgo * 86_400_000).toISOString();
  const cat = (name: string) => db.catalog.find((c) => c.name === name);
  const item = (name: string, qty = 1): OrderItem => {
    const c = cat(name);
    return { id: uid(), catalogId: c?.id, name, category: c?.category ?? 'servicio', qty, unitPrice: c?.price ?? 0 };
  };

  const mk = (docType: Client['docType'], docNumber: string, name: string, phone: string, email: string, daysAgo: number): Client => ({
    id: uid(),
    docType,
    docNumber,
    name,
    phone,
    email,
    createdAt: at(daysAgo),
  });

  const clients = [
    mk('DNI', '40123456', 'María Torres Quispe', '987654321', 'maria.torres@example.com', 60),
    mk('RUC', '20512345678', 'Inversiones Andina S.A.C.', '912345678', 'compras@andina.example.com', 45),
    mk('DNI', '70234567', 'Luis Paredes Rojas', '965432187', '', 10),
  ];

  let counters = db.counters;
  const codes: string[] = db.orders.map((o) => o.code);
  const orders: Order[] = [];

  const add = (
    client: Client,
    kind: OrderKind,
    equipment: Equipment | null,
    issue: string,
    items: OrderItem[],
    status: OrderStatus,
    daysAgo: number,
    report?: { actions: string; recommendations: string },
  ) => {
    const created = at(daysAgo);
    const year = new Date(created).getFullYear();
    const next = nextCode(counters, year, codes);
    counters = next.counters;
    codes.push(next.code);
    const ready = status !== 'en_proceso';
    const readyAt = ready ? at(Math.max(daysAgo - 1, 0)) : undefined;
    orders.push({
      id: uid(),
      code: next.code,
      clientId: client.id,
      kind,
      equipment,
      issue,
      items,
      status,
      observations: [{ id: uid(), at: created, text: 'Recepción en mostrador.' }],
      report: ready && report ? { ...report, closedAt: readyAt! } : null,
      warranties: ready ? defaultWarranties(items, db.settings, readyAt!.slice(0, 10)) : [],
      notifications: ready ? [{ at: readyAt!, via: 'whatsapp' }] : [],
      createdAt: created,
      updatedAt: readyAt ?? created,
      readyAt,
      deliveredAt: status === 'entregado' ? readyAt : undefined,
    });
  };

  add(
    clients[0],
    'mantenimiento',
    { type: 'laptop', brand: 'HP', model: 'Pavilion 15', serial: 'CND1234ABC', accessories: 'Cargador' },
    'Se calienta mucho y está lenta.',
    [item('Limpieza interna profunda (PC / Laptop)'), item('Cambio de pasta térmica (CPU / GPU)')],
    'entregado',
    40,
    { actions: 'Limpieza interna, cambio de pasta térmica y prueba de estrés.', recommendations: 'Repetir mantenimiento cada 6 meses.' },
  );
  add(
    clients[0],
    'reparacion',
    { type: 'laptop', brand: 'HP', model: 'Pavilion 15', serial: 'CND1234ABC', accessories: 'Cargador' },
    'Disco lento, solicita mejora de rendimiento.',
    [item('Migración de HDD a SSD'), item('Unidad SSD 480 GB')],
    'listo',
    2,
    { actions: 'Clonación del sistema a SSD 480 GB.', recommendations: 'Conservar el HDD como respaldo por 30 días.' },
  );
  add(
    clients[1],
    'reparacion',
    { type: 'impresora', brand: 'Epson', model: 'L3150', serial: 'X4RT998877', accessories: 'Cable de poder' },
    'Imprime con líneas, cabezal tapado.',
    [item('Limpieza y destape de cabezales'), item('Tinta en botella (unidad)', 4)],
    'en_proceso',
    1,
  );
  add(
    clients[2],
    'venta',
    null,
    'Compra de accesorios.',
    [item('Mouse'), item('Memoria USB 32 GB', 2)],
    'entregado',
    0,
    { actions: 'Venta directa en mostrador.', recommendations: '' },
  );

  return {
    ...db,
    counters,
    clients: [...db.clients, ...clients],
    orders: [...db.orders, ...orders],
  };
}
