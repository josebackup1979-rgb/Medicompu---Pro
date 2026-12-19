import { useEffect, useState } from 'react';
import { canShareFiles, downloadBlob, shareFile, type PdfFile } from '../lib/pdf';
import { mailtoUrl, whatsappUrl } from '../lib/validators';

interface Props {
  /** Genera el PDF. Se vuelve a generar cuando cambia `version`. */
  build: () => Promise<PdfFile>;
  version: string;
  title: string;
  text: string;
  /** Destinatario sugerido (cliente). Si falta, WhatsApp/correo abren sin destinatario. */
  phone?: string;
  email?: string;
}

/**
 * Botones para descargar y compartir un informe en PDF.
 * - "Compartir": menú nativo del celular con el PDF adjunto (WhatsApp, Gmail, etc.).
 * - "WhatsApp" / "Correo": abren el mensaje ya redactado; si el dispositivo no puede adjuntar,
 *   el PDF se descarga para adjuntarlo en el chat o el correo.
 */
export default function ReportActions({ build, version, title, text, phone, email }: Props) {
  const [file, setFile] = useState<PdfFile | null>(null);
  const [busy, setBusy] = useState(true);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const nativeShare = canShareFiles();

  // El PDF se prepara de antemano para que "Compartir" responda al toque (requisito de iOS/Android).
  useEffect(() => {
    let alive = true;
    setBusy(true);
    setError(null);
    build()
      .then((f) => alive && setFile(f))
      .catch(() => alive && setError('No se pudo generar el PDF.'))
      .finally(() => alive && setBusy(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);

  const download = () => {
    if (!file) return;
    downloadBlob(file);
    setNote(`PDF descargado: ${file.filename}`);
  };

  const share = async () => {
    if (!file) return;
    const r = await shareFile(file, title, text);
    if (r === 'shared') setNote('Informe compartido.');
    else if (r === 'unsupported') {
      downloadBlob(file);
      setNote('Este dispositivo no permite compartir archivos directamente. Se descargó el PDF para que lo adjuntes.');
    }
  };

  const viaWhatsApp = () => {
    if (!file) return;
    const url = phone ? whatsappUrl(phone, text) : `https://wa.me/?text=${encodeURIComponent(text)}`;
    if (!url) return setNote('El celular del cliente no es válido.');
    downloadBlob(file);
    window.open(url, '_blank', 'noopener');
    setNote('Se abrió WhatsApp con el mensaje y se descargó el PDF: adjúntalo en el chat (📎).');
  };

  const viaEmail = () => {
    if (!file) return;
    downloadBlob(file);
    window.location.href = mailtoUrl(email ?? '', title, text);
    setNote('Se abrió tu correo con el mensaje y se descargó el PDF: adjúntalo antes de enviar.');
  };

  return (
    <div>
      <div className="btn-row">
        <button type="button" className="btn" onClick={download} disabled={!file || busy}>
          {busy ? 'Preparando PDF…' : '📄 Descargar PDF'}
        </button>
        {nativeShare && (
          <button type="button" className="btn primary" onClick={share} disabled={!file || busy}>
            📤 Compartir
          </button>
        )}
        <button type="button" className="btn success" onClick={viaWhatsApp} disabled={!file || busy}>
          💬 WhatsApp
        </button>
        <button type="button" className="btn" onClick={viaEmail} disabled={!file || busy}>
          ✉️ Correo
        </button>
      </div>
      {note && <p className="hint" role="status" style={{ marginTop: '.5rem' }}>{note}</p>}
      {error && <div className="error" role="alert">{error}</div>}
    </div>
  );
}
