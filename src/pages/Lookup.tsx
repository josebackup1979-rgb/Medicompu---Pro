import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { OrdersTable } from '../components/OrderRow';
import { searchClients, searchOrders } from '../lib/search';
import { useData } from '../lib/store';

/** Paso 6: consulta rápida por Código Único, DNI/RUC o nombre. */
export default function Lookup() {
  const { db } = useData();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [submitted, setSubmitted] = useState('');
  const clients = useMemo(() => new Map(db.clients.map((c) => [c.id, c])), [db.clients]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const query = q.trim();
    setSubmitted(query);
    if (!query) return;
    const exactOrder = db.orders.find((o) => o.code.toLowerCase() === query.toLowerCase());
    if (exactOrder) return nav(`/atenciones/${exactOrder.id}`);
    const digits = query.replace(/\D/g, '');
    const exactClient = digits && db.clients.find((c) => c.docNumber === digits);
    if (exactClient) return nav(`/clientes/${exactClient.id}`);
  };

  const foundClients = submitted ? searchClients(db.clients, submitted, 20) : [];
  const foundOrders = submitted ? searchOrders(db, submitted) : [];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Consulta de historial y garantías</h1>
          <p className="muted">Escribe el código único (MC-2026-00001), el DNI/RUC o el nombre del cliente.</p>
        </div>
      </div>

      <form className="card" onSubmit={submit}>
        <div style={{ display: 'flex', gap: '.5rem' }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Código, DNI, RUC o nombre…" autoFocus />
          <button className="btn primary" type="submit">Buscar</button>
        </div>
      </form>

      {submitted && (
        <>
          <div className="card">
            <h2>Clientes ({foundClients.length})</h2>
            {foundClients.length === 0 ? (
              <p className="empty">Sin coincidencias.</p>
            ) : (
              <ul className="list">
                {foundClients.map((c) => (
                  <li key={c.id}>
                    <Link to={`/clientes/${c.id}`}>{c.name}</Link>
                    <span className="muted small">{c.docType} {c.docNumber}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="card">
            <h2>Atenciones ({foundOrders.length})</h2>
            <OrdersTable orders={foundOrders} clients={clients} />
          </div>
        </>
      )}
    </>
  );
}
