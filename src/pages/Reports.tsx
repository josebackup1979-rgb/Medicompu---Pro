import { useMemo, useState } from 'react';
import ReportActions from '../components/ReportActions';
import { buildPeriodPDF, periodShareText, periodStats } from '../lib/pdf';
import { useData } from '../lib/store';
import { money, todayISO } from '../lib/util';

const monthStart = () => {
  const d = new Date();
  return todayISO(new Date(d.getFullYear(), d.getMonth(), 1));
};

export default function Reports() {
  const { db } = useData();
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(todayISO());
  const valid = from && to && from <= to;
  const stats = useMemo(() => (valid ? periodStats(db, from, to) : null), [db, from, to, valid]);

  const preset = (days: number | 'mes') => {
    setTo(todayISO());
    if (days === 'mes') return setFrom(monthStart());
    const d = new Date();
    d.setDate(d.getDate() - (days - 1));
    setFrom(todayISO(d));
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Informe de atenciones</h1>
          <p className="muted">Genera un PDF por rango de fechas y compártelo por WhatsApp o correo.</p>
        </div>
      </div>

      <div className="card">
        <div className="tabs">
          <button className="tab" onClick={() => preset(1)}>Hoy</button>
          <button className="tab" onClick={() => preset(7)}>Últimos 7 días</button>
          <button className="tab" onClick={() => preset('mes')}>Este mes</button>
        </div>
        <div className="form-grid">
          <label className="field">
            Desde
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="field">
            Hasta
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>
        {!valid && <div className="error">La fecha inicial debe ser anterior o igual a la final.</div>}
      </div>

      {stats && (
        <>
          <div className="grid cols-4" style={{ marginBottom: '1rem' }}>
            <div className="kpi"><div className="label">Registradas</div><div className="value">{stats.created.length}</div></div>
            <div className="kpi ok"><div className="label">Cerradas (Listo)</div><div className="value">{stats.closed.length}</div></div>
            <div className="kpi"><div className="label">Ventas</div><div className="value">{money(stats.revenue)}</div></div>
            <div className="kpi"><div className="label">Garantías vigentes</div><div className="value">{stats.activeWarranties}</div></div>
          </div>
          <div className="card">
            <h2>Descargar y compartir</h2>
            <ReportActions
              build={() => buildPeriodPDF(db, from, to)}
              version={`${from}|${to}|${db.orders.length}|${db.orders.map((o) => o.updatedAt).join(',')}`}
              title={`Informe de atenciones ${from} al ${to}`}
              text={periodShareText(db, from, to)}
            />
          </div>
        </>
      )}
    </>
  );
}
