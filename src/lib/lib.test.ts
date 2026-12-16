import { describe, expect, it } from 'vitest';
import { clientsCSV, ordersCSV } from './csv';
import { withDemoData } from './demo';
import { defaultWarranties, formatCode, itemsTotal, nextCode, warrantyStatus } from './orders';
import { createEmptyDB, DEFAULT_SETTINGS, normalizeDB } from './storage';
import { addDays } from './util';
import { isDNI, isRUC, normalizePhone, validateDoc, whatsappUrl } from './validators';

describe('validadores', () => {
  it('valida DNI (8) y RUC (11)', () => {
    expect(isDNI('12345678')).toBe(true);
    expect(isDNI('1234567')).toBe(false);
    expect(isRUC('20123456789')).toBe(true);
    expect(isRUC('2012345678')).toBe(false);
    expect(validateDoc('DNI', 'abc')).toMatch(/8 dígitos/);
    expect(validateDoc('RUC', '20123456789')).toBeNull();
  });

  it('normaliza celulares peruanos', () => {
    expect(normalizePhone('987 654 321')).toBe('987654321');
    expect(normalizePhone('+51 987654321')).toBe('987654321');
    expect(normalizePhone('12345')).toBeNull();
    expect(whatsappUrl('987654321', 'Hola ñ')).toBe('https://wa.me/51987654321?text=Hola%20%C3%B1');
  });
});

describe('código único', () => {
  it('es correlativo por año y nunca se repite', () => {
    const a = nextCode({}, 2026, []);
    expect(a.code).toBe('MC-2026-00001');
    const b = nextCode(a.counters, 2026, [a.code]);
    expect(b.code).toBe('MC-2026-00002');
    // contador desfasado (p. ej. datos importados): salta códigos ocupados
    const c = nextCode({ '2026': 0 }, 2026, [formatCode(2026, 1), formatCode(2026, 2)]);
    expect(c.code).toBe('MC-2026-00003');
    // año nuevo reinicia
    expect(nextCode(b.counters, 2027, []).code).toBe('MC-2027-00001');
  });
});

describe('totales y garantías', () => {
  it('calcula subtotales y total', () => {
    const items = [
      { id: '1', name: 'a', category: 'servicio' as const, qty: 2, unitPrice: 10.5 },
      { id: '2', name: 'b', category: 'repuesto' as const, qty: 1, unitPrice: 0.1 },
    ];
    expect(itemsTotal(items)).toBe(21.1);
  });

  it('calcula vigencia de garantía', () => {
    const w = { startDate: '2026-01-01', days: 30 };
    expect(warrantyStatus(w, '2026-01-31').active).toBe(true);
    expect(warrantyStatus(w, '2026-01-31').daysLeft).toBe(0);
    expect(warrantyStatus(w, '2026-02-01').active).toBe(false);
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
  });

  it('sugiere garantías diferenciadas por tipo de concepto', () => {
    const items = [
      { id: '1', name: 's', category: 'servicio' as const, qty: 1, unitPrice: 1 },
      { id: '2', name: 'r', category: 'repuesto' as const, qty: 1, unitPrice: 1 },
    ];
    const ws = defaultWarranties(items, DEFAULT_SETTINGS, '2026-01-01');
    expect(ws.map((w) => w.kind).sort()).toEqual(['mano_de_obra', 'repuestos']);
  });
});

describe('persistencia y exportación', () => {
  it('normalizeDB acepta respaldos válidos y rechaza otros', () => {
    const db = withDemoData(createEmptyDB());
    expect(normalizeDB(JSON.parse(JSON.stringify(db)))?.orders).toHaveLength(4);
    expect(normalizeDB({ version: 2 })).toBeNull();
    expect(normalizeDB(null)).toBeNull();
  });

  it('los datos de ejemplo tienen códigos únicos y CSV consistente', () => {
    const db = withDemoData(createEmptyDB());
    expect(new Set(db.orders.map((o) => o.code)).size).toBe(db.orders.length);
    expect(ordersCSV(db).split('\r\n')).toHaveLength(db.orders.length + 1);
    expect(clientsCSV(db).split('\r\n')).toHaveLength(db.clients.length + 1);
  });
});
