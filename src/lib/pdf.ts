import { EQUIPMENT_LABEL, KIND_LABEL, STATUS_LABEL, WARRANTY_LABEL } from './labels';
import { orderTotal, warrantyEnd, warrantyStatus } from './orders';
import type { DB, Order } from './types';
import { fmtDate, fmtDateTime, money, todayISO } from './util';

export interface PdfFile {
  blob: Blob;
  filename: string;
}

const BRAND: [number, number, number] = [15, 76, 129];
const GRAY: [number, number, number] = [102, 112, 133];

// Las fuentes estándar del PDF no soportan emojis ni símbolos especiales: se limpian.
const clean = (s: string) => s.replace(/[^\p{L}\p{N}\p{P}\p{Z}\p{Sc}+=<>|~^]/gu, '').replace(/\s+/g, ' ').trim();

async function loadPdf() {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  return { doc, autoTable };
}

type Doc = Awaited<ReturnType<typeof loadPdf>>['doc'];

function header(doc: Doc, db: DB, title: string, subtitle?: string) {
  const w = doc.internal.pageSize.getWidth();
  doc.setFillColor(...BRAND);
  doc.rect(0, 0, w, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(clean(db.settings.businessName || 'Medicompu'), 14, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const contact = [db.settings.address, db.settings.phone && `Tel. ${db.settings.phone}`].filter(Boolean).join('  |  ');
  if (contact) doc.text(clean(contact), 14, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(title, w - 14, 13, { align: 'right' });
  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(subtitle, w - 14, 20, { align: 'right' });
  }
  doc.setTextColor(0, 0, 0);
}

function footers(doc: Doc) {
  const pages = doc.getNumberOfPages();
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...GRAY);
    doc.text(`Generado el ${fmtDateTime(new Date().toISOString())}`, 14, h - 8);
    doc.text(`Página ${i} de ${pages}`, w - 14, h - 8, { align: 'right' });
  }
  doc.setTextColor(0, 0, 0);
}

function section(doc: Doc, y: number, text: string): number {
  if (y > 262) {
    doc.addPage();
    y = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...BRAND);
  doc.text(text, 14, y);
  doc.setDrawColor(...BRAND);
  doc.line(14, y + 1.5, 196, y + 1.5);
  doc.setTextColor(0, 0, 0);
  return y + 7;
}

function paragraph(doc: Doc, y: number, text: string, indent = 14): number {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const lines = doc.splitTextToSize(clean(text) || '-', 196 - indent);
  for (const line of lines) {
    if (y > 278) {
      doc.addPage();
      y = 20;
    }
    doc.text(line, indent, y);
    y += 5;
  }
  return y + 1;
}

function kv(doc: Doc, y: number, rows: Array<[string, string]>): number {
  doc.setFontSize(10);
  for (const [k, v] of rows) {
    if (y > 278) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...GRAY);
    doc.text(k, 14, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    const lines = doc.splitTextToSize(clean(v) || '-', 140);
    doc.text(lines, 52, y);
    y += 5 * lines.length;
  }
  return y + 2;
}

const lastY = (doc: Doc): number => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

const safeName = (s: string) => s.replace(/[^A-Za-z0-9._-]+/g, '-');

/** Informe de una atención: cliente, equipo, conceptos, informe técnico, garantías y observaciones. */
export async function buildOrderPDF(db: DB, order: Order): Promise<PdfFile> {
  const client = db.clients.find((c) => c.id === order.clientId);
  const { doc, autoTable } = await loadPdf();

  header(doc, db, 'INFORME DE ATENCIÓN', `${KIND_LABEL[order.kind]}`);

  doc.setFont('courier', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(...BRAND);
  doc.text(order.code, 14, 40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text(`Estado: ${STATUS_LABEL[order.status]}`, 196, 38, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...GRAY);
  doc.text(`Recibido el ${fmtDateTime(order.createdAt)}`, 196, 43, { align: 'right' });
  doc.setTextColor(0, 0, 0);

  let y = section(doc, 52, 'Cliente');
  y = kv(doc, y, [
    ['Cliente', client?.name ?? '-'],
    [client?.docType ?? 'Documento', client?.docNumber ?? '-'],
    ['WhatsApp', client?.phone ?? '-'],
    ['Correo', client?.email || '-'],
  ]);

  if (order.equipment) {
    y = section(doc, y + 2, 'Equipo recibido');
    const e = order.equipment;
    y = kv(doc, y, [
      ['Equipo', `${EQUIPMENT_LABEL[e.type]} ${e.brand} ${e.model}`],
      ['N.º de serie', e.serial || '-'],
      ['Accesorios', e.accessories || '-'],
    ]);
  }

  y = section(doc, y + 2, order.equipment ? 'Falla / servicio solicitado' : 'Detalle del pedido');
  y = paragraph(doc, y, order.issue);

  y = section(doc, y + 2, 'Servicios, repuestos y ventas');
  if (order.items.length === 0) {
    y = paragraph(doc, y, 'Sin conceptos asignados.');
  } else {
    autoTable(doc, {
      startY: y,
      head: [['Concepto', 'Cant.', 'P. unit.', 'Subtotal']],
      body: order.items.map((i) => [clean(i.name), String(i.qty), money(i.unitPrice), money(i.qty * i.unitPrice)]),
      foot: [['', '', 'TOTAL', money(orderTotal(order))]],
      theme: 'striped',
      headStyles: { fillColor: BRAND },
      footStyles: { fillColor: [232, 237, 243], textColor: [0, 0, 0], fontStyle: 'bold' },
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
      styles: { fontSize: 9 },
      margin: { left: 14, right: 14 },
    });
    y = lastY(doc) + 6;
  }

  if (order.report) {
    y = section(doc, y, 'Informe técnico');
    y = kv(doc, y, [
      ['Acciones ejecutadas', order.report.actions],
      ['Recomendaciones', order.report.recommendations || '-'],
      ['Fecha de cierre', fmtDateTime(order.report.closedAt)],
    ]);
  }

  if (order.warranties.length > 0) {
    y = section(doc, y + 2, 'Garantía');
    autoTable(doc, {
      startY: y,
      head: [['Cobertura', 'Inicio', 'Vence', 'Estado', 'Condiciones']],
      body: order.warranties.map((w) => {
        const s = warrantyStatus(w);
        return [
          `${WARRANTY_LABEL[w.kind]} (${w.days} d)`,
          fmtDate(w.startDate),
          fmtDate(warrantyEnd(w)),
          s.active ? 'Vigente' : 'Vencida',
          clean(w.coverage),
        ];
      }),
      theme: 'striped',
      headStyles: { fillColor: BRAND },
      styles: { fontSize: 8.5 },
      columnStyles: { 4: { cellWidth: 70 } },
      margin: { left: 14, right: 14 },
    });
    y = lastY(doc) + 6;
  }

  if (order.observations.length > 0) {
    y = section(doc, y, 'Observaciones del técnico');
    for (const o of order.observations) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...GRAY);
      if (y > 275) {
        doc.addPage();
        y = 20;
      }
      doc.text(fmtDateTime(o.at), 14, y);
      doc.setTextColor(0, 0, 0);
      y = paragraph(doc, y + 4.5, o.text);
    }
  }

  footers(doc);
  return { blob: doc.output('blob'), filename: `Informe-${safeName(order.code)}.pdf` };
}

export interface PeriodStats {
  from: string;
  to: string;
  created: Order[];
  closed: Order[];
  revenue: number;
  byStatus: Record<'en_proceso' | 'listo' | 'entregado', number>;
  activeWarranties: number;
}

const inRange = (iso: string | undefined, from: string, to: string) => {
  if (!iso) return false;
  const d = todayISO(new Date(iso));
  return d >= from && d <= to;
};

export function periodStats(db: DB, from: string, to: string): PeriodStats {
  const created = db.orders.filter((o) => inRange(o.createdAt, from, to)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const closed = db.orders.filter((o) => inRange(o.readyAt, from, to));
  const byStatus = { en_proceso: 0, listo: 0, entregado: 0 };
  for (const o of created) byStatus[o.status] += 1;
  return {
    from,
    to,
    created,
    closed,
    revenue: closed.reduce((a, o) => a + orderTotal(o), 0),
    byStatus,
    activeWarranties: db.orders
      .filter((o) => o.status !== 'en_proceso')
      .flatMap((o) => o.warranties)
      .filter((w) => warrantyStatus(w).active).length,
  };
}

/** Informe gerencial por rango de fechas. */
export async function buildPeriodPDF(db: DB, from: string, to: string): Promise<PdfFile> {
  const s = periodStats(db, from, to);
  const clients = new Map(db.clients.map((c) => [c.id, c]));
  const { doc, autoTable } = await loadPdf();

  header(doc, db, 'INFORME DE ATENCIONES', `${fmtDate(from)} al ${fmtDate(to)}`);

  let y = section(doc, 40, 'Resumen del periodo');
  autoTable(doc, {
    startY: y,
    head: [['Indicador', 'Valor']],
    body: [
      ['Atenciones registradas', String(s.created.length)],
      ['   En proceso', String(s.byStatus.en_proceso)],
      ['   Listas para entrega', String(s.byStatus.listo)],
      ['   Entregadas', String(s.byStatus.entregado)],
      ['Atenciones cerradas en el periodo (pasaron a Listo)', String(s.closed.length)],
      ['Ventas del periodo (total de atenciones cerradas)', money(s.revenue)],
      ['Garantías vigentes a la fecha', String(s.activeWarranties)],
    ],
    theme: 'grid',
    headStyles: { fillColor: BRAND },
    columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
    styles: { fontSize: 9.5 },
    margin: { left: 14, right: 14 },
  });
  y = lastY(doc) + 8;

  y = section(doc, y, 'Detalle de atenciones registradas');
  if (s.created.length === 0) {
    paragraph(doc, y, 'No hay atenciones registradas en este periodo.');
  } else {
    autoTable(doc, {
      startY: y,
      head: [['Código', 'Fecha', 'Cliente', 'Atención', 'Estado', 'Total']],
      body: s.created.map((o) => [
        o.code,
        fmtDate(o.createdAt),
        clean(clients.get(o.clientId)?.name ?? '-'),
        clean(`${KIND_LABEL[o.kind]}${o.equipment ? ` - ${o.equipment.brand} ${o.equipment.model}` : ''}`),
        STATUS_LABEL[o.status],
        money(orderTotal(o)),
      ]),
      theme: 'striped',
      headStyles: { fillColor: BRAND },
      styles: { fontSize: 8.5 },
      columnStyles: { 5: { halign: 'right' } },
      margin: { left: 14, right: 14 },
    });
  }

  footers(doc);
  return { blob: doc.output('blob'), filename: `Informe-periodo-${from}_${to}.pdf` };
}

export function orderShareText(db: DB, order: Order): string {
  const client = db.clients.find((c) => c.id === order.clientId);
  const biz = db.settings.businessName || 'Medicompu';
  const estado = STATUS_LABEL[order.status].toLowerCase();
  const garantia = order.warranties
    .map((w) => `${WARRANTY_LABEL[w.kind]}: hasta ${fmtDate(warrantyEnd(w))}`)
    .join('; ');
  return [
    `Hola ${client?.name ?? ''}, le compartimos el informe de su atención en ${biz}.`,
    `Código: ${order.code}`,
    `Estado: ${estado}`,
    `Total: ${money(orderTotal(order))}`,
    garantia && `Garantía: ${garantia}`,
    'Adjuntamos el informe en PDF.',
  ]
    .filter(Boolean)
    .join('\n');
}

export function periodShareText(db: DB, from: string, to: string): string {
  const s = periodStats(db, from, to);
  return [
    `Informe de atenciones ${db.settings.businessName || 'Medicompu'}`,
    `Periodo: ${fmtDate(from)} al ${fmtDate(to)}`,
    `Atenciones registradas: ${s.created.length}`,
    `Cerradas: ${s.closed.length}`,
    `Ventas: ${money(s.revenue)}`,
    'Se adjunta el PDF.',
  ].join('\n');
}

/** Descarga un archivo generado en el navegador. */
export function downloadBlob(file: PdfFile): void {
  const url = URL.createObjectURL(file.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export type ShareResult = 'shared' | 'cancelled' | 'unsupported';

/** Abre el menú nativo de compartir con el PDF adjunto (WhatsApp, Gmail, etc.) si el dispositivo lo permite. */
export async function shareFile(file: PdfFile, title: string, text: string): Promise<ShareResult> {
  if (typeof navigator === 'undefined' || !navigator.canShare || !navigator.share) return 'unsupported';
  const f = new File([file.blob], file.filename, { type: 'application/pdf' });
  if (!navigator.canShare({ files: [f] })) return 'unsupported';
  try {
    await navigator.share({ files: [f], title, text });
    return 'shared';
  } catch (e) {
    return e instanceof DOMException && e.name === 'AbortError' ? 'cancelled' : 'unsupported';
  }
}

export function canShareFiles(): boolean {
  if (typeof navigator === 'undefined' || !navigator.canShare) return false;
  try {
    return navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] });
  } catch {
    return false;
  }
}
