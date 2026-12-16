import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ClientForm from '../components/ClientForm';
import { StatusBadge, WarrantyBadge } from '../components/StatusBadge';
import { CATEGORY_LABEL, EQUIPMENT_LABEL, KIND_LABEL, WARRANTY_LABEL } from '../lib/labels';
import { orderTotal, warrantyEnd } from '../lib/orders';
import { useData } from '../lib/store';
import { fmtDate, money } from '../lib/util';

/** Paso 6: expediente completo del cliente (equipos, servicios, repuestos y garantías). */
export default function ClientDetail() {
  const { id } = useParams();
  const { db } = useData();
  const [editing, setEditing] = useState(false);
  const client = db.clients.find((c) => c.id === id);

  const orders = useMemo(
    () => db.orders.filter((o) => o.clientId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.orders, id],
  );

  const equipments = useMemo(() => {
    const m = new Map<string, { label: string; serial: string; count: number }>();
    for (const o of orders) {
      if (!o.equipment) continue;
      const e = o.equipment;
      const key = `${e.type}|${e.brand}|${e.model}|${e.serial}`.toLowerCase();
      const cur = m.get(key);
      m.set(key, {
        label: `${EQUIPMENT_LABEL[e.type]} ${e.brand} ${e.model}`.trim(),
        serial: e.serial,
        count: (cur?.count ?? 0) + 1,
      });
    }
    return [...m.values()];
  }, [orders]);

  if (!client) {
    return <div className="card empty">Cliente no encontrado. <Link to="/clientes">Volver</Link></div>;
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{client.name}</h1>
          <p className="muted">{client.docType} {client.docNumber} · 📱 {client.phone}{client.email && ` · ${client.email}`}</p>
        </div>
        <div className="btn-row">
          <button className="btn" onClick={() => setEditing((v) => !v)}>{editing ? 'Cerrar' : '✏️ Editar'}</button>
          <Link to="/nueva" className="btn primary">➕ Nueva atención</Link>
        </div>
      </div>

      {editing && (
        <div className="card">
          <ClientForm initial={client} submitLabel="Guardar cambios" onSaved={() => setEditing(false)} onCancel={() => setEditing(false)} />
        </div>
      )}

      <div className="card">
        <h2>Equipos atendidos</h2>
        {equipments.length === 0 ? (
          <p className="empty">Sin equipos registrados.</p>
        ) : (
          <ul className="list">
            {equipments.map((e) => (
              <li key={e.label + e.serial}>
                <span>{e.label}{e.serial && <span className="muted small"> · serie {e.serial}</span>}</span>
                <span className="badge info">{e.count} atención(es)</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card">
        <h2>Historial de atenciones</h2>
        {orders.length === 0 && <p className="empty">Este cliente aún no tiene atenciones.</p>}
        {orders.map((o) => (
          <div key={o.id} style={{ borderTop: '1px solid var(--line)', paddingTop: '.75rem', marginTop: '.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.75rem', flexWrap: 'wrap' }}>
              <div>
                <Link to={`/atenciones/${o.id}`} className="code">{o.code}</Link>{' '}
                <StatusBadge status={o.status} />
                <div className="muted small">
                  {fmtDate(o.createdAt)} · {KIND_LABEL[o.kind]}
                  {o.equipment && ` · ${EQUIPMENT_LABEL[o.equipment.type]} ${o.equipment.brand} ${o.equipment.model}`}
                </div>
              </div>
              <strong>{money(orderTotal(o))}</strong>
            </div>
            {o.items.length > 0 && (
              <ul className="small" style={{ margin: '.4rem 0 0 1rem', padding: 0 }}>
                {o.items.map((i) => (
                  <li key={i.id}>
                    {i.qty} × {i.name} <span className="muted">({CATEGORY_LABEL[i.category]})</span>
                  </li>
                ))}
              </ul>
            )}
            {o.warranties.length > 0 && (
              <div className="small" style={{ marginTop: '.4rem' }}>
                {o.warranties.map((w) => (
                  <div key={w.id}>
                    🛡️ {WARRANTY_LABEL[w.kind]}: hasta {fmtDate(warrantyEnd(w))} <WarrantyBadge warranty={w} />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
