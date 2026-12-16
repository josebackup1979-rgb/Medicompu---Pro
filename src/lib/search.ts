import type { Client, DB, Order } from './types';
import { norm } from './util';
import { onlyDigits } from './validators';

export function searchClients(clients: Client[], query: string, limit = 8): Client[] {
  const q = norm(query);
  if (!q) return [];
  const digits = onlyDigits(query);
  return clients
    .filter((c) => norm(c.name).includes(q) || (digits.length > 0 && c.docNumber.includes(digits)))
    .slice(0, limit);
}

export function searchOrders(db: DB, query: string): Order[] {
  const q = norm(query);
  if (!q) return [];
  const clients = new Map(db.clients.map((c) => [c.id, c]));
  return db.orders.filter((o) => {
    const c = clients.get(o.clientId);
    return (
      norm(o.code).includes(q) ||
      (c && (norm(c.name).includes(q) || c.docNumber.includes(q))) ||
      (o.equipment && norm(`${o.equipment.brand} ${o.equipment.model} ${o.equipment.serial}`).includes(q))
    );
  });
}
