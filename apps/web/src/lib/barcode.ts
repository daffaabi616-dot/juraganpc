/**
 * Barcode EAN-13 deterministik per SKU.
 * Kode dibuat dari id komponen, jadi selalu sama untuk SKU yang sama
 * dan tidak perlu kolom tambahan di database.
 */
export function barcodeFor(id: string): string {
  let hash = 7;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % 1_000_000_000;
  }
  const base = `899${String(hash).padStart(9, '0')}`.slice(0, 12);
  return `${base}${checkDigit(base)}`;
}

function checkDigit(base12: string): number {
  let sum = 0;
  for (let i = 0; i < base12.length; i += 1) {
    sum += Number(base12[i]) * (i % 2 === 0 ? 1 : 3);
  }
  return (10 - (sum % 10)) % 10;
}

export function isBarcode(input: string): boolean {
  return /^\d{13}$/.test(input.trim());
}
