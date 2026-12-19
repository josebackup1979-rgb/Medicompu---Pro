import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import ItemsEditor from '../components/ItemsEditor';
import ReportActions from '../components/ReportActions';
import { StatusBadge, WarrantyBadge } from '../components/StatusBadge';
import { EQUIPMENT_LABEL, KIND_LABEL, WARRANTY_LABEL } from '../lib/labels';
import { orderTotal, warrantyEnd } from '../lib/orders';
import { buildOrderPDF, orderShareText } from '../lib/pdf';
import { useData } from '../lib/store';
import type { Order, Warranty, WarrantyKind } from '../lib/types';
import { fmtDate, fmtDateTime, money, todayISO, uid } from '../lib/util';
import { mailtoUrl, whatsappUrl } from '../lib/validators';

export default function OrderDetail() {
  const { id } = useParams();
  const location = useLocation();
  const data = useData();
  const { db } = data;
  const order = db.orders.find((o) => o.id === id);
  const client = order ? db.clients.find((c) => c.id === order.clientId) : undefined;
  const [obs, setObs] = useState('');

  if (!order || !client) {
    return <div className="card empty">Atención no encontrada. <Link to="/atenciones">Volver a atenciones</Link></div>;
  }

  const total = orderTotal(order);
  const justCreated = (location.state as { justCreated?: boolean } | null)?.justCreated;
  const biz = db.settings.businessName || 'Medicompu';

  const notifyText = `Hola ${client.name}, le saludamos de ${biz}. Su atención ${order.code} ya está LISTA para recojo. Monto final: ${money(total)}. ¡Gracias por confiar en nosotros!`;
  const waUrl = whatsappUrl(client.phone, notifyText);

  const notify = (via: 'whatsapp' | 'email') => {
    if (via === 'whatsapp') {
      if (!waUrl) return;
      window.open(waUrl, '_blank', 'noopener');
    } else {
      window.location.href = mailtoUrl(client.email, `${biz} · Atención ${order.code} lista`, notifyText);
    }
    data.markNotified(order.id, via);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <div className="muted small"><Link to="/atenciones">← Atenciones</Link></div>
          <h1>
            <span className="code code-hero">{order.code}</span> <StatusBadge status={order.status} />
          </h1>
          <p className="muted">
            {KIND_LABEL[order.kind]} · creada el {fmtDateTime(order.createdAt)}
          </p>
        </div>
        <div className="btn-row no-print">
          <button className="btn" onClick={() => window.print()}>🖨️ Imprimir</button>
        </div>
      </div>

      <div className="print-only" style={{ marginBottom: '.75rem' }}>
        <strong style={{ fontSize: '1.2rem' }}>{biz}</strong>
        <div>{db.settings.address} {db.settings.phone && `· Tel. ${db.settings.phone}`}</div>
      </div>

      {justCreated && (
        <div className="card no-print" style={{ background: '#ecfdf5', borderColor: '#a7f3d0' }}>
          ✅ Atención creada. Entrega este código al cliente: <span className="code code-hero">{order.code}</span>
        </div>
      )}

      <div className="grid cols-2">
        <div className="card">
          <h2>Cliente</h2>
          <dl className="kv">
            <dt>Nombre</dt><dd><Link to={`/clientes/${client.id}`}>{client.name}</Link></dd>
            <dt>{client.docType}</dt><dd>{client.docNumber}</dd>
            <dt>WhatsApp</dt><dd>{client.phone}</dd>
            <dt>Correo</dt><dd>{client.email || '—'}</dd>
          </dl>
        </div>
        <div className="card">
          <h2>{order.equipment ? 'Equipo recibido' : 'Pedido'}</h2>
          <dl className="kv">
            {order.equipment && (
              <>
                <dt>Equipo</dt><dd>{EQUIPMENT_LABEL[order.equipment.type]} {order.equipment.brand} {order.equipment.model}</dd>
                <dt>N.º de serie</dt><dd>{order.equipment.serial || '—'}</dd>
                <dt>Accesorios</dt><dd>{order.equipment.accessories || '—'}</dd>
              </>
            )}
            <dt>{order.equipment ? 'Falla / servicio' : 'Detalle'}</dt><dd>{order.issue}</dd>
          </dl>
        </div>
      </div>

      <div className="card">
        <h2>Servicios, repuestos y ventas</h2>
        <ItemsEditor
          items={order.items}
          catalog={db.catalog}
          onChange={(items) => data.setItems(order.id, items)}
          readOnly={order.status === 'entregado'}
        />
      </div>

      <div className="card">
        <h2>Observaciones del técnico</h2>
        {order.observations.length === 0 && <p className="muted small">Sin observaciones todavía.</p>}
        {order.observations.map((o) => (
          <div key={o.id} className="obs">
            <div className="when">{fmtDateTime(o.at)}</div>
            {o.text}
          </div>
        ))}
        <form
          className="no-print"
          onSubmit={(e) => { e.preventDefault(); data.addObservation(order.id, obs); setObs(''); }}
          style={{ display: 'flex', gap: '.5rem', marginTop: '.5rem' }}
        >
          <input value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Agregar avance u observación…" />
          <button className="btn" type="submit" disabled={!obs.trim()}>Agregar</button>
        </form>
      </div>

      <div className="card no-print">
        <h2>Informe en PDF</h2>
        <p className="muted small">Incluye cliente, equipo, conceptos, informe técnico, garantía y observaciones.</p>
        <ReportActions
          build={() => buildOrderPDF(db, order)}
          version={`${order.updatedAt}|${client.name}|${client.phone}|${db.settings.businessName}`}
          title={`Informe ${order.code} - ${biz}`}
          text={orderShareText(db, order)}
          phone={client.phone}
          email={client.email}
        />
      </div>

      {order.status === 'en_proceso' ? (
        <CloseForm order={order} />
      ) : (
        <>
          <div className="card">
            <h2>Informe técnico</h2>
            {order.report ? (
              <dl className="kv">
                <dt>Acciones</dt><dd>{order.report.actions || '—'}</dd>
                <dt>Recomendaciones</dt><dd>{order.report.recommendations || '—'}</dd>
                <dt>Cierre</dt><dd>{fmtDateTime(order.report.closedAt)}</dd>
              </dl>
            ) : <p className="muted">Sin informe.</p>}
          </div>

          <div className="card">
            <h2>Garantía</h2>
            {order.warranties.length === 0 ? (
              <p className="muted">Sin garantía registrada.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Cobertura</th><th>Inicio</th><th>Vence</th><th>Estado</th><th>Condiciones</th></tr></thead>
                  <tbody>
                    {order.warranties.map((w) => (
                      <tr key={w.id}>
                        <td>{WARRANTY_LABEL[w.kind]} ({w.days} d)</td>
                        <td>{fmtDate(w.startDate)}</td>
                        <td>{fmtDate(warrantyEnd(w))}</td>
                        <td><WarrantyBadge warranty={w} /></td>
                        <td className="small">{w.coverage}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card no-print">
            <h2>Notificación y entrega</h2>
            <p className="muted small">
              Total a cobrar: <strong>{money(total)}</strong>.
              {order.notifications.length > 0 && ` Último aviso: ${fmtDateTime(order.notifications[order.notifications.length - 1].at)} (${order.notifications[order.notifications.length - 1].via}).`}
            </p>
            <div className="btn-row">
              {order.status === 'listo' && (
                <>
                  <button className="btn success" onClick={() => notify('whatsapp')} disabled={!waUrl}>💬 Avisar por WhatsApp</button>
                  <button className="btn" onClick={() => notify('email')} disabled={!client.email}>✉️ Avisar por correo</button>
                  <button className="btn primary" onClick={() => data.deliverOrder(order.id)}>📦 Marcar como entregado</button>
                  <button className="btn" onClick={() => data.reopenOrder(order.id)}>↩ Reabrir (volver a “En proceso”)</button>
                </>
              )}
              {order.status === 'entregado' && order.deliveredAt && (
                <span className="badge entregado">Entregado el {fmtDateTime(order.deliveredAt)}</span>
              )}
            </div>
            {order.status === 'listo' && !client.email && <p className="hint">El cliente no tiene correo registrado.</p>}
          </div>
        </>
      )}
    </>
  );
}

/** Paso 5: informe técnico final, garantías y paso a “Listo”. */
function CloseForm({ order }: { order: Order }) {
  const { suggestWarranties, closeOrder } = useData();
  const isSale = order.kind === 'venta';
  const [actions, setActions] = useState(isSale ? 'Venta directa en mostrador.' : '');
  const [recommendations, setRecommendations] = useState('');
  const [warranties, setWarranties] = useState<Warranty[]>(() => suggestWarranties(order.items));
  const [error, setError] = useState<string | null>(null);

  const patch = (id: string, p: Partial<Warranty>) => setWarranties((ws) => ws.map((w) => (w.id === id ? { ...w, ...p } : w)));

  const submit = () => {
    if (!isSale && actions.trim().length < 3) return setError('Registra las acciones ejecutadas en el informe técnico.');
    if (order.items.length === 0 && !window.confirm('La atención no tiene conceptos ni monto. ¿Cerrar de todos modos?')) return;
    closeOrder(order.id, { actions, recommendations }, warranties);
  };

  return (
    <div className="card no-print">
      <h2>Cierre técnico y garantía</h2>
      <div className="form-grid">
        <label className="field full">
          Acciones ejecutadas (informe técnico)
          <textarea value={actions} onChange={(e) => setActions(e.target.value)} />
        </label>
        <label className="field full">
          Recomendaciones de uso
          <textarea value={recommendations} onChange={(e) => setRecommendations(e.target.value)} />
        </label>
      </div>

      <h3 style={{ marginTop: '1rem' }}>Garantías</h3>
      {warranties.length === 0 && <p className="muted small">Sin garantías. Agrega una o usa la sugerencia según los conceptos.</p>}
      {warranties.map((w) => (
        <div key={w.id} className="card" style={{ background: '#f8fafc', boxShadow: 'none' }}>
          <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
            <label className="field">
              Tipo
              <select value={w.kind} onChange={(e) => patch(w.id, { kind: e.target.value as WarrantyKind })}>
                {Object.entries(WARRANTY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="field">
              Inicio
              <input type="date" value={w.startDate} onChange={(e) => patch(w.id, { startDate: e.target.value || todayISO() })} />
            </label>
            <label className="field">
              Duración (días)
              <input type="number" min="1" value={w.days} onChange={(e) => patch(w.id, { days: Math.max(0, Number(e.target.value) || 0) })} />
            </label>
            <label className="field" style={{ gridColumn: '1 / -1' }}>
              Cobertura y condiciones
              <textarea value={w.coverage} onChange={(e) => patch(w.id, { coverage: e.target.value })} style={{ minHeight: 60 }} />
            </label>
          </div>
          <button type="button" className="btn sm danger" style={{ marginTop: '.5rem' }} onClick={() => setWarranties((ws) => ws.filter((x) => x.id !== w.id))}>
            Quitar garantía
          </button>
        </div>
      ))}
      <div className="btn-row">
        <button type="button" className="btn sm" onClick={() => setWarranties((ws) => [...ws, { id: uid(), kind: 'mano_de_obra', startDate: todayISO(), days: 30, coverage: '' }])}>
          ➕ Agregar garantía
        </button>
        <button type="button" className="btn sm" onClick={() => setWarranties(suggestWarranties(order.items))}>
          ✨ Sugerir según los conceptos
        </button>
      </div>

      {error && <div className="error" role="alert">{error}</div>}
      <div className="btn-row" style={{ marginTop: '1rem' }}>
        <button type="button" className="btn success" onClick={submit}>✔ Marcar como “Listo”</button>
      </div>
    </div>
  );
}
