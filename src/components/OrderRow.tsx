import { useNavigate } from 'react-router-dom';
import { EQUIPMENT_LABEL, KIND_LABEL } from '../lib/labels';
import { orderTotal } from '../lib/orders';
import type { Client, Order } from '../lib/types';
import { fmtDate, money } from '../lib/util';
import { StatusBadge } from './StatusBadge';

export function OrdersTable({ orders, clients }: { orders: Order[]; clients: Map<string, Client> }) {
  const nav = useNavigate();
  if (orders.length === 0) return <p className="empty">No hay atenciones para mostrar.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Código</th>
            <th>Cliente</th>
            <th>Atención</th>
            <th>Fecha</th>
            <th>Estado</th>
            <th className="num">Total</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => {
            const c = clients.get(o.clientId);
            return (
              <tr key={o.id} className="clickable" onClick={() => nav(`/atenciones/${o.id}`)}>
                <td className="code nowrap">{o.code}</td>
                <td>{c?.name ?? '—'}</td>
                <td>
                  {KIND_LABEL[o.kind]}
                  {o.equipment && (
                    <div className="muted small">
                      {EQUIPMENT_LABEL[o.equipment.type]} {o.equipment.brand} {o.equipment.model}
                    </div>
                  )}
                </td>
                <td className="nowrap">{fmtDate(o.createdAt)}</td>
                <td><StatusBadge status={o.status} /></td>
                <td className="num">{money(orderTotal(o))}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
