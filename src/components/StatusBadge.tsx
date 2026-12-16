import { STATUS_LABEL } from '../lib/labels';
import { warrantyStatus } from '../lib/orders';
import type { OrderStatus, Warranty } from '../lib/types';

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`badge ${status}`}>{STATUS_LABEL[status]}</span>;
}

export function WarrantyBadge({ warranty }: { warranty: Pick<Warranty, 'startDate' | 'days'> }) {
  const s = warrantyStatus(warranty);
  return s.active ? (
    <span className="badge vigente">Vigente · {s.daysLeft} d</span>
  ) : (
    <span className="badge vencida">Vencida</span>
  );
}
