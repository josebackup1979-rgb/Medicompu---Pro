import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ClientForm from '../components/ClientForm';
import { norm } from '../lib/util';
import { useData } from '../lib/store';

export default function Clients() {
  const { db } = useData();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);

  const rows = useMemo(() => {
    const n = norm(q);
    const digits = q.replace(/\D/g, '');
    return [...db.clients]
      .filter((c) => !n || norm(c.name).includes(n) || (digits && c.docNumber.includes(digits)))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [db.clients, q]);

  const countOrders = (id: string) => db.orders.filter((o) => o.clientId === id).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Clientes</h1>
          <p className="muted">{db.clients.length} registrados</p>
        </div>
        <button className="btn primary" onClick={() => setCreating((v) => !v)}>
          {creating ? 'Cerrar formulario' : '➕ Nuevo cliente'}
        </button>
      </div>

      {creating && (
        <div className="card">
          <h2>Registrar cliente</h2>
          <ClientForm onSaved={(c) => nav(`/clientes/${c.id}`)} onCancel={() => setCreating(false)} />
        </div>
      )}

      <div className="card">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por DNI / RUC o nombre…" style={{ marginBottom: '.75rem' }} />
        {rows.length === 0 ? (
          <p className="empty">No hay clientes para mostrar.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Documento</th><th>Nombre / Razón social</th><th>WhatsApp</th><th className="num">Atenciones</th></tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} className="clickable" onClick={() => nav(`/clientes/${c.id}`)}>
                    <td className="nowrap">{c.docType} {c.docNumber}</td>
                    <td><Link to={`/clientes/${c.id}`}>{c.name}</Link></td>
                    <td>{c.phone}</td>
                    <td className="num">{countOrders(c.id)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
