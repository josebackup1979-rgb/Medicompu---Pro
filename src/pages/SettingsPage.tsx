import { useRef, useState } from 'react';
import { clientsCSV, downloadFile, ordersCSV } from '../lib/csv';
import { withDemoData } from '../lib/demo';
import { createEmptyDB, normalizeDB } from '../lib/storage';
import { useData } from '../lib/store';
import type { Settings } from '../lib/types';
import { todayISO } from '../lib/util';

export default function SettingsPage() {
  const { db, updateSettings, replaceAll } = useData();
  const [form, setForm] = useState<Settings>(db.settings);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const saveSettings = () => {
    updateSettings({
      ...form,
      businessName: form.businessName.trim() || 'Medicompu',
      laborWarrantyDays: Math.max(0, Math.round(form.laborWarrantyDays) || 0),
      partsWarrantyDays: Math.max(0, Math.round(form.partsWarrantyDays) || 0),
    });
    setMsg({ ok: true, text: 'Ajustes guardados.' });
  };

  const exportJSON = () => {
    downloadFile(`medicompu-respaldo-${todayISO()}.json`, 'application/json', JSON.stringify(db, null, 2));
    setMsg({ ok: true, text: 'Respaldo JSON descargado. Guárdalo en un lugar seguro.' });
  };

  const importJSON = async (file: File) => {
    try {
      const next = normalizeDB(JSON.parse(await file.text()));
      if (!next) throw new Error('formato');
      if (!window.confirm(`Se reemplazarán TODOS los datos actuales por el respaldo (${next.clients.length} clientes, ${next.orders.length} atenciones). ¿Continuar?`)) return;
      replaceAll(next);
      setForm(next.settings);
      setMsg({ ok: true, text: 'Respaldo importado correctamente.' });
    } catch {
      setMsg({ ok: false, text: 'El archivo no es un respaldo válido de Medicompu.' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const loadDemo = () => {
    if (!window.confirm('Se agregarán clientes y atenciones de ejemplo a tus datos actuales. ¿Continuar?')) return;
    replaceAll(withDemoData(db));
    setMsg({ ok: true, text: 'Datos de ejemplo agregados.' });
  };

  const wipe = () => {
    if (!window.confirm('Se borrarán TODOS los clientes y atenciones de este dispositivo. Esta acción no se puede deshacer. ¿Exportaste un respaldo?')) return;
    const fresh = createEmptyDB();
    replaceAll({ ...fresh, settings: db.settings, catalog: db.catalog });
    setMsg({ ok: true, text: 'Datos eliminados (se conservó el catálogo y los ajustes).' });
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Ajustes y respaldo</h1>
          <p className="muted">Los datos se guardan en este dispositivo (navegador). Exporta respaldos con regularidad.</p>
        </div>
      </div>

      {msg && <div className={msg.ok ? 'card' : 'error'} style={msg.ok ? { background: '#ecfdf5' } : undefined} role="status">{msg.text}</div>}

      <div className="card">
        <h2>Datos del negocio</h2>
        <div className="form-grid">
          <label className="field">
            Nombre comercial
            <input value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} />
          </label>
          <label className="field">
            Teléfono
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </label>
          <label className="field full">
            Dirección
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </label>
          <label className="field">
            Garantía sugerida · mano de obra (días)
            <input type="number" min="0" value={form.laborWarrantyDays} onChange={(e) => setForm({ ...form, laborWarrantyDays: Number(e.target.value) })} />
          </label>
          <label className="field">
            Garantía sugerida · repuestos/suministros (días)
            <input type="number" min="0" value={form.partsWarrantyDays} onChange={(e) => setForm({ ...form, partsWarrantyDays: Number(e.target.value) })} />
          </label>
        </div>
        <div className="btn-row" style={{ marginTop: '.75rem' }}>
          <button className="btn primary" onClick={saveSettings}>Guardar ajustes</button>
        </div>
      </div>

      <div className="card">
        <h2>Respaldo y exportación</h2>
        <div className="btn-row">
          <button className="btn" onClick={exportJSON}>⬇️ Exportar respaldo (JSON)</button>
          <button className="btn" onClick={() => fileRef.current?.click()}>⬆️ Importar respaldo (JSON)</button>
          <button className="btn" onClick={() => downloadFile(`medicompu-atenciones-${todayISO()}.csv`, 'text/csv', ordersCSV(db))}>📄 Atenciones (CSV)</button>
          <button className="btn" onClick={() => downloadFile(`medicompu-clientes-${todayISO()}.csv`, 'text/csv', clientsCSV(db))}>📄 Clientes (CSV)</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void importJSON(f); }} />
        </div>
        <p className="hint" style={{ marginTop: '.5rem' }}>
          {db.clients.length} clientes · {db.orders.length} atenciones · {db.catalog.length} conceptos de catálogo.
        </p>
      </div>

      <div className="card">
        <h2>Zona de pruebas</h2>
        <div className="btn-row">
          <button className="btn" onClick={loadDemo}>🧪 Cargar datos de ejemplo</button>
          <button className="btn danger" onClick={wipe}>🗑️ Borrar clientes y atenciones</button>
        </div>
      </div>
    </>
  );
}
