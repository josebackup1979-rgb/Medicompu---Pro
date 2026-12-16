import { EQUIPMENT_LABEL, KIND_LABEL, STATUS_LABEL } from './labels';
import { orderTotal } from './orders';
import type { DB } from './types';

function cell(v: unknown): string {
  const s = v == null ? '' : String(v);
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCSV(rows: unknown[][]): string {
  // BOM para que Excel abra bien las tildes.
  return '﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n');
}

export function ordersCSV(db: DB): string {
  const clients = new Map(db.clients.map((c) => [c.id, c]));
  const rows: unknown[][] = [
    ['Código', 'Fecha', 'Tipo doc.', 'Documento', 'Cliente', 'Tipo de atención', 'Equipo', 'Marca', 'Modelo', 'Serie', 'Estado', 'Total (S/)', 'Fecha listo', 'Conceptos'],
  ];
  for (const o of db.orders) {
    const c = clients.get(o.clientId);
    rows.push([
      o.code,
      o.createdAt.slice(0, 10),
      c?.docType ?? '',
      c?.docNumber ?? '',
      c?.name ?? '',
      KIND_LABEL[o.kind],
      o.equipment ? EQUIPMENT_LABEL[o.equipment.type] : '',
      o.equipment?.brand ?? '',
      o.equipment?.model ?? '',
      o.equipment?.serial ?? '',
      STATUS_LABEL[o.status],
      orderTotal(o).toFixed(2),
      o.readyAt?.slice(0, 10) ?? '',
      o.items.map((i) => `${i.qty} x ${i.name}`).join(' | '),
    ]);
  }
  return toCSV(rows);
}

export function clientsCSV(db: DB): string {
  const rows: unknown[][] = [['Tipo doc.', 'Documento', 'Nombre / Razón social', 'WhatsApp', 'Correo', 'Registrado', 'Atenciones']];
  for (const c of db.clients) {
    rows.push([
      c.docType,
      c.docNumber,
      c.name,
      c.phone,
      c.email,
      c.createdAt.slice(0, 10),
      db.orders.filter((o) => o.clientId === c.id).length,
    ]);
  }
  return toCSV(rows);
}

export function downloadFile(filename: string, mime: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
