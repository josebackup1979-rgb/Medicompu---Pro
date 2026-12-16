import type { Order, OrderItem, Settings, Warranty } from './types';
import { addDays, daysBetween, todayISO, uid } from './util';

export const itemSubtotal = (i: Pick<OrderItem, 'qty' | 'unitPrice'>) =>
  Math.round(i.qty * i.unitPrice * 100) / 100;

export const itemsTotal = (items: OrderItem[]) =>
  Math.round(items.reduce((acc, i) => acc + itemSubtotal(i), 0) * 100) / 100;

export const orderTotal = (o: Pick<Order, 'items'>) => itemsTotal(o.items);

/**
 * Genera un código único y correlativo por año: MC-2026-00001.
 * Si por alguna razón el código ya existe (p. ej. datos importados), avanza hasta uno libre.
 */
export function nextCode(
  counters: Record<string, number>,
  year: number,
  existingCodes: Iterable<string>,
): { code: string; counters: Record<string, number> } {
  const taken = new Set(existingCodes);
  let n = (counters[String(year)] ?? 0) + 1;
  let code = formatCode(year, n);
  while (taken.has(code)) {
    n += 1;
    code = formatCode(year, n);
  }
  return { code, counters: { ...counters, [String(year)]: n } };
}

export const formatCode = (year: number, n: number) => `MC-${year}-${String(n).padStart(5, '0')}`;

export function warrantyEnd(w: Pick<Warranty, 'startDate' | 'days'>): string {
  return addDays(w.startDate, w.days);
}

export function warrantyStatus(
  w: Pick<Warranty, 'startDate' | 'days'>,
  today: string = todayISO(),
): { active: boolean; daysLeft: number; endDate: string } {
  const endDate = warrantyEnd(w);
  const daysLeft = daysBetween(today, endDate);
  return { active: daysLeft >= 0, daysLeft, endDate };
}

/** Garantías sugeridas según lo que contiene la orden (editables por el técnico al cerrar). */
export function defaultWarranties(
  items: OrderItem[],
  settings: Settings,
  startDate: string = todayISO(),
): Warranty[] {
  const out: Warranty[] = [];
  if (items.some((i) => i.category === 'servicio' || i.category === 'software')) {
    out.push({
      id: uid(),
      kind: 'mano_de_obra',
      startDate,
      days: settings.laborWarrantyDays,
      coverage: 'Cubre la mano de obra del servicio realizado. No cubre mal uso, golpes, líquidos ni manipulación de terceros.',
    });
  }
  if (items.some((i) => i.category === 'repuesto' || i.category === 'accesorio' || i.category === 'suministro')) {
    out.push({
      id: uid(),
      kind: 'repuestos',
      startDate,
      days: settings.partsWarrantyDays,
      coverage: 'Garantía de fábrica o de tienda sobre repuestos, accesorios y suministros instalados o vendidos.',
    });
  }
  return out;
}
