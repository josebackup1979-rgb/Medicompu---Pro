import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { OrdersTable } from '../components/OrderRow';
import { orderTotal, warrantyStatus } from '../lib/orders';
import { useData } from '../lib/store';
import { money, todayISO } from '../lib/util';

export default function Dashboard() {
  const { db } = useData();
  const clients = useMemo(() => new Map(db.clients.map((c) => [c.id, c])), [db.clients]);

  const stats = useMemo(() => {
    const today = todayISO();
    const enProceso = db.orders.filter((o) => o.status === 'en_proceso').sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const listos = db.orders.filter((o) => o.status === 'listo').sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const cerradasHoy = db.orders.filter((o) => o.readyAt && todayISO(new Date(o.readyAt)) === today);
    const ventasHoy = cerradasHoy.reduce((acc, o) => acc + orderTotal(o), 0);
    const garantias = db.orders
      .filter((o) => o.status !== 'en_proceso')
      .flatMap((o) => o.warranties)
      .filter((w) => warrantyStatus(w).active).length;
    return { enProceso, listos, cerradasHoy, ventasHoy, garantias };
  }, [db.orders]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Panel de control</h1>
          <p className="muted">Resumen operativo de {db.settings.businessName || 'Medicompu'}.</p>
        </div>
        <div className="btn-row">
          <Link to="/informes" className="btn">📑 Informe</Link>
          <Link to="/nueva" className="btn primary">➕ Nueva atención</Link>
        </div>
      </div>

      <div className="grid cols-4" style={{ marginBottom: '1rem' }}>
        <div className="kpi warn">
          <div className="label">En proceso</div>
          <div className="value">{stats.enProceso.length}</div>
          <div className="sub">Trabajos pendientes en taller</div>
        </div>
        <div className="kpi ok">
          <div className="label">Listos para entrega</div>
          <div className="value">{stats.listos.length}</div>
          <div className="sub">Esperando al cliente</div>
        </div>
        <div className="kpi">
          <div className="label">Ventas del día</div>
          <div className="value">{money(stats.ventasHoy)}</div>
          <div className="sub">{stats.cerradasHoy.length} atención(es) cerradas hoy</div>
        </div>
        <div className="kpi">
          <div className="label">Garantías vigentes</div>
          <div className="value">{stats.garantias}</div>
          <div className="sub">Coberturas activas</div>
        </div>
      </div>

      <div className="card">
        <h2>🛠️ En taller (más antiguas primero)</h2>
        <OrdersTable orders={stats.enProceso.slice(0, 8)} clients={clients} />
      </div>

      <div className="card">
        <h2>✅ Listos para entregar</h2>
        <OrdersTable orders={stats.listos.slice(0, 8)} clients={clients} />
      </div>

      {db.orders.length === 0 && (
        <div className="card">
          <h3>Primeros pasos</h3>
          <p className="muted">
            Registra tu primera atención o carga datos de ejemplo desde <Link to="/ajustes">Ajustes</Link> para probar el flujo completo.
          </p>
        </div>
      )}
    </>
  );
}
