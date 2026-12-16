import { useState } from 'react';
import { useData } from '../lib/store';
import { searchClients } from '../lib/search';
import type { Client } from '../lib/types';
import ClientForm from './ClientForm';

interface Props {
  value: Client | null;
  onChange: (c: Client | null) => void;
}

export default function ClientPicker({ value, onChange }: Props) {
  const { db } = useData();
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);

  if (value) {
    return (
      <div className="card" style={{ background: '#f0f9ff' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <strong>{value.name}</strong>
            <div className="muted small">
              {value.docType} {value.docNumber} · 📱 {value.phone}
              {value.email && ` · ${value.email}`}
            </div>
          </div>
          <button type="button" className="btn sm" onClick={() => { onChange(null); setQ(''); }}>
            Cambiar cliente
          </button>
        </div>
      </div>
    );
  }

  if (creating) {
    return (
      <div className="card">
        <h3>Registrar cliente nuevo</h3>
        <ClientForm
          defaultDoc={q}
          onSaved={(c) => { onChange(c); setCreating(false); }}
          onCancel={() => setCreating(false)}
        />
      </div>
    );
  }

  const results = searchClients(db.clients, q);
  return (
    <div>
      <label className="field">
        Buscar por DNI / RUC o nombre
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Escribe el documento o el nombre…" autoFocus />
      </label>
      <div style={{ marginTop: '.6rem' }}>
        {results.map((c) => (
          <button type="button" key={c.id} className="pick" onClick={() => onChange(c)}>
            <strong>{c.name}</strong>
            <span className="muted small"> · {c.docType} {c.docNumber} · {c.phone}</span>
          </button>
        ))}
        {q.trim() !== '' && results.length === 0 && (
          <p className="muted small">No hay coincidencias: puedes registrarlo como cliente nuevo.</p>
        )}
      </div>
      <button type="button" className="btn" onClick={() => setCreating(true)}>
        ➕ Registrar cliente nuevo
      </button>
    </div>
  );
}
