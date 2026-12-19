import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { OrdersTable } from '../components/OrderRow';
import { STATUS_LABEL } from '../lib/labels';
import { searchOrders } from '../lib/search';
import { useData } from '../lib/store';
import type { OrderStatus } from '../lib/types';

export default function Orders() {
  const { db } = useData();
  const [filter, setFilter] = useState<OrderStatus | 'todas'>('todas');
  const [q, setQ] = useState('');
  const clients = useMemo(() => new Map(db.clients.map((c) => [c.id, c])), [db.clients]);

  const rows = useMemo(() => {
    const base = q.trim() ? searchOrders(db, q) : db.orders;
    return base
      .filter((o) => filter === 'todas' || o.status === filter)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [db, filter, q]);

  const count = (s: OrderStatus) => db.orders.filter((o) => o.status === s).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Atenciones</h1>
          <p className="muted">{db.orders.length} en total</p>
        </div>
        <div className="btn-row">
          <Link to="/informes" className="btn">📑 Informe</Link>
          <Link to="/nueva" className="btn primary">➕ Nueva atención</Link>
        </div>
      </div>

      <div className="card">
        <div className="tabs">
          <button className={`tab ${filter === 'todas' ? 'active' : ''}`} onClick={() => setFilter('todas')}>Todas ({db.orders.length})</button>
          {(Object.keys(STATUS_LABEL) as OrderStatus[]).map((s) => (
            <button key={s} className={`tab ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
              {STATUS_LABEL[s]} ({count(s)})
            </button>
          ))}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por código, cliente, DNI/RUC, marca, modelo o serie…" style={{ marginBottom: '.75rem' }} />
        <OrdersTable orders={rows} clients={clients} />
      </div>
    </>
  );
}
