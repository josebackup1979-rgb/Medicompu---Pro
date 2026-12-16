import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ClientPicker from '../components/ClientPicker';
import ItemsEditor from '../components/ItemsEditor';
import { ACCESSORY_SUGGESTIONS, EQUIPMENT_LABEL, KIND_LABEL } from '../lib/labels';
import { useData } from '../lib/store';
import type { Client, Equipment, EquipmentType, OrderItem, OrderKind } from '../lib/types';

const STEPS = ['1 · Cliente', '2 · Recepción', '3 · Servicios y ventas'];

export default function NewOrder() {
  const { db, createOrder } = useData();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [client, setClient] = useState<Client | null>(null);
  const [kind, setKind] = useState<OrderKind>('reparacion');
  const [equipment, setEquipment] = useState<Equipment>({ type: 'laptop', brand: '', model: '', serial: '', accessories: '' });
  const [issue, setIssue] = useState('');
  const [items, setItems] = useState<OrderItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const isSale = kind === 'venta';

  const validateStep2 = (): string | null => {
    if (!isSale && (!equipment.brand.trim() || !equipment.model.trim())) return 'Indica la marca y el modelo del equipo.';
    if (issue.trim().length < 3) return isSale ? 'Describe el pedido.' : 'Describe la falla o el servicio solicitado.';
    return null;
  };

  const next = () => {
    if (step === 0 && !client) return setError('Selecciona o registra un cliente.');
    if (step === 1) {
      const err = validateStep2();
      if (err) return setError(err);
    }
    setError(null);
    setStep((s) => s + 1);
  };

  const submit = () => {
    if (!client) return;
    try {
      const order = createOrder({
        clientId: client.id,
        kind,
        equipment: isSale ? null : { ...equipment, brand: equipment.brand.trim(), model: equipment.model.trim(), serial: equipment.serial.trim(), accessories: equipment.accessories.trim() },
        issue,
        items,
      });
      nav(`/atenciones/${order.id}`, { state: { justCreated: true } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo crear la atención.');
    }
  };

  const toggleAccessory = (a: string) => {
    const list = equipment.accessories.split(',').map((x) => x.trim()).filter(Boolean);
    const has = list.some((x) => x.toLowerCase() === a.toLowerCase());
    const out = has ? list.filter((x) => x.toLowerCase() !== a.toLowerCase()) : [...list, a];
    setEquipment({ ...equipment, accessories: out.join(', ') });
  };
  const hasAcc = (a: string) =>
    equipment.accessories.split(',').some((x) => x.trim().toLowerCase() === a.toLowerCase());

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Nueva atención</h1>
          <p className="muted">Al crearla se emite el código único y queda “En proceso”.</p>
        </div>
      </div>

      <div className="steps">
        {STEPS.map((s, i) => (
          <div key={s} className={`step ${i === step ? 'active' : i < step ? 'done' : ''}`}>{s}</div>
        ))}
      </div>

      <div className="card">
        {step === 0 && (
          <>
            <h2>Identificación del cliente</h2>
            <ClientPicker value={client} onChange={setClient} />
          </>
        )}

        {step === 1 && (
          <>
            <h2>Recepción del equipo / solicitud</h2>
            <div className="form-grid">
              <label className="field full">
                Tipo de atención
                <select value={kind} onChange={(e) => setKind(e.target.value as OrderKind)}>
                  {Object.entries(KIND_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </label>

              {!isSale && (
                <>
                  <label className="field">
                    Tipo de equipo
                    <select value={equipment.type} onChange={(e) => setEquipment({ ...equipment, type: e.target.value as EquipmentType })}>
                      {Object.entries(EQUIPMENT_LABEL).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Marca
                    <input value={equipment.brand} onChange={(e) => setEquipment({ ...equipment, brand: e.target.value })} placeholder="HP, Epson, Lenovo…" />
                  </label>
                  <label className="field">
                    Modelo
                    <input value={equipment.model} onChange={(e) => setEquipment({ ...equipment, model: e.target.value })} />
                  </label>
                  <label className="field">
                    N.º de serie
                    <input value={equipment.serial} onChange={(e) => setEquipment({ ...equipment, serial: e.target.value })} />
                  </label>
                  <div className="full">
                    <label className="field">
                      Accesorios entregados
                      <input value={equipment.accessories} onChange={(e) => setEquipment({ ...equipment, accessories: e.target.value })} placeholder="Cargador, mochila, cables…" />
                    </label>
                    <div className="chips">
                      {ACCESSORY_SUGGESTIONS.map((a) => (
                        <button type="button" key={a} className={`chip ${hasAcc(a) ? 'on' : ''}`} onClick={() => toggleAccessory(a)}>
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <label className="field full">
                {isSale ? 'Detalle del pedido' : 'Descripción de la falla o del servicio solicitado'}
                <textarea value={issue} onChange={(e) => setIssue(e.target.value)} />
              </label>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2>Servicios, software, repuestos y ventas</h2>
            <p className="muted small">Puedes dejarlo vacío y asignar conceptos más tarde, cuando el técnico complete el diagnóstico.</p>
            <ItemsEditor items={items} catalog={db.catalog} onChange={setItems} />
          </>
        )}

        {error && <div className="error" role="alert">{error}</div>}

        <div className="btn-row" style={{ marginTop: '1rem', justifyContent: 'space-between' }}>
          <button type="button" className="btn" onClick={() => { setError(null); setStep((s) => Math.max(0, s - 1)); }} disabled={step === 0}>
            ← Atrás
          </button>
          {step < 2 ? (
            <button type="button" className="btn primary" onClick={next}>Siguiente →</button>
          ) : (
            <button type="button" className="btn success" onClick={submit}>✔ Crear atención y emitir código</button>
          )}
        </div>
      </div>
    </>
  );
}
