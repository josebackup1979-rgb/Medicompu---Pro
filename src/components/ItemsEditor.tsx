import { useMemo, useState } from 'react';
import { CATEGORY_LABEL } from '../lib/labels';
import { itemSubtotal, itemsTotal } from '../lib/orders';
import type { CatalogItem, ItemCategory, OrderItem } from '../lib/types';
import { money, norm, uid } from '../lib/util';

interface Props {
  items: OrderItem[];
  catalog: CatalogItem[];
  onChange: (items: OrderItem[]) => void;
  readOnly?: boolean;
}

export default function ItemsEditor({ items, catalog, onChange, readOnly }: Props) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ItemCategory>('servicio');
  const [price, setPrice] = useState('');
  const [qty, setQty] = useState('1');

  const active = useMemo(() => catalog.filter((c) => c.active), [catalog]);
  const match = active.find((c) => norm(c.name) === norm(name));

  const onName = (v: string) => {
    setName(v);
    const m = active.find((c) => norm(c.name) === norm(v));
    if (m) {
      setCategory(m.category);
      setPrice(String(m.price));
    }
  };

  const add = () => {
    const unitPrice = Number(price);
    const q = Number(qty);
    if (!name.trim() || !(unitPrice >= 0) || price === '' || !(q > 0)) return;
    onChange([
      ...items,
      { id: uid(), catalogId: match?.id, name: match?.name ?? name.trim(), category: match?.category ?? category, qty: q, unitPrice },
    ]);
    setName('');
    setPrice('');
    setQty('1');
  };

  const patch = (id: string, p: Partial<OrderItem>) => onChange(items.map((i) => (i.id === id ? { ...i, ...p } : i)));

  return (
    <div>
      {!readOnly && (
        <div className="card no-print" style={{ background: '#f8fafc', boxShadow: 'none' }}>
          <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
            <label className="field" style={{ gridColumn: 'span 2' }}>
              Concepto (busca en el catálogo o escribe uno nuevo)
              <input list="catalog-list" value={name} onChange={(e) => onName(e.target.value)} placeholder="Ej. Cambio de pasta térmica" />
              <datalist id="catalog-list">
                {active.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </label>
            {!match && name.trim() !== '' && (
              <label className="field">
                Categoría
                <select value={category} onChange={(e) => setCategory(e.target.value as ItemCategory)}>
                  {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </label>
            )}
            <label className="field">
              Precio unit. (S/)
              <input inputMode="decimal" type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
            </label>
            <label className="field">
              Cantidad
              <input inputMode="numeric" type="number" min="1" step="1" value={qty} onChange={(e) => setQty(e.target.value)} />
            </label>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button type="button" className="btn primary" onClick={add} disabled={!name.trim() || price === ''}>
                Agregar
              </button>
            </div>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <p className="empty" style={{ padding: '.75rem 0' }}>Aún no hay conceptos asignados.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Concepto</th>
                <th>Tipo</th>
                <th className="num">Cant.</th>
                <th className="num">P. unit.</th>
                <th className="num">Subtotal</th>
                {!readOnly && <th className="no-print" />}
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <td>{i.name}</td>
                  <td className="muted small">{CATEGORY_LABEL[i.category]}</td>
                  <td className="num">
                    {readOnly ? i.qty : (
                      <input className="qty" type="number" min="1" step="1" value={i.qty} onChange={(e) => patch(i.id, { qty: Math.max(1, Number(e.target.value) || 1) })} />
                    )}
                  </td>
                  <td className="num">
                    {readOnly ? money(i.unitPrice) : (
                      <input className="price" type="number" min="0" step="0.01" value={i.unitPrice} onChange={(e) => patch(i.id, { unitPrice: Math.max(0, Number(e.target.value) || 0) })} />
                    )}
                  </td>
                  <td className="num">{money(itemSubtotal(i))}</td>
                  {!readOnly && (
                    <td className="num no-print">
                      <button type="button" className="btn sm danger" onClick={() => onChange(items.filter((x) => x.id !== i.id))} aria-label={`Quitar ${i.name}`}>
                        ✕
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4} className="num">Total</td>
                <td className="num">{money(itemsTotal(items))}</td>
                {!readOnly && <td className="no-print" />}
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
