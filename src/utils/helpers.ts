// ============================================================
// Utility / helper functions
// ============================================================

// --- Date formatting ---
export function formatDateYYYYMMDD(value: string | null | undefined): string {
  if (!value) return '–';
  const date = new Date(value);
  if (!Number.isNaN(date.valueOf())) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  const s = value.toString();
  const datePart = s.includes('T') ? s.split('T')[0] : s.split(' ')[0];
  return datePart || s;
}

export function formatDateLt(raw: string | null | undefined): string {
  if (!raw) return '';
  const date = new Date(raw);
  if (!Number.isNaN(date.valueOf())) {
    return date.toLocaleDateString('lt-LT');
  }
  return raw;
}

export function formatDateLithuanian(date: string | Date | null | undefined): string {
  if (!date) return '–';
  const d = new Date(date);
  return d.toLocaleDateString('lt-LT', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

export function getTodayISO(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateSafe(value: string | null | undefined): number {
  if (!value) return NaN;
  const t = Date.parse(value);
  return isNaN(t) ? NaN : t;
}

// --- Validation ---
export function validatePhoneNumber(phoneNumber: string): { isValid: boolean; message: string } {
  if (!phoneNumber) return { isValid: true, message: '' };
  const cleaned = phoneNumber.replace(/[^\d+]/g, '');
  if (!cleaned.startsWith('+370')) {
    return { isValid: false, message: 'Telefono numeris turi prasidėti +370' };
  }
  if (cleaned.length !== 12) {
    return { isValid: false, message: 'Telefono numeris turi būti +370 + 8 skaičių' };
  }
  const numberPart = cleaned.substring(4);
  if (!/^\d{8}$/.test(numberPart)) {
    return { isValid: false, message: 'Po +370 turi būti tik skaičiai' };
  }
  return { isValid: true, message: '' };
}

export function validatePostalCode(postalCode: string): { isValid: boolean; message: string } {
  if (!postalCode) return { isValid: true, message: '' };
  const cleaned = postalCode.replace(/\D/g, '');
  if (cleaned.length !== 5) {
    return { isValid: false, message: 'Pašto kodas turi būti 5 skaičiai' };
  }
  if (!/^\d{5}$/.test(cleaned)) {
    return { isValid: false, message: 'Pašto kodas turi būti tik skaičiai' };
  }
  return { isValid: true, message: '' };
}

export function tokenHasInvalidChars(value: string | null | undefined): boolean {
  if (!value) return false;
  for (const ch of value) {
    const cp = ch.codePointAt(0);
    if (cp !== undefined && cp > 255) return true;
  }
  return false;
}

// --- Sample number ---
export function formatSampleNumber(sequence: number, year: number): string {
  const padded = String(sequence).padStart(3, '0');
  return `BJ ${String(year).padStart(2, '0')} ${padded}`;
}

// --- File download helper ---
export function downloadBlob(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}

// --- Address helpers ---
export function formatSupplierAddress(address: unknown): string {
  if (!address || typeof address !== 'object') return '';
  const a = address as Record<string, string | undefined>;
  const parts = [a.street, a.building || a.building_number, a.city, a.postal_code].filter(Boolean);
  return parts.join(', ');
}

// --- Lithuanian months ---
export const LITHUANIAN_MONTHS = [
  'Sausis', 'Vasaris', 'Kovas', 'Balandis', 'Gegužė', 'Birželis',
  'Liepa', 'Rugpjūtis', 'Rugsėjis', 'Spalis', 'Lapkritis', 'Gruodis',
];

// --- Check if a value has actual data ---
export function checkValue(val: unknown): boolean {
  if (val === undefined || val === null || val === '') return false;
  const num = parseFloat(String(val));
  return !isNaN(num) && num > 0;
}
