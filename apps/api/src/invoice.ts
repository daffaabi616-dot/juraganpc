/**
 * Generator invoice PDF sederhana tanpa dependensi.
 * Satu halaman A4, font Helvetica. Cukup untuk struk resmi dan arsip.
 */

export interface InvoiceLine {
  name: string;
  qty: number;
  price: number;
}

export interface InvoiceData {
  code: string;
  createdAt: string;
  customer: { name: string; phone: string; email?: string; address?: string };
  items: InvoiceLine[];
  total: number;
  method: string;
  status: string;
  staffName?: string;
}

const rupiah = (n: number) => 'Rp ' + Math.round(n).toLocaleString('id-ID');

/** Ubah teks ke ASCII agar aman di font standar PDF. */
function ascii(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7e]/g, '?')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrap(text: string, max: number): string[] {
  const words = ascii(text).split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > max) {
      if (line) lines.push(line.trim());
      line = word;
    } else {
      line = `${line} ${word}`;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines.length ? lines : [''];
}

function buildContent(data: InvoiceData, storeName: string): string {
  const parts: string[] = [];
  let y = 790;
  const text = (x: number, yPos: number, size: number, value: string, bold = false) => {
    parts.push(
      `BT /${bold ? 'F2' : 'F1'} ${size} Tf ${x} ${yPos} Td (${ascii(value)}) Tj ET`,
    );
  };
  const rule = (yPos: number) => {
    parts.push(`0.5 w 0.75 0.75 0.75 RG 50 ${yPos} m 545 ${yPos} l S`);
  };

  text(50, y, 20, storeName, true);
  text(50, y - 18, 9, 'Toko komputer dan simulator rakit PC - Indonesia');
  text(420, y, 16, 'INVOICE', true);
  text(420, y - 18, 9, `No. ${data.code}`);
  text(420, y - 31, 9, new Date(data.createdAt).toLocaleString('id-ID'));
  y -= 55;
  rule(y);
  y -= 24;

  text(50, y, 10, 'DITAGIHKAN KEPADA', true);
  text(50, y - 15, 10, data.customer.name);
  let cy = y - 28;
  for (const line of wrap(data.customer.address ?? '-', 55)) {
    text(50, cy, 9, line);
    cy -= 12;
  }
  text(50, cy, 9, `Telp: ${data.customer.phone}`);
  if (data.customer.email) text(50, cy - 12, 9, `Email: ${data.customer.email}`);

  text(360, y, 10, 'STATUS', true);
  text(360, y - 15, 9, `Pembayaran: ${data.method === 'cash' ? 'Tunai' : 'Midtrans'}`);
  text(360, y - 28, 9, `Status pesanan: ${data.status}`);
  if (data.staffName) text(360, y - 41, 9, `Kasir: ${data.staffName}`);

  y = Math.min(cy, y - 70) - 10;
  rule(y);
  y -= 18;

  text(50, y, 9, 'ITEM', true);
  text(350, y, 9, 'QTY', true);
  text(400, y, 9, 'HARGA', true);
  text(480, y, 9, 'JUMLAH', true);
  y -= 6;
  rule(y);
  y -= 16;

  for (const item of data.items) {
    const lines = wrap(item.name, 45);
    text(50, y, 9, lines[0]);
    for (let i = 1; i < lines.length; i++) {
      y -= 11;
      text(50, y, 9, lines[i]);
    }
    text(350, y, 9, String(item.qty));
    text(400, y, 9, rupiah(item.price));
    text(480, y, 9, rupiah(item.price * item.qty));
    y -= 17;
    if (y < 160) {
      text(50, y, 9, '... daftar item dipotong karena halaman penuh');
      break;
    }
  }

  rule(y);
  y -= 22;
  text(380, y, 12, 'TOTAL', true);
  text(470, y, 12, rupiah(data.total), true);
  y -= 40;
  text(50, y, 9, 'Barang sudah dicek saat serah terima. Simpan invoice ini sebagai bukti pembelian.');
  text(50, 80, 8, `${storeName} - invoice dibuat otomatis oleh sistem JuraganPC.`);
  text(50, 66, 8, `Kode verifikasi: ${data.code}-${data.total}`);

  return parts.join('\n');
}

function pdfFromContent(content: string): Buffer {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    `<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefStart = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(pdf, 'latin1');
}

export function createInvoicePdf(data: InvoiceData, storeName = 'JuraganPC'): Buffer {
  return pdfFromContent(buildContent(data, storeName));
}

/** PDF tabel sederhana untuk laporan penjualan. */
export function createTablePdf(
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number)[][],
): Buffer {
  const parts: string[] = [];
  let y = 790;
  const text = (x: number, yPos: number, size: number, value: string, bold = false) => {
    parts.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${x} ${yPos} Td (${ascii(value)}) Tj ET`);
  };
  text(50, y, 18, title, true);
  text(50, y - 16, 9, subtitle);
  y -= 40;
  parts.push(`0.5 w 0.75 0.75 0.75 RG 50 ${y} m 545 ${y} l S`);
  y -= 18;
  const columnX = headers.map((_, index) => 50 + index * (495 / Math.max(1, headers.length)));
  headers.forEach((header, index) => text(columnX[index], y, 8, header, true));
  y -= 5;
  parts.push(`0.5 w 0.85 0.85 0.85 RG 50 ${y} m 545 ${y} l S`);
  y -= 14;
  for (const row of rows.slice(0, 34)) {
    row.forEach((value, index) => {
      text(columnX[index], y, 8, String(value).slice(0, 30));
    });
    y -= 14;
    if (y < 80) break;
  }
  if (rows.length > 34) text(50, 75, 8, `... ${rows.length - 34} baris lainnya tidak dimuat.`);
  text(50, 58, 8, `Dibuat ${new Date().toLocaleString('id-ID')} oleh JuraganPC`);
  return pdfFromContent(parts.join('\n'));
}
