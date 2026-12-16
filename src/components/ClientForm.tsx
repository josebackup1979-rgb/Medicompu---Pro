import { useState, type FormEvent } from 'react';
import { useData, type ClientInput } from '../lib/store';
import type { Client, DocType } from '../lib/types';
import { onlyDigits } from '../lib/validators';

interface Props {
  initial?: Client;
  defaultDoc?: string;
  submitLabel?: string;
  onSaved: (c: Client) => void;
  onCancel?: () => void;
}

export default function ClientForm({ initial, defaultDoc = '', submitLabel = 'Guardar cliente', onSaved, onCancel }: Props) {
  const { addClient, updateClient } = useData();
  const [docType, setDocType] = useState<DocType>(
    initial?.docType ?? (onlyDigits(defaultDoc).length === 11 ? 'RUC' : 'DNI'),
  );
  const [docNumber, setDocNumber] = useState(initial?.docNumber ?? onlyDigits(defaultDoc));
  const [name, setName] = useState(initial?.name ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const input: ClientInput = { docType, docNumber, name, phone, email };
    try {
      const saved = initial ? updateClient(initial.id, input) : addClient(input);
      setError(null);
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
    }
  };

  const max = docType === 'DNI' ? 8 : 11;

  return (
    <form onSubmit={submit} noValidate>
      <div className="form-grid">
        <label className="field">
          Tipo de documento
          <select
            value={docType}
            onChange={(e) => {
              setDocType(e.target.value as DocType);
              setDocNumber((d) => d.slice(0, e.target.value === 'DNI' ? 8 : 11));
            }}
          >
            <option value="DNI">DNI (persona natural)</option>
            <option value="RUC">RUC (empresa / negocio)</option>
          </select>
        </label>
        <label className="field">
          {docType} ({max} dígitos)
          <input
            inputMode="numeric"
            value={docNumber}
            maxLength={max}
            onChange={(e) => setDocNumber(onlyDigits(e.target.value).slice(0, max))}
            placeholder={docType === 'DNI' ? '12345678' : '20123456789'}
            autoFocus={!initial}
          />
        </label>
        <label className="field full">
          {docType === 'DNI' ? 'Nombre completo' : 'Razón social'}
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        </label>
        <label className="field">
          Celular / WhatsApp
          <input inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="987654321" />
        </label>
        <label className="field">
          Correo electrónico (opcional)
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="cliente@correo.com" />
        </label>
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      <div className="btn-row" style={{ marginTop: '.75rem' }}>
        <button type="submit" className="btn primary">{submitLabel}</button>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
