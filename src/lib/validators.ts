import type { DocType } from './types';

export const onlyDigits = (s: string) => s.replace(/\D/g, '');

export const isDNI = (s: string) => /^\d{8}$/.test(s);
export const isRUC = (s: string) => /^\d{11}$/.test(s);

export function validateDoc(type: DocType, number: string): string | null {
  if (type === 'DNI') return isDNI(number) ? null : 'El DNI debe tener 8 dígitos.';
  return isRUC(number) ? null : 'El RUC debe tener 11 dígitos.';
}

/** Devuelve el celular peruano de 9 dígitos (sin prefijo país) o null si no es válido. */
export function normalizePhone(raw: string): string | null {
  let d = onlyDigits(raw);
  if (d.length === 11 && d.startsWith('51')) d = d.slice(2);
  return /^9\d{8}$/.test(d) ? d : null;
}

export function isValidEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
}

export function whatsappUrl(phone: string, text: string): string | null {
  const p = normalizePhone(phone);
  return p ? `https://wa.me/51${p}?text=${encodeURIComponent(text)}` : null;
}

export function mailtoUrl(email: string, subject: string, body: string): string {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
