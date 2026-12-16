import { useMemo, useState } from 'react';
import { CATEGORY_LABEL } from '../lib/labels';
import { useData } from '../lib/store';
import type { CatalogItem, ItemCategory } from '../lib/types';
import { money, norm } from '../lib/util';

type Draft = { id?: string; name: string; category: ItemCategory; price: string; active: boolean };
const EMPTY: Draft = { name: '', category: 'servicio', price: '', active: true };

export default function CatalogPage() {
  const { db, saveCatalogItem, deleteCatalogItem } = useData();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<ItemCategory | 'todas'>('todas');

  const rows = useMemo(
    () =>
      db.catalog
        .filter((c) => (cat === 'todas' || c.category === cat) && (!q || norm(c.name).includes(norm(q))))
        .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name, 'es')),
    [db.catalog, q, cat],
  );

  const edit = (c: CatalogItem) => { setError(null); setDraft({ id: c.id, name: c.name, category: c.category, price: String(c.price), active: c.active }); };

  const save = () => {
    if (!draft) return;
    try {
      saveCatalogItem({ id: draft.id, name: draft.name, category: draft.category, price: Number(draft.price), active: draft.active });
      setDraft(null);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar.');
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Catálogo de servicios y productos</h1>
          <p className="muted">Precios base para armar órdenes rápido. Los precios iniciales son referenciales: ajústalos a tu lista real.</p>
        </div>
        <button className="btn primary" onClick={() => { setError(null); setDraft({ ...EMPTY }); }}>➕ Nuevo concepto</button>
      </div>

      {draft && (
        <div className="card">
          <h2>{draft.id ? 'Editar concepto' : 'Nuevo concepto'}</h2>
          <div className="form-grid">
            <label className="field full">
              Nombre
              <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} autoFocus />
            </label>
            <label className="field">
              Categoría
              <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as ItemCategory })}>
                {Object.entries(CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="field">
              Precio base (S/)
              <input type="number" min="0" step="0.01" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} />
            </label>
            <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
              <input type="checkbox" style={{ width: 'auto', minHeight: 0 }} checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />
              Activo (aparece al armar órdenes)
            </label>
          </div>
          {error && <div className="error" role="alert">{error}</div>}
          <div className="btn-row" style={{ marginTop: '.75rem' }}>
            <button className="btn primary" onClick={save}>Guardar</button>
            <button className="btn" onClick={() => setDraft(null)}>Cancelar</button>
          </div>
        </div>
      )}

      <div className="card">
        <div className="tabs">
          <button className={`tab ${cat === 'todas' ? 'active' : ''}`} onClick={() => setCat('todas')}>Todas</button>
          {(Object.keys(CATEGORY_LABEL) as ItemCategory[]).map((k) => (
            <button key={k} className={`tab ${cat === k ? 'active' : ''}`} onClick={() => setCat(k)}>{CATEGORY_LABEL[k]}</button>
          ))}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar concepto…" style={{ marginBottom: '.75rem' }} />
        <div className="table-wrap">
          <table>
            <thead><tr><th>Concepto</th><th>Categoría</th><th className="num">Precio</th><th>Estado</th><th /></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td className="muted small">{CATEGORY_LABEL[c.category]}</td>
                  <td className="num">{money(c.price)}</td>
                  <td>{c.active ? <span className="badge vigente">Activo</span> : <span className="badge entregado">Inactivo</span>}</td>
                  <td className="num nowrap">
                    <button className="btn sm" onClick={() => edit(c)}>Editar</button>{' '}
                    <button className="btn sm danger" onClick={() => { if (window.confirm(`¿Eliminar “${c.name}” del catálogo? Las atenciones ya registradas no cambian.`)) deleteCatalogItem(c.id); }}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="empty">Sin resultados.</p>}
        </div>
      </div>
    </>
  );
}
