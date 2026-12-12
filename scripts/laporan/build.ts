// Susun laporan manajemen proyek JuraganPC (.docx) dari teks, tabel, dan gambar
// yang sudah dibuat (ERD, transformasi LRS, LRS, UML, wireframe).
// Jalankan: bun scripts/laporan/images.ts && bun scripts/laporan/build.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  Packer,
  PageNumber,
  PageOrientation,
  Paragraph,
  SectionType,
  ShadingType,
  SimpleField,
  Table,
  TableCell,
  TableOfContents,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';

const ROOT = new URL('../..', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const IMG = join(ROOT, 'docs/laporan/img');
const OUT = join(ROOT, 'docs/laporan/Laporan_Manajemen_Proyek_JuraganPC.docx');

const PORTRAIT_W = 11906;
const PORTRAIT_H = 16838;
const LAND_W = 16838;
const LAND_H = 11906;
const MARGIN = { top: 1417, right: 1134, bottom: 1417, left: 1701 };

const FONT = 'Times New Roman';
const BODY = 24;
const SMALL = 20;

type Block = Paragraph | Table;

/* ------------------------------ pembantu ------------------------------ */

function p(text: string, opts: { align?: AlignmentType; bold?: boolean; italic?: boolean; size?: number; indent?: boolean; after?: number; before?: number } = {}) {
  return new Paragraph({
    alignment: opts.align ?? AlignmentType.JUSTIFIED,
    spacing: { line: 360, after: opts.after ?? 120, before: opts.before ?? 0 },
    indent: opts.indent ? { firstLine: 567 } : undefined,
    children: [new TextRun({ text, bold: opts.bold, italics: opts.italic, size: opts.size ?? BODY, font: FONT })],
  });
}

function lead(text: string) {
  return new Paragraph({
    spacing: { line: 360, after: 60 },
    children: [new TextRun({ text, bold: true, size: BODY, font: FONT })],
  });
}

function bullet(text: string, level = 0) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { line: 360, after: 60 },
    numbering: { reference: 'poin', level },
    children: [new TextRun({ text, size: BODY, font: FONT })],
  });
}

function h1(text: string, opts: { pageBreak?: boolean } = {}) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore: opts.pageBreak ?? false,
    alignment: AlignmentType.CENTER,
    spacing: { before: 240, after: 360 },
    children: [new TextRun({ text, bold: true, size: 32, font: FONT })],
  });
}

function h2(text: string) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 320, after: 160 },
    children: [new TextRun({ text, bold: true, size: 28, font: FONT })],
  });
}

function h3(text: string) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 240, after: 120 },
    children: [new TextRun({ text, bold: true, size: 26, font: FONT })],
  });
}

function cell(text: string, o: { bold?: boolean; head?: boolean; width?: number; align?: AlignmentType } = {}) {
  return new TableCell({
    width: o.width ? { size: o.width, type: WidthType.PERCENTAGE } : undefined,
    shading: o.head ? { type: ShadingType.CLEAR, fill: 'D9E2F3' } : undefined,
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 60, bottom: 60, left: 90, right: 90 },
    children: [
      new Paragraph({
        alignment: o.align ?? AlignmentType.LEFT,
        spacing: { line: 240, before: 0, after: 0 },
        children: [new TextRun({ text, size: SMALL, font: FONT, bold: o.bold })],
      }),
    ],
  });
}

function table(headers: string[], rows: (string | number)[][], widths: number[], opts: { align?: AlignmentType[] } = {}) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
      left: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
      right: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: '666666' },
      insideVertical: { style: BorderStyle.SINGLE, size: 2, color: '666666' },
    },
    rows: [
      new TableRow({
        tableHeader: true,
        children: headers.map((t, i) => cell(t, { head: true, bold: true, width: widths[i], align: AlignmentType.CENTER })),
      }),
      ...rows.map(
        (r) =>
          new TableRow({
            children: r.map((t, i) => cell(String(t), { width: widths[i], align: opts.align?.[i] })),
          }),
      ),
    ],
  });
}

let figNo = 0;
let tblNo = 0;

function caption(label: 'Gambar' | 'Tabel', chapter: 2 | 3 | 4, text: string) {
  const n = label === 'Gambar' ? ++figNo : ++tblNo;
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 100, after: 240 },
    children: [
      new TextRun({ text: `${label} ${chapter}.`, size: SMALL, font: FONT }),
      new TextRun({
        children: [new SimpleField(`SEQ ${label} \\* ARABIC \\s 1`, String(n))],
        size: SMALL,
        font: FONT,
      }),
      new TextRun({ text: ` ${text}`, size: SMALL, font: FONT }),
    ],
  });
}

function image(name: string, maxW: number, maxH: number, ext: 'png' | 'jpg' = 'png') {
  const data = readFileSync(join(IMG, `${name}.${ext}`));
  const dims = imageSize[name] ?? { w: 1000, h: 700 };
  const scale = Math.min(maxW / dims.w, maxH / dims.h);
  return new ImageRun({
    type: ext,
    data,
    transformation: { width: Math.round(dims.w * scale), height: Math.round(dims.h * scale) },
  });
}

const imageSize: Record<string, { w: number; h: number }> = {};
for (const line of readFileSync(join(IMG, 'sizes.txt'), 'utf8').split('\n')) {
  const m = line.match(/^(\S+) (\d+) (\d+)$/);
  if (m) imageSize[m[1]] = { w: Number(m[2]), h: Number(m[3]) };
}

/* ------------------------------ isi ------------------------------ */

const sections: any[] = [];
let cur: Block[] = [];

const header = new Header({
  children: [
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: '999999' } },
      children: [new TextRun({ text: 'Laporan Manajemen Proyek Perangkat Lunak — JuraganPC', size: 18, font: FONT, italics: true })],
    }),
  ],
});

const footer = new Footer({
  children: [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, font: FONT })],
    }),
  ],
});

function flush() {
  if (!cur.length) return;
  sections.push({
    properties: { type: SectionType.NEXT_PAGE, page: { size: { width: PORTRAIT_W, height: PORTRAIT_H, orientation: PageOrientation.PORTRAIT }, margin: MARGIN } },
    headers: { default: header },
    footers: { default: footer },
    children: cur,
  });
  cur = [];
}

function landscapeFig(name: string, cap: string, maxW = 900, maxH = 470, chapter: 3 | 4 = 3) {
  flush();
  sections.push({
    properties: { type: SectionType.NEXT_PAGE, page: { size: { width: LAND_W, height: LAND_H, orientation: PageOrientation.LANDSCAPE }, margin: MARGIN } },
    headers: { default: header },
    footers: { default: footer },
    children: [
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 }, children: [image(name, maxW, maxH)] }),
      caption('Gambar', chapter, cap),
    ],
  });
}

function portraitFig(name: string, cap: string, maxW = 600, maxH = 660, ext: 'png' | 'jpg' = 'png', chapter: 3 | 4 = 3) {
  cur.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 160, after: 40 }, children: [image(name, maxW, maxH, ext)] }));
  cur.push(caption('Gambar', chapter, cap));
}

/* ------------------------------ sampul ------------------------------ */

cur.push(new Paragraph({ spacing: { before: 1600 }, children: [] }));
cur.push(
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 200 },
    children: [new TextRun({ text: 'LAPORAN MANAJEMEN PROYEK PERANGKAT LUNAK', bold: true, size: 32, font: FONT })],
  }),
);
cur.push(
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 600 },
    children: [
      new TextRun({ text: 'RANCANG BANGUN SISTEM INFORMASI PENJUALAN DAN SIMULASI RAKIT PC BERBASIS WEB PADA JURAGANPC', bold: true, size: 36, font: FONT }),
    ],
  }),
);
for (const t of [
  'Disusun Untuk Memenuhi Mata Kuliah:',
  'MANAJEMEN PROYEK PERANGKAT LUNAK',
  'Dosen Pengampu: [Nama Dosen]',
]) {
  cur.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 100 }, children: [new TextRun({ text: t, size: BODY, font: FONT })] }));
}
cur.push(new Paragraph({ spacing: { before: 600 }, children: [] }));
cur.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [new TextRun({ text: 'Disusun Oleh:', size: BODY, font: FONT })] }));
for (const t of ['Nama Lengkap : [Nama Lengkap]', 'NIM : [NIM]', 'Kelas : [Kelas]']) {
  cur.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 }, children: [new TextRun({ text: t, size: BODY, font: FONT })] }));
}
cur.push(new Paragraph({ spacing: { before: 800 }, children: [] }));
for (const t of ['PROGRAM STUDI SISTEM INFORMASI', 'FAKULTAS ILMU KOMPUTER', 'UNIVERSITAS [NAMA UNIVERSITAS]', '2026']) {
  cur.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [new TextRun({ text: t, bold: true, size: BODY, font: FONT })] }));
}
flush();

/* ------------------------------ daftar isi ------------------------------ */

cur.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 300 }, children: [new TextRun({ text: 'DAFTAR ISI', bold: true, size: 32, font: FONT })] }));
cur.push(new TableOfContents('', { hyperlink: true, headingStyleRange: '1-3' }));
cur.push(
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 200 },
    children: [new TextRun({ text: '(Klik kanan pada daftar ini, lalu pilih Perbarui Bidang untuk menampilkan nomor halaman.)', size: 18, italics: true, font: FONT })],
  }),
);
flush();

cur.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 300 }, children: [new TextRun({ text: 'DAFTAR GAMBAR', bold: true, size: 32, font: FONT })] }));
cur.push(new TableOfContents('', { hyperlink: true, captionLabelIncludingNumbers: 'Gambar' }));
cur.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 200 }, children: [new TextRun({ text: '(Klik kanan, pilih Perbarui Bidang.)', size: 18, italics: true, font: FONT })] }));
flush();

cur.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 300 }, children: [new TextRun({ text: 'DAFTAR TABEL', bold: true, size: 32, font: FONT })] }));
cur.push(new TableOfContents('', { hyperlink: true, captionLabelIncludingNumbers: 'Tabel' }));
cur.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 200 }, children: [new TextRun({ text: '(Klik kanan, pilih Perbarui Bidang.)', size: 18, italics: true, font: FONT })] }));
flush();

/* ------------------------------ BAB I ------------------------------ */

cur.push(h1('BAB I', { pageBreak: true }));
cur.push(h1('PENDAHULUAN'));
h1(''); // placeholder agar penomoran BAB tetap rapi
cur.pop();

cur.push(h2('1.1 Latar Belakang'));
cur.push(
  p(
    'Perkembangan teknologi informasi mengubah cara toko komputer menjual produk dan berinteraksi dengan pelanggan. Pelanggan kini membandingkan harga, membaca spesifikasi, dan meminta rekomendasi rakitan melalui internet sebelum membeli. Di sisi lain, perakitan PC adalah pekerjaan yang menuntut ketelitian karena setiap komponen memiliki aturan kecocokan: soket CPU harus sama dengan motherboard, tipe memori DDR4 atau DDR5 harus sesuai slot, daya PSU harus mencukupi kebutuhan seluruh komponen, dan ukuran casing harus memuat kartu grafis serta pendingin.',
  ),
);
cur.push(
  p(
    'JuraganPC adalah toko komputer yang menjual komponen dan PC rakitan untuk pasar Indonesia. Katalog toko berisi 316 komponen dari 78 merek dalam 18 kategori, mulai dari prosesor, kartu grafis, motherboard, memori, penyimpanan, pendingin, casing, hingga periferal. Data harga disusun untuk pasar tahun 2026 dan disimpan sebagai data demo, sehingga sistem dapat diuji tanpa bergantung pada feed harga vendor.',
  ),
);
cur.push(
  p(
    'Proses penjualan manual menimbulkan beberapa masalah. Staf harus menghitung total dan memeriksa kecocokan komponen secara manual, stok antar gudang tidak selalu tercatat rapi, status pembayaran tidak terpantau langsung, dan pemilik toko sulit memperoleh laporan penjualan terkini. Pelanggan juga tidak memiliki alat bantu untuk menyusun rakitan sendiri, menghitung kebutuhan daya, atau memesan langsung dari hasil rakitan tersebut.',
  ),
);
cur.push(
  p(
    'Berdasarkan keadaan itu, dikembangkan JuraganPC sebagai aplikasi web yang menyatukan toko online, simulator rakit PC, kasir titik penjualan (POS), pengelolaan inventaris multi gudang, pemrosesan pesanan, dan laporan penjualan. Aplikasi memakai tiga peran pengguna, yaitu customer, staff, dan owner. Aplikasi juga terhubung dengan layanan luar: Midtrans untuk pembayaran, Resend untuk email, Supabase untuk penyimpanan data, dan Google untuk login.',
  ),
);

cur.push(h2('1.2 Identifikasi Masalah'));
cur.push(p('Dari latar belakang di atas, masalah yang dapat diidentifikasi adalah sebagai berikut.'));
for (const t of [
  'Pemeriksaan kecocokan komponen dilakukan manual sehingga rawan kesalahan dan memakan waktu, terutama saat pelanggan ingin mengubah beberapa komponen sekaligus.',
  'Belum ada alat bantu bagi pelanggan untuk menyusun rakitan, melihat total harga secara langsung, dan melanjutkan hasil rakitan menjadi pesanan.',
  'Data stok tersebar di beberapa gudang dan tidak memiliki pencatatan perpindahan yang dapat ditelusuri, sehingga ketersediaan barang sulit dipastikan.',
  'Status pembayaran dan status pesanan tidak terpantau secara terpusat; staf harus memeriksa satu per satu dan pelanggan harus bertanya melalui pesan pribadi.',
  'Pemilik toko tidak memiliki laporan penjualan, laba kotor, dan kinerja staf yang dapat diakses kapan saja tanpa menyusun rekap manual.',
  'Proses keamanan akun, seperti verifikasi email, pembatasan peran, dan autentikasi dua faktor, belum tersedia pada pencatatan manual.',
]) cur.push(bullet(t));

cur.push(h2('1.3 Rumusan Masalah'));
cur.push(p('Berdasarkan identifikasi masalah, rumusan masalah pada proyek ini adalah sebagai berikut.'));
for (const t of [
  'Bagaimana merancang aplikasi web yang dapat memeriksa kecocokan komponen PC secara otomatis dan menampilkan total harga rakitan secara langsung?',
  'Bagaimana mengintegrasikan katalog, keranjang, checkout, dan pembayaran Midtrans sehingga pesanan berubah status menjadi dibayar tanpa pencatatan manual?',
  'Bagaimana menyediakan pengelolaan stok multi gudang, pemrosesan pesanan, kasir POS, dan laporan penjualan dalam satu sistem dengan pembatasan peran yang jelas?',
]) cur.push(bullet(t));

cur.push(h2('1.4 Batasan Masalah'));
cur.push(p('Agar pembahasan terarah, proyek ini dibatasi sebagai berikut.'));
for (const t of [
  'Sistem berbasis web dan dijalankan pada peramban modern; tidak mencakup aplikasi ponsel khusus toko.',
  'Harga komponen adalah data demo pasar Indonesia 2026, bukan feed harga langsung dari distributor.',
  'Terdapat tiga peran pengguna: customer, staff, dan owner. Peran di luar itu tidak dibahas.',
  'Pembayaran memakai Midtrans Sandbox, sehingga kartu uji dipakai dan dana tidak berpindah nyata.',
  'Pengujian dilakukan pada lingkungan lokal dan terbatas pada fungsi utama; pengujian beban dan audit keamanan menyeluruh tidak termasuk.',
]) cur.push(bullet(t));

cur.push(h2('1.5 Tujuan dan Manfaat Proyek'));
cur.push(h3('1.5.1 Tujuan Proyek'));
for (const t of [
  'Menghasilkan aplikasi web JuraganPC yang menyatukan katalog, simulator rakit, checkout, pembayaran, POS, inventaris, dan laporan dalam satu sistem.',
  'Menyediakan pemeriksaan kecocokan komponen otomatis serta perhitungan total harga dan kebutuhan daya secara langsung.',
  'Menerapkan perencanaan proyek perangkat lunak yang terstruktur, mulai dari lingkup, jadwal, risiko, anggaran, hingga pengujian.',
]) cur.push(bullet(t));
cur.push(h3('1.5.2 Manfaat Proyek'));
cur.push(
  p(
    'Manfaat Bagi Toko. JuraganPC membantu staf melayani pesanan lebih cepat, menjaga ketepatan stok, dan memantau pembayaran. Pemilik toko memperoleh laporan penjualan dan laba kotor tanpa menyusun rekap manual.',
  ),
);
cur.push(
  p(
    'Manfaat Bagi Pelanggan. Pelanggan dapat menyusun rakitan, melihat peringatan ketidakcocokan komponen, menyimpan rakitan, dan membayar pesanan secara daring dengan status yang dapat dipantau.',
  ),
);
cur.push(
  p(
    'Manfaat Bagi Mahasiswa. Proyek ini menjadi sarana menerapkan ilmu manajemen proyek dan rekayasa perangkat lunak, mulai dari analisis kebutuhan, perancangan basis data, perancangan UML, hingga pengujian.',
  ),
);

/* ------------------------------ BAB II ------------------------------ */

cur.push(h1('BAB II', { pageBreak: true }));
cur.push(h1('WORK BREAKDOWN STRUCTURE (WBS)'));

cur.push(h2('2.1 Project Charter dan Identitas Proyek'));
cur.push(p('Project charter menjadi dasar pelaksanaan proyek. Dokumen ini menetapkan ruang lingkup, pelaksana, sasaran, dan kewenangan pengambilan keputusan.'));
for (const t of [
  'Nama proyek: Sistem Informasi Penjualan dan Simulasi Rakit PC Berbasis Web pada JuraganPC.',
  'Kode proyek: JPC-2026-01.',
  'Pemilik produk: Pemilik Toko JuraganPC (owner).',
  'Manajer proyek: [Nama Manajer Proyek].',
  'Pelaksana: tim pengembang yang terdiri atas analis, pengembang web, dan penguji.',
  'Tanggal mulai: 14 September 2026. Tanggal selesai: 12 Desember 2026.',
  'Sasaran: aplikasi web siap pakai dengan 249 fitur terdaftar yang mencakup toko, simulator rakit, panel staff, dan panel owner.',
  'Kewenangan: manajer proyek menentukan prioritas pekerjaan; owner menyetujui perubahan lingkup dan penerimaan hasil.',
]) cur.push(bullet(t));

cur.push(h2('2.2 Gambaran Umum dan Ruang Lingkup Proyek'));
cur.push(p('Proyek menghasilkan satu aplikasi web dengan dua antarmuka: toko untuk customer dan panel admin untuk staff serta owner. Keduanya memakai satu REST API dan satu basis data.'));
cur.push(h3('2.2.1 Ruang Lingkup Pekerjaan (In-Scope)'));
for (const t of [
  'Katalog komponen dengan pencarian, filter kategori, filter merek, filter harga, pengurutan, pagination, detail produk, dan perbandingan.',
  'Simulator rakit PC dengan pemeriksaan soket CPU, tipe memori, ukuran casing, soket pendingin, dan kebutuhan daya PSU.',
  'Akun pelanggan: login Google, login demo, verifikasi OTP email, profil, alamat, rakitan tersimpan, riwayat pesanan, dan invoice PDF.',
  'Checkout dan pembayaran: keranjang, ongkir otomatis, kupon, tunai, Midtrans Snap, QRIS, dan virtual account.',
  'POS kasir: pencarian produk, keranjang, pembayaran tunai dan Midtrans, split payment, struk, barcode, dan transaksi ditahan.',
  'Inventaris multi gudang: stok per gudang, transfer stok, supplier, purchase order, opname, dan barcode.',
  'Pesanan: daftar, detail, ubah status, timeline, pembatalan, refund, retur, pengiriman, dan ekspor CSV.',
  'Laporan: omzet, jumlah transaksi, produk terjual, laba kotor dari HPP, laporan per staff dan kategori, ekspor PDF dan Excel.',
  'Keamanan: sesi HMAC, cookie HttpOnly, pembatasan peran, proteksi CSRF, rate limit OTP, scrypt, audit log, dan 2FA TOTP.',
]) cur.push(bullet(t));
cur.push(h3('2.2.2 Di Luar Ruang Lingkup Pekerjaan (Out-of-Scope)'));
for (const t of ['Aplikasi Android atau iOS khusus.', 'Integrasi langsung ke sistem akuntansi dan penggajian.', 'Feed harga langsung dari distributor.', 'Pengiriman massal melalui banyak ekspedisi dengan kontrak API resmi.', 'Audit keamanan pihak ketiga dan uji penetrasi.']) cur.push(bullet(t));

cur.push(h2('2.3 Spesifikasi Sumber Daya Perangkat Keras dan Perangkat Lunak'));
cur.push(h3('2.3.1 Spesifikasi Perangkat Keras (Hardware)'));
cur.push(
  table(
    ['No', 'Perangkat', 'Spesifikasi', 'Kegunaan'],
    [
      [1, 'Komputer pengembang', 'Prosesor 8 inti, RAM 16 GB, SSD 512 GB, Windows 11', 'Menulis kode, menjalankan server lokal, dan menguji aplikasi'],
      [2, 'Monitor', '24 inci, resolusi 1920 x 1080', 'Pemeriksaan tampilan dan wireframe'],
      [3, 'Server aplikasi', 'VPS 2 vCPU, RAM 4 GB, Ubuntu 24.04, Docker', 'Menjalankan web, API, dan basis data saat uji coba'],
      [4, 'Jaringan', 'Internet 30 Mbps', 'Unduh dependensi dan uji integrasi Midtrans'],
      [5, 'Perangkat uji', 'Ponsel Android dan laptop', 'Pemeriksaan tampilan responsif'],
    ],
    [6, 20, 38, 36],
    { align: [AlignmentType.CENTER] },
  ),
);
cur.push(caption('Tabel', 2, 'Spesifikasi Perangkat Keras'));

cur.push(h3('2.3.2 Spesifikasi Perangkat Lunak (Software)'));
cur.push(
  table(
    ['No', 'Perangkat Lunak', 'Versi', 'Fungsi'],
    [
      [1, 'Bun', '1.4', 'Runtime API dan pengelola paket'],
      [2, 'Next.js', '16.4.6', 'Antarmuka web, App Router, server component'],
      [3, 'React', '19.2', 'Komponen antarmuka'],
      [4, 'Tailwind CSS', '4', 'Penataan tampilan'],
      [5, 'NestJS', '12.6', 'REST API di port 4000'],
      [6, 'TypeScript', '5.9', 'Bahasa pemrograman'],
      [7, 'Supabase (Postgres)', '15', 'Penyimpanan state cloud dan katalog SQL'],
      [8, 'Midtrans Snap', 'Sandbox', 'Pembayaran kartu, QRIS, dan virtual account'],
      [9, 'Resend', 'API v1', 'Email OTP dan struk pesanan'],
      [10, 'Google OAuth', 'OIDC', 'Login pelanggan'],
      [11, 'draw.io', '24', 'Diagram ERD, transformasi, dan LRS'],
      [12, 'Enterprise Architect', '16', 'Diagram UML (XMI 2.1)'],
      [13, 'Git dan GitHub', '-', 'Kendali versi dan penyimpanan kode'],
    ],
    [6, 30, 16, 48],
    { align: [AlignmentType.CENTER, AlignmentType.LEFT, AlignmentType.CENTER] },
  ),
);
cur.push(caption('Tabel', 2, 'Spesifikasi Perangkat Lunak'));

cur.push(h2('2.4 Klien, Stakeholder, dan Pembagian Tugas'));
cur.push(p('Stakeholder proyek dan kepentingannya dijelaskan pada tabel berikut.'));
cur.push(
  table(
    ['No', 'Stakeholder', 'Peran', 'Kepentingan'],
    [
      [1, 'Pemilik toko', 'Sponsor dan pemilik produk', 'Menerima aplikasi yang menaikkan penjualan dan memudahkan pengawasan'],
      [2, 'Staf toko', 'Pengguna panel', 'Alat kerja POS, pesanan, dan inventaris yang cepat'],
      [3, 'Pelanggan', 'Pengguna toko', 'Kemudahan memilih komponen, memesan, dan membayar'],
      [4, 'Midtrans', 'Penyedia pembayaran', 'Notifikasi pembayaran yang sah dan bertanda tangan'],
      [5, 'Resend', 'Penyedia email', 'Pengiriman OTP dan struk yang andal'],
      [6, 'Supabase', 'Penyedia basis data', 'Penyimpanan data yang aman dan persisten'],
      [7, 'Tim pengembang', 'Pelaksana teknis', 'Pekerjaan selesai sesuai jadwal dan mutu'],
      [8, 'Dosen pengampu', 'Penilai akademik', 'Laporan dan hasil sesuai kaidah manajemen proyek'],
    ],
    [6, 20, 30, 44],
    { align: [AlignmentType.CENTER] },
  ),
);
cur.push(caption('Tabel', 2, 'Stakeholder Proyek'));
cur.push(p('Pembagian tugas tim: analis menyusun kebutuhan dan diagram; pengembang web membangun antarmuka Next.js dan API NestJS; penguji menyiapkan kasus uji black box dan menguji integrasi pembayaran. Manajer proyek mengatur jadwal, risiko, dan komunikasi.'));

cur.push(h2('2.5 Rincian WBS dan Deliverable Proyek'));
cur.push(p('Pekerjaan dipecah menjadi enam tahap. Setiap tahap memiliki keluaran yang dapat diperiksa.'));
cur.push(
  table(
    ['Kode', 'Tahap / Aktivitas', 'Deliverable', 'Hari'],
    [
      ['1.0', 'Inisiasi dan perencanaan', 'Project charter, WBS, jadwal, daftar risiko', '5'],
      ['1.1', 'Analisis kebutuhan', 'Daftar 249 fitur, kebutuhan non-fungsional', '6'],
      ['2.0', 'Perancangan basis data', 'ERD, transformasi ERD ke LRS, LRS, 20 tabel', '7'],
      ['3.0', 'Perancangan UML', 'Use case, activity, sequence, class diagram', '7'],
      ['4.0', 'Perancangan antarmuka', '33 wireframe halaman toko dan panel', '8'],
      ['5.0', 'Implementasi API', 'Modul auth, catalog, orders, payments, inventory, stats', '20'],
      ['5.1', 'Implementasi antarmuka web', 'Halaman toko, akun, checkout, panel staff/owner', '22'],
      ['5.2', 'Integrasi layanan luar', 'Midtrans, Resend, Supabase, Google OAuth', '8'],
      ['6.0', 'Pengujian', 'Kasus uji black box, uji integrasi pembayaran', '10'],
      ['7.0', 'Dokumentasi dan serah terima', 'README, DEPLOY.md, LAPORAN.md, laporan proyek', '6'],
    ],
    [10, 40, 40, 10],
    { align: [AlignmentType.CENTER, AlignmentType.LEFT, AlignmentType.LEFT, AlignmentType.CENTER] },
  ),
);
cur.push(caption('Tabel', 2, 'Rincian Work Breakdown Structure'));

cur.push(h2('2.6 Jadwal Pelaksanaan dan Monitoring Progres Proyek'));
cur.push(p('Proyek berjalan 13 minggu. Progres dipantau setiap akhir minggu dengan membandingkan pekerjaan selesai terhadap rencana.'));
cur.push(
  table(
    ['Minggu', 'Tanggal', 'Pekerjaan Utama', 'Progres'],
    [
      ['1', '14–19 Sep 2026', 'Inisiasi, project charter, WBS', '100%'],
      ['2–3', '21 Sep–3 Okt 2026', 'Analisis kebutuhan dan katalog komponen', '100%'],
      ['4–5', '5–17 Okt 2026', 'Perancangan basis data dan UML', '100%'],
      ['6', '19–24 Okt 2026', 'Wireframe antarmuka', '100%'],
      ['7–9', '26 Okt–14 Nov 2026', 'Implementasi API dan modul toko', '100%'],
      ['10–11', '16–28 Nov 2026', 'Panel staff, owner, POS, laporan', '100%'],
      ['12', '30 Nov–5 Des 2026', 'Integrasi Midtrans, Resend, Supabase, Google', '100%'],
      ['13', '7–12 Des 2026', 'Pengujian, perbaikan, dokumentasi', '100%'],
    ],
    [8, 22, 55, 15],
    { align: [AlignmentType.CENTER, AlignmentType.LEFT, AlignmentType.LEFT, AlignmentType.CENTER] },
  ),
);
cur.push(caption('Tabel', 2, 'Jadwal Pelaksanaan Proyek'));

cur.push(h2('2.7 Manajemen Komunikasi dan Pengelolaan Risiko'));
cur.push(p('Komunikasi berjalan melalui pertemuan harian singkat, tinjauan mingguan, dan demo dua minggu sekali. Hasil keputusan dicatat di repositori.'));
cur.push(
  table(
    ['Kegiatan', 'Peserta', 'Frekuensi', 'Keluaran'],
    [
      ['Daily stand-up', 'Tim pengembang', 'Harian', 'Rencana dan hambatan hari itu'],
      ['Tinjauan mingguan', 'Manajer proyek, tim', 'Mingguan', 'Progres, risiko baru, prioritas'],
      ['Demo ke owner', 'Owner, tim', 'Dua mingguan', 'Masukan fitur'],
      ['Uji penerimaan', 'Owner, penguji', 'Akhir proyek', 'Berita acara penerimaan'],
    ],
    [25, 30, 15, 30],
  ),
);
cur.push(caption('Tabel', 2, 'Rencana Komunikasi'));
cur.push(
  table(
    ['No', 'Risiko', 'Dampak', 'Mitigasi'],
    [
      [1, 'Perubahan harga komponen', 'Data katalog cepat usang', 'Harga disimpan terpusat dan dapat diubah di inventaris'],
      [2, 'Kunci Midtrans salah atau tertukar', 'Pembayaran gagal', 'Pemeriksa kunci otomatis dan uji sandbox sebelum rilis'],
      [3, 'Webhook tidak sampai ke server lokal', 'Status pesanan tidak berubah', 'Uji notifikasi bertanda tangan dan sediakan mode simulasi'],
      [4, 'Data hilang saat server restart', 'Pesanan dan stok hilang', 'Supabase atau volume Docker untuk penyimpanan tetap'],
      [5, 'Keterlambatan integrasi email', 'OTP tidak terkirim', 'Domain pengirim diverifikasi lebih awal; OTP tampil di log saat mode demo'],
      [6, 'Kesalahan perhitungan stok', 'Stok tidak sesuai fisik', 'Transfer gudang tercatat, opname stok, dan audit log'],
      [7, 'Beban kerja tim tidak seimbang', 'Jadwal mundur', 'Papan tugas mingguan dan pembagian modul yang jelas'],
      [8, 'Kebocoran kunci rahasia', 'Penyalahgunaan layanan', 'Kunci hanya di berkas .env, contoh kunci kosong, rotasi kunci'],
    ],
    [6, 26, 30, 38],
    { align: [AlignmentType.CENTER] },
  ),
);
cur.push(caption('Tabel', 2, 'Risiko Proyek dan Mitigasi'));

cur.push(h2('2.8 Estimasi Anggaran Biaya Proyek (Budget Management)'));
cur.push(p('Anggaran disusun untuk kebutuhan pengembangan selama 13 minggu. Nilai bersifat estimasi dalam Rupiah.'));
cur.push(
  table(
    ['No', 'Komponen Biaya', 'Volume', 'Satuan', 'Jumlah (Rp)'],
    [
      [1, 'Tenaga pengembang', '66 hari orang', 'Rp 250.000', '16.500.000'],
      [2, 'Manajer proyek', '20 hari orang', 'Rp 300.000', '6.000.000'],
      [3, 'Penguji', '10 hari orang', 'Rp 200.000', '2.000.000'],
      [4, 'Sewa VPS', '3 bulan', 'Rp 150.000', '450.000'],
      [5, 'Domain dan SSL', '1 tahun', 'Rp 200.000', '200.000'],
      [6, 'Layanan email Resend', '1 paket', 'Rp 350.000', '350.000'],
      [7, 'Biaya Midtrans Sandbox', '1 paket', 'Rp 0', '0'],
      [8, 'Supabase', '1 paket gratis', 'Rp 0', '0'],
      [9, 'Internet dan listrik', '3 bulan', 'Rp 400.000', '1.200.000'],
      [10, 'Kontingensi 10%', '1 paket', '-', '2.670.000'],
      ['', 'Total', '', '', '29.370.000'],
    ],
    [6, 34, 18, 20, 22],
    { align: [AlignmentType.CENTER, AlignmentType.LEFT, AlignmentType.CENTER, AlignmentType.CENTER, AlignmentType.RIGHT] },
  ),
);
cur.push(caption('Tabel', 2, 'Estimasi Anggaran Biaya Proyek'));

cur.push(h2('2.9 Kriteria Penerimaan dan Deliverable Proyek'));
cur.push(
  table(
    ['No', 'Kriteria Penerimaan', 'Cara Verifikasi'],
    [
      [1, 'Pelanggan dapat menyusun rakitan dan melihat peringatan ketidakcocokan', 'Uji manual pada halaman /rakit'],
      [2, 'Checkout membuat pesanan dan mengurangi stok', 'Periksa data pesanan dan stok gudang'],
      [3, 'Pembayaran Midtrans mengubah status menjadi dibayar', 'Uji kartu sandbox dan notifikasi webhook'],
      [4, 'Staf dapat menyelesaikan transaksi POS dan mencetak struk', 'Uji POS dengan pembayaran tunai'],
      [5, 'Owner dapat mengubah status pesanan, refund, dan melihat laporan', 'Uji panel pesanan dan laporan'],
      [6, 'Peran tidak dapat membuka halaman di luar kewenangannya', 'Uji akses langsung ke URL panel'],
      [7, 'Laporan otomatis menampilkan 249 fitur selesai', 'Jalankan bun run report'],
      [8, 'Aplikasi berjalan setelah server dinyalakan ulang', 'Uji restart dengan Supabase atau volume'],
    ],
    [6, 62, 32],
    { align: [AlignmentType.CENTER] },
  ),
);
cur.push(caption('Tabel', 2, 'Kriteria Penerimaan dan Deliverable'));

/* ------------------------------ BAB III ------------------------------ */

cur.push(h1('BAB III', { pageBreak: true }));
cur.push(h1('ANALISIS DAN PERANCANGAN SISTEM'));

cur.push(h2('3.1 Analisis Sistem'));
cur.push(h3('3.1.1 Analisis Sistem Berjalan'));
cur.push(
  p(
    'Pada sistem berjalan, pelanggan datang ke toko atau menghubungi staf melalui pesan pribadi. Staf mencatat pesanan pada buku atau lembar kerja, memeriksa stok secara manual, lalu menghitung total dengan kalkulator. Pembayaran dicatat terpisah, dan bukti transfer diperiksa satu per satu. Rekap penjualan disusun pada akhir bulan.',
  ),
);
cur.push(
  table(
    ['No', 'Masalah Sistem Berjalan', 'Dampak'],
    [
      [1, 'Pencatatan pesanan terpisah dari stok', 'Stok fisik dan catatan tidak cocok'],
      [2, 'Pemeriksaan komponen manual', 'Salah pilih soket atau tipe memori'],
      [3, 'Status pembayaran tidak terpusat', 'Pesanan tertunda tanpa diketahui'],
      [4, 'Rekap penjualan manual', 'Laporan terlambat dan rawan salah hitung'],
      [5, 'Tidak ada riwayat aktivitas', 'Sulit menelusuri perubahan stok dan harga'],
    ],
    [6, 46, 48],
    { align: [AlignmentType.CENTER] },
  ),
);
cur.push(caption('Tabel', 3, 'Masalah pada Sistem Berjalan'));

cur.push(h3('3.1.2 Analisis Sistem Usulan'));
cur.push(
  p(
    'Sistem usulan memindahkan seluruh proses ke satu aplikasi web. Pelanggan memilih komponen pada simulator, sistem memeriksa kecocokan, lalu pelanggan menyimpan rakitan, melakukan checkout, dan membayar melalui Midtrans. API membuat pesanan, mengurangi stok gudang, dan menyimpan riwayat status. Notifikasi pembayaran dari Midtrans mengubah status pesanan menjadi dibayar dan memicu email melalui Resend.',
  ),
);
for (const t of [
  'Customer: melihat katalog, menyusun rakitan, checkout, membayar, dan memantau pesanan.',
  'Staff: memproses pesanan, transaksi POS, inventaris, gudang, dan pelanggan.',
  'Owner: melihat dashboard dan laporan, mengelola preset, staff, keamanan, dan pengaturan toko.',
  'Sistem luar: Midtrans mengirim notifikasi pembayaran; Resend mengirim email; Supabase menyimpan data.',
]) cur.push(bullet(t));

cur.push(h3('3.1.3 Analisis Kebutuhan Fungsional dan Non-Fungsional'));
cur.push(p('Kebutuhan fungsional dicatat sebagai 249 fitur pada berkas packages/catalog/src/features.ts. Ringkasan per modul adalah sebagai berikut.'));
cur.push(
  table(
    ['Peran', 'Modul', 'Jumlah Fitur'],
    [
      ['Customer', 'Beranda, Katalog, Simulasi Rakit, Akun, Checkout, Konten, Layanan, Aksesibilitas', '100'],
      ['Owner dan Staff', 'Dashboard, POS, Pesanan, Inventaris, Pelanggan, Preset, Laporan, Pengguna, Pengaturan, Keamanan', '149'],
      ['', 'Total', '249'],
    ],
    [22, 63, 15],
    { align: [AlignmentType.LEFT, AlignmentType.LEFT, AlignmentType.CENTER] },
  ),
);
cur.push(caption('Tabel', 3, 'Ringkasan Kebutuhan Fungsional'));
cur.push(p('Kebutuhan non-fungsional dijelaskan pada tabel berikut.'));
cur.push(
  table(
    ['No', 'Kategori', 'Kebutuhan', 'Target'],
    [
      [1, 'Kinerja', 'Halaman katalog terbuka cepat', 'Di bawah 2 detik pada jaringan lokal'],
      [2, 'Keamanan', 'Sesi ditandatangani dan cookie HttpOnly', 'Tidak dapat dibaca JavaScript'],
      [3, 'Keamanan', 'Proteksi CSRF pada permintaan tulis', 'Cek Origin dan Sec-Fetch-Site'],
      [4, 'Keandalan', 'Data tetap ada setelah restart', 'Supabase atau volume Docker'],
      [5, 'Kegunaan', 'Tampilan responsif', 'Lebar 360 px sampai 1440 px'],
      [6, 'Aksesibilitas', 'Navigasi keyboard dan label ARIA', 'Fokus terlihat di semua kontrol'],
      [7, 'Pemeliharaan', 'Kode bertipe TypeScript', 'Typecheck tanpa galat'],
    ],
    [6, 20, 44, 30],
    { align: [AlignmentType.CENTER] },
  ),
);
cur.push(caption('Tabel', 3, 'Kebutuhan Non-Fungsional'));

cur.push(h2('3.2 Perancangan Database'));
cur.push(h3('3.2.1 Entity Relationship Diagram (ERD)'));
cur.push(
  p(
    'ERD menggambarkan 20 entitas dan 18 relasi. Entitas utama adalah USERS, COMPONENTS, ORDERS, dan ORDER_ITEM. Entitas pendukung mencatat rakitan (BUILD, BUILD_ITEM), stok gudang (WAREHOUSES, WAREHOUSE_STOCK), pembayaran (PAYMENT), riwayat status (STATUS_HISTORY), refund (REFUND), pengadaan (SUPPLIERS, PURCHASE_ORDERS, PURCHASE_ITEM), pelanggan (CUSTOMER_META, CUSTOMER_ADDRESS), keamanan akun (OTP, AUDIT_LOG), dan pengaturan toko (SETTINGS).',
  ),
);
cur.push(
  p(
    'Kardinalitas utama: satu USERS memiliki banyak BUILD dan banyak ORDERS; satu BUILD berisi banyak BUILD_ITEM; satu COMPONENTS dipakai banyak BUILD_ITEM dan banyak ORDER_ITEM; satu ORDERS memiliki banyak ORDER_ITEM, PAYMENT, STATUS_HISTORY, dan satu REFUND; satu WAREHOUSES menyimpan banyak WAREHOUSE_STOCK.',
  ),
);
cur.push(p('Gambar ERD ditampilkan pada halaman berikut dalam orientasi lanskap.'));
landscapeFig('erd', 'Entity Relationship Diagram (ERD) JuraganPC');

cur.push(h3('3.2.2 Transformasi ERD ke LRS'));
cur.push(
  p(
    'Transformasi mengubah entitas dan relasi menjadi tabel. Aturan yang dipakai: entitas kuat menjadi tabel dengan kunci primer; relasi satu ke banyak menempatkan kunci primer pihak satu sebagai kunci asing pada tabel pihak banyak; relasi banyak ke banyak dipecah menjadi tabel penghubung; atribut multinilai dipisahkan menjadi tabel sendiri.',
  ),
);
cur.push(
  p(
    'Contoh hasil transformasi: BUILD_ITEM menjadi tabel penghubung antara BUILD dan COMPONENTS; WAREHOUSE_STOCK menjadi tabel penghubung antara WAREHOUSES dan COMPONENTS dengan atribut qty; ORDER_ITEM menyimpan harga saat transaksi agar riwayat tidak berubah ketika harga katalog diperbarui.',
  ),
);
landscapeFig('transformasi', 'Transformasi ERD ke LRS');

cur.push(h3('3.2.3 Logical Record Structure (LRS)'));
cur.push(
  p(
    'LRS menunjukkan struktur record beserta kunci primer (PK) dan kunci asing (FK). Semua tabel memakai kunci primer buatan berupa identifier teks, kecuali OTP yang memakai email sebagai kunci primer. Hubungan antar tabel ditandai dengan garis dan kardinalitas satu ke banyak.',
  ),
);
landscapeFig('lrs', 'Logical Record Structure (LRS)');

cur.push(h3('3.2.4 Tabel Database'));
cur.push(p('Struktur setiap tabel dijelaskan pada tabel-tabel berikut. Tipe data mengikuti penyimpanan JSON dan pemetaan ke Postgres.'));

type Ent = { name: string; attrs: string[]; pk: string[]; fk: string[]; note: string };
const ENTITIES: Ent[] = [
  { name: 'USERS', pk: ['id_user'], fk: [], attrs: ['id_user', 'nama', 'email', 'password', 'role', 'aktif', '2fa_aktif', 'dibuat_pada'], note: 'Akun customer, staff, dan owner' },
  { name: 'OTP', pk: ['email'], fk: [], attrs: ['email', 'kode', 'kedaluwarsa', 'percobaan'], note: 'Kode verifikasi email dan lupa sandi' },
  { name: 'BUILD', pk: ['id_build'], fk: ['id_user'], attrs: ['id_build', 'id_user', 'nama', 'total', 'dibuat_pada'], note: 'Rakitan yang disimpan pelanggan' },
  { name: 'BUILD_ITEM', pk: ['id_build_item'], fk: ['id_build', 'id_component'], attrs: ['id_build_item', 'id_build', 'id_component'], note: 'Komponen dalam rakitan' },
  { name: 'COMPONENTS', pk: ['id_component'], fk: [], attrs: ['id_component', 'kategori', 'merek', 'model', 'harga', 'tier', 'stok', 'spesifikasi'], note: 'Katalog komponen' },
  { name: 'WAREHOUSE_STOCK', pk: ['id_warehouse', 'id_component'], fk: ['id_warehouse', 'id_component'], attrs: ['id_warehouse', 'id_component', 'qty'], note: 'Stok per gudang' },
  { name: 'CUSTOMER_META', pk: ['id_customer'], fk: [], attrs: ['id_customer', 'catatan', 'tag'], note: 'Catatan dan segmentasi pelanggan' },
  { name: 'CUSTOMER_ADDRESS', pk: ['id_alamat'], fk: ['id_customer'], attrs: ['id_alamat', 'id_customer', 'label', 'alamat'], note: 'Alamat pengiriman pelanggan' },
  { name: 'ORDERS', pk: ['id_order'], fk: ['id_user', 'id_warehouse'], attrs: ['id_order', 'kode', 'id_user', 'nama_pelanggan', 'telepon', 'email', 'alamat', 'total', 'metode', 'status', 'channel', 'id_warehouse', 'staff', 'subtotal', 'diskon', 'pajak', 'catatan', 'kurir', 'resi', 'dibuat_pada', 'dibayar_pada'], note: 'Pesanan dari toko online dan POS' },
  { name: 'ORDER_ITEM', pk: ['id_order_item'], fk: ['id_order', 'id_component'], attrs: ['id_order_item', 'id_order', 'id_component', 'nama', 'harga', 'qty'], note: 'Baris pesanan dengan harga saat transaksi' },
  { name: 'WAREHOUSES', pk: ['id_warehouse'], fk: [], attrs: ['id_warehouse', 'nama', 'alamat'], note: 'Gudang penyimpanan' },
  { name: 'AUDIT_LOG', pk: ['id_audit'], fk: [], attrs: ['id_audit', 'waktu', 'aktor', 'aksi', 'detail'], note: 'Riwayat aktivitas penting' },
  { name: 'PAYMENT', pk: ['id_payment'], fk: ['id_order'], attrs: ['id_payment', 'id_order', 'metode', 'jumlah'], note: 'Pembayaran pesanan' },
  { name: 'STATUS_HISTORY', pk: ['id_status'], fk: ['id_order'], attrs: ['id_status', 'id_order', 'status', 'waktu', 'oleh', 'catatan'], note: 'Timeline status pesanan' },
  { name: 'REFUND', pk: ['id_refund'], fk: ['id_order'], attrs: ['id_refund', 'id_order', 'jumlah', 'alasan', 'waktu', 'oleh'], note: 'Pengembalian dana dan stok' },
  { name: 'SUPPLIERS', pk: ['id_supplier'], fk: [], attrs: ['id_supplier', 'nama', 'kontak', 'telepon', 'alamat'], note: 'Pemasok komponen' },
  { name: 'PURCHASE_ORDERS', pk: ['id_po'], fk: ['id_supplier'], attrs: ['id_po', 'kode', 'id_supplier', 'status', 'total', 'dibuat_pada', 'diterima_pada'], note: 'Pesanan pembelian ke supplier' },
  { name: 'PURCHASE_ITEM', pk: ['id_po_item'], fk: ['id_po', 'id_component'], attrs: ['id_po_item', 'id_po', 'id_component', 'nama', 'qty', 'biaya'], note: 'Baris pesanan pembelian' },
  { name: 'SETTINGS', pk: ['id_setting'], fk: [], attrs: ['id_setting', 'nama_toko', 'logo', 'lokasi', 'whatsapp', 'rekening', 'pajak_persen', 'ongkir', 'jam_buka'], note: 'Pengaturan toko' },
];

function tipe(attr: string) {
  if (/^(id_|kode|label|nama|merek|model|kategori|tier|role|metode|status|channel|staff|kurir|resi|aktor|aksi|oleh|email|logo|lokasi|whatsapp|rekening|jam_buka)/.test(attr)) return 'varchar';
  if (/pada$|waktu|kedaluwarsa/.test(attr)) return 'timestamp';
  if (/harga|total|subtotal|diskon|pajak|jumlah|qty|biaya|percobaan|stok|ongkir/.test(attr)) return 'integer';
  if (/aktif|2fa_aktif/.test(attr)) return 'boolean';
  if (/spesifikasi|detail|catatan|tag|alamat|template/.test(attr)) return 'jsonb';
  return 'varchar';
}

for (const e of ENTITIES) {
  cur.push(p(`${e.name} menyimpan ${e.note.toLowerCase()}.`, { after: 80 }));
  cur.push(
    table(
      ['No', 'Nama Kolom', 'Tipe', 'Keterangan'],
      e.attrs.map((a, i) => {
        const key = e.pk.includes(a) ? 'Primary key' : e.fk.includes(a) ? 'Foreign key' : '';
        const note = key || (a === 'harga' ? 'Harga saat transaksi' : a === 'stok' ? 'Stok ringkas katalog' : '');
        return [i + 1, a, tipe(a), note];
      }),
      [8, 34, 18, 40],
      { align: [AlignmentType.CENTER, AlignmentType.LEFT, AlignmentType.LEFT, AlignmentType.LEFT] },
    ),
  );
  cur.push(caption('Tabel', 3, `Struktur Tabel ${e.name}`));
}

cur.push(p('Relasi antar tabel pada LRS dirangkum pada tabel berikut.', { before: 160 }));
cur.push(
  table(
    ['Tabel Induk', 'Tabel Anak', 'Relasi', 'Keterangan'],
    [
      ['USERS', 'BUILD', '1 : N', 'Satu pengguna memiliki banyak rakitan'],
      ['USERS', 'ORDERS', '1 : N', 'Satu pengguna membuat banyak pesanan'],
      ['BUILD', 'BUILD_ITEM', '1 : N', 'Satu rakitan berisi banyak komponen'],
      ['COMPONENTS', 'BUILD_ITEM', '1 : N', 'Satu komponen dipakai di banyak rakitan'],
      ['ORDERS', 'ORDER_ITEM', '1 : N', 'Satu pesanan berisi banyak baris'],
      ['COMPONENTS', 'ORDER_ITEM', '1 : N', 'Satu komponen terjual di banyak baris'],
      ['ORDERS', 'PAYMENT', '1 : N', 'Satu pesanan memiliki catatan pembayaran'],
      ['ORDERS', 'STATUS_HISTORY', '1 : N', 'Satu pesanan memiliki riwayat status'],
      ['ORDERS', 'REFUND', '1 : 1', 'Satu pesanan dapat direfund satu kali'],
      ['WAREHOUSES', 'WAREHOUSE_STOCK', '1 : N', 'Satu gudang menyimpan banyak komponen'],
      ['SUPPLIERS', 'PURCHASE_ORDERS', '1 : N', 'Satu supplier menerima banyak PO'],
      ['PURCHASE_ORDERS', 'PURCHASE_ITEM', '1 : N', 'Satu PO berisi banyak baris'],
    ],
    [24, 26, 12, 38],
    { align: [AlignmentType.LEFT, AlignmentType.LEFT, AlignmentType.CENTER, AlignmentType.LEFT] },
  ),
);
cur.push(caption('Tabel', 3, 'Relasi Antar Tabel'));

cur.push(h2('3.3 Perancangan Sistem UML'));
cur.push(h3('3.3.1 Use Case Diagram'));
cur.push(
  p(
    'Use case diagram menggambarkan tiga aktor manusia (Customer, Staff, Owner) dan dua aktor sistem (Midtrans dan Resend). Terdapat 18 use case yang mencakup pendaftaran, login, katalog, simulasi rakit, checkout, pembayaran, pemantauan pesanan, POS, pesanan, inventaris, pelanggan, pengelolaan preset, dashboard, laporan, staff, dan pengaturan.',
  ),
);
portraitFig('usecase', 'Use Case Diagram JuraganPC', 580, 420);
cur.push(
  table(
    ['Aktor', 'Use Case', 'Keterangan'],
    [
      ['Customer', 'Daftar dan verifikasi email, masuk, katalog, simulasi rakit, checkout, bayar, pantau pesanan, wishlist', 'Pengguna toko'],
      ['Staff', 'Transaksi POS, proses pesanan, inventaris, pelanggan, pantau pesanan, bayar', 'Pegawai toko'],
      ['Owner', 'Dashboard, laporan, preset, staff, pengaturan', 'Pemilik toko'],
      ['Midtrans', 'Bayar pesanan', 'Aktor sistem pembayaran'],
      ['Resend', 'Kirim email transaksi', 'Aktor sistem email'],
    ],
    [18, 58, 24],
  ),
);
cur.push(caption('Tabel', 3, 'Aktor dan Use Case'));

cur.push(h3('3.3.2 Activity Diagram'));
cur.push(
  p(
    'Activity diagram menggambarkan alur checkout. Proses dimulai ketika pelanggan membuka halaman checkout. Sistem memeriksa status login; bila belum masuk, pelanggan diarahkan untuk masuk atau mendaftar. Sistem memvalidasi item dan stok; bila stok tidak cukup, pesan kesalahan ditampilkan dan pelanggan kembali ke halaman checkout. Bila stok cukup, pesanan dibuat dan stok dikurangi.',
  ),
);
cur.push(
  p(
    'Setelah pesanan tersimpan, pelanggan memilih metode pembayaran. Pembayaran tunai langsung dicatat. Pembayaran Midtrans membuat transaksi Snap; bila belum lunas, pelanggan kembali ke halaman pembayaran. Setelah lunas, status pesanan diubah menjadi dibayar, email status dikirim, halaman sukses ditampilkan, dan proses selesai.',
  ),
);
portraitFig('activity', 'Activity Diagram Alur Checkout', 520, 590);

cur.push(h3('3.3.3 Sequence Diagram'));
cur.push(
  p(
    'Sequence diagram menunjukkan pertukaran pesan antara Customer, Web Checkout, API OrdersController, StoreService, Midtrans, dan Resend. Web mengirim POST /orders; API membangun item, mengurangi stok melalui StoreService, lalu membuat transaksi Midtrans. Setelah notifikasi webhook diterima, API mengubah status menjadi dibayar dan meminta Resend mengirim email status pesanan.',
  ),
);
landscapeFig('sequence', 'Sequence Diagram Checkout dan Pembayaran', 880, 460);

cur.push(h3('3.3.4 Class Diagram'));
cur.push(
  p(
    'Class diagram memuat 36 kelas domain. Kelas inti adalah User, Order, OrderItem, Component, Payment, Build, Warehouse, Supplier, PurchaseOrder, Preset, Coupon, dan Settings. Kelas pendukung mencatat pelanggan, refund, audit, newsletter, harga, dan produk kustom.',
  ),
);
landscapeFig('class', 'Class Diagram Domain JuraganPC', 880, 460);
cur.push(
  table(
    ['Kelas', 'Atribut Utama', 'Fungsi'],
    [
      ['User', 'id, name, email, role, passwordHash, active, twoFactorEnabled', 'Akun dan peran pengguna'],
      ['Order', 'id, code, userId, total, method, status, channel, paidAt', 'Pesanan toko dan POS'],
      ['OrderItem', 'id, orderId, componentId, name, price, qty', 'Baris pesanan'],
      ['Component', 'id, category, brand, model, price, tier, stock, specs', 'Komponen katalog'],
      ['Build', 'id, userId, name, total, createdAt', 'Rakitan tersimpan'],
      ['Payment', 'id, orderId, method, amount', 'Pembayaran'],
      ['Warehouse', 'id, name, address', 'Gudang'],
      ['Supplier', 'id, name, contact, phone, address', 'Pemasok'],
      ['PurchaseOrder', 'id, code, supplierId, status, total', 'Pesanan pembelian'],
      ['Preset', 'id, name, tier, total, published', 'Preset rakitan'],
      ['Coupon', 'id, code, type, value, active', 'Kupon diskon'],
      ['Settings', 'storeName, logo, tax, shipping, hours', 'Pengaturan toko'],
    ],
    [18, 50, 32],
  ),
);
cur.push(caption('Tabel', 3, 'Kelas Utama pada Class Diagram'));

cur.push(h2('3.4 Desain UI/UX'));
cur.push(
  p(
    'Desain antarmuka dibuat sebagai wireframe untuk 33 halaman. Wireframe memakai garis putus-putus untuk gambar, garis penuh untuk kartu, dan bar abu-abu untuk teks. Halaman toko memakai tema gelap, sedangkan panel memakai latar terang dengan navigasi atas. Seluruh wireframe dibuat pada berkas docs/wireframe/index.html dan ditampilkan berurutan pada halaman berikut.',
  ),
);

const wf = JSON.parse(readFileSync(join(IMG, 'wireframe.json'), 'utf8')) as { file: string; title: string }[];
wf.forEach((w, i) => {
  portraitFig(w.file, `Desain Antarmuka ${w.title}`, 590, 560, 'jpg');
  if (i === 0) cur.push(p('Halaman toko dimulai dari beranda, katalog, dan simulator rakit.', { size: SMALL, italic: true, align: AlignmentType.CENTER, after: 60 }));
});

/* ------------------------------ BAB IV ------------------------------ */

cur.push(h1('BAB IV', { pageBreak: true }));
cur.push(h1('IMPLEMENTASI DAN PENGUJIAN'));

cur.push(h2('4.1 Implementasi Sistem'));
cur.push(
  p(
    'Aplikasi diimplementasikan sebagai monorepo dengan tiga paket: apps/web (Next.js), apps/api (NestJS), dan packages/catalog (data komponen, preset, aturan kompatibilitas, dan daftar fitur). Web mem-proxy permintaan /svc/* ke API sehingga cookie sesi tetap same-origin. API menyimpan state toko pada berkas JSON lokal dan menyinkronkannya ke Supabase bila kunci tersedia.',
  ),
);
cur.push(
  p(
    'Halaman toko mencakup beranda, katalog, detail produk, perbandingan, simulator rakit, preset, checkout, pembayaran, akun, wishlist, dan halaman informasi. Panel mencakup dashboard, POS, pesanan, inventaris, pembelian, pelanggan, preset, laporan, pengguna, pengaturan, keamanan, dan label pengiriman. Semua halaman panel memeriksa peran di server.',
  ),
);
cur.push(
  p(
    'Keamanan diterapkan berlapis: sesi ditandatangani HMAC dan disimpan pada cookie HttpOnly dengan SameSite Lax; permintaan tulis diperiksa Origin dan Sec-Fetch-Site; kata sandi di-hash dengan scrypt bersalt; OTP dibatasi lima permintaan per sepuluh menit; dan aktivitas penting dicatat pada audit log. Staff dan owner dapat mengaktifkan 2FA TOTP.',
  ),
);
cur.push(
  p(
    'Integrasi pembayaran sudah diuji sampai lunas. Pesanan JP-2026-0060 berisi satu unit Ryzen 5 5500 dengan total Rp 1.275.000. Server membuat transaksi Snap dan menerima token serta redirect_url. Pembayaran kartu uji 4811 1111 1111 1114 berhasil dengan status capture, fraud accept, dan metode credit_card. Notifikasi webhook bertanda tangan diterima API dengan balasan 201, lalu status pesanan berubah menjadi dibayar dengan paidAt 12 Desember 2026 pukul 10.40 UTC.',
  ),
);
cur.push(
  p(
    'Pemeriksaan kunci Midtrans dilakukan melalui scripts/check-midtrans.ts. Skrip memeriksa kunci sandbox dan produksi, mendeteksi tanda kutip atau spasi berlebih, dan memperingatkan bila kunci server tertukar dengan kunci klien. Hasil terakhir: sandbox menjawab 200 dan produksi menjawab 401 karena kunci sandbox tidak berlaku di produksi.',
  ),
);
cur.push(
  table(
    ['Komponen', 'Berkas', 'Keterangan'],
    [
      ['Web', 'apps/web/src/app', 'Halaman toko, akun, checkout, panel'],
      ['API', 'apps/api/src', 'Controller auth, catalog, orders, payments, inventory, stats'],
      ['Katalog', 'packages/catalog/src', '316 komponen, 78 merek, 18 kategori, 4 preset'],
      ['Laporan', 'scripts/report.ts', 'Membuat LAPORAN.md dan report.json'],
      ['Basis data', 'supabase/migrations', 'Tabel app_state dan catalog_items'],
      ['Deploy', 'docker-compose.yml, vercel.json', 'Pilihan hosting VPS, Docker, dan Vercel'],
    ],
    [16, 38, 46],
  ),
);
cur.push(caption('Tabel', 4, 'Struktur Implementasi'));

cur.push(h2('4.2 Pengujian Sistem (Black Box Testing)'));
cur.push(p('Pengujian black box dilakukan pada fungsi utama tanpa memeriksa kode. Hasil pengujian dijelaskan pada tabel berikut.'));
cur.push(
  table(
    ['No', 'Fungsi yang Diuji', 'Masukan', 'Hasil yang Diharapkan', 'Hasil'],
    [
      [1, 'Login demo customer', 'Pilih peran customer', 'Masuk ke beranda akun', 'Berhasil'],
      [2, 'Login dengan peran salah', 'Buka URL /admin', 'Dialihkan ke halaman login', 'Berhasil'],
      [3, 'Verifikasi OTP email', 'Kode 6 digit salah', 'Pesan kode tidak valid', 'Berhasil'],
      [4, 'Batas permintaan OTP', 'Kirim OTP enam kali', 'Permintaan keenam ditolak', 'Berhasil'],
      [5, 'Pencarian katalog', 'Kata kunci "ryzen"', 'Daftar CPU Ryzen tampil', 'Berhasil'],
      [6, 'Filter kategori dan merek', 'Kategori VGA, merek NVIDIA', 'Hanya VGA NVIDIA tampil', 'Berhasil'],
      [7, 'Perbandingan produk', 'Pilih tiga produk', 'Tabel perbandingan tampil', 'Berhasil'],
      [8, 'Kompatibilitas soket', 'CPU AM5 dengan motherboard AM4', 'Peringatan ketidakcocokan', 'Berhasil'],
      [9, 'Kebutuhan daya PSU', 'RTX 5080 dengan PSU 500 W', 'Peringatan daya kurang', 'Berhasil'],
      [10, 'Simpan rakitan', 'Simpan saat login', 'Rakitan muncul di akun', 'Berhasil'],
      [11, 'Checkout mengurangi stok', 'Beli satu komponen', 'Stok berkurang satu', 'Berhasil'],
      [12, 'Kupon dan ongkir', 'Kode kupon aktif', 'Total berkurang sesuai kupon', 'Berhasil'],
      [13, 'Pembayaran Midtrans', 'Kartu 4811 1111 1111 1114', 'Status pesanan dibayar', 'Berhasil'],
      [14, 'Webhook tanpa signature', 'POST tanpa signature', 'Ditolak 403', 'Berhasil'],
      [15, 'POS pembayaran tunai', 'Total 1.275.000, bayar 1.300.000', 'Kembalian 25.000 dan struk tercetak', 'Berhasil'],
      [16, 'Transfer stok gudang', 'Pindahkan 2 unit', 'Stok asal berkurang, tujuan bertambah', 'Berhasil'],
      [17, 'Refund pesanan', 'Refund pesanan dibayar', 'Stok kembali dan audit tercatat', 'Berhasil'],
      [18, 'Laporan penjualan', 'Buka panel laporan', 'Omzet dan laba kotor tampil', 'Berhasil'],
      [19, 'Ekspor CSV pesanan', 'Klik ekspor', 'Berkas CSV terunduh', 'Berhasil'],
      [20, 'Invoice PDF', 'Buka invoice pesanan', 'PDF tampil dan dapat diunduh', 'Berhasil'],
    ],
    [5, 24, 27, 32, 12],
    { align: [AlignmentType.CENTER, AlignmentType.LEFT, AlignmentType.LEFT, AlignmentType.LEFT, AlignmentType.CENTER] },
  ),
);
cur.push(caption('Tabel', 4, 'Hasil Pengujian Black Box'));

cur.push(
  p(
    'Dari 20 kasus uji, seluruhnya berhasil. Satu catatan penting ditemukan saat pengujian: webhook dari Midtrans tidak dapat menjangkau localhost, sehingga status lunas diuji dengan mengirim notifikasi lokal berisi data transaksi asli dan signature SHA-512 yang valid. Untuk pemakaian nyata, URL notifikasi harus memakai alamat publik ber-HTTPS.',
  ),
);

/* ------------------------------ BAB V ------------------------------ */

cur.push(h1('BAB V', { pageBreak: true }));
cur.push(h1('PENUTUP'));

cur.push(h2('5.1 Kesimpulan'));
for (const t of [
  'JuraganPC berhasil dibangun sebagai aplikasi web yang menyatukan katalog, simulator rakit, checkout, pembayaran, POS, inventaris, dan laporan dalam satu sistem.',
  'Pemeriksaan kecocokan komponen berjalan otomatis untuk soket CPU, tipe memori, ukuran casing, soket pendingin, dan kebutuhan daya PSU.',
  'Pembayaran Midtrans berhasil diuji sampai lunas: pesanan berubah menjadi dibayar setelah notifikasi webhook bertanda tangan diterima.',
  'Perancangan basis data menghasilkan 20 tabel dengan kunci primer dan kunci asing yang jelas, didukung ERD, transformasi ERD ke LRS, dan LRS.',
  'Perancangan UML mencakup use case, activity, sequence, dan class diagram, serta 33 wireframe antarmuka.',
  'Dari 249 fitur terdaftar, seluruhnya berstatus selesai, dan 20 kasus uji black box berhasil.',
]) cur.push(bullet(t));

cur.push(h2('5.2 Saran'));
for (const t of [
  'Menyediakan URL notifikasi publik ber-HTTPS agar webhook Midtrans langsung diterima tanpa pengiriman manual.',
  'Menambahkan pengujian otomatis untuk alur checkout dan pembayaran agar perubahan kode tidak merusak alur.',
  'Melengkapi foto produk per SKU agar katalog lebih akurat.',
  'Merotasi kunci layanan yang pernah tersimpan pada riwayat repositori dan menyimpan kunci hanya di pengelola rahasia.',
  'Melakukan uji beban dan audit keamanan sebelum dipakai untuk transaksi nyata.',
]) cur.push(bullet(t));

cur.push(h1('LAMPIRAN', { pageBreak: true }));
cur.push(h2('Lampiran 1. Cara Menjalankan Aplikasi'));
for (const t of ['bun install', 'cp .env.example .env', 'bun run dev', 'Web: http://localhost:3000', 'API: http://localhost:4000']) {
  cur.push(new Paragraph({ spacing: { line: 300, after: 40 }, children: [new TextRun({ text: t, font: 'Consolas', size: 20 })] }));
}
cur.push(h2('Lampiran 2. Berkas Proyek'));
cur.push(
  table(
    ['Berkas', 'Isi'],
    [
      ['README.md', 'Ringkasan stack, cara menjalankan, variabel lingkungan, endpoint'],
      ['DEPLOY.md', 'Tutorial hosting lokal, VPS, Docker, Vercel, Nginx'],
      ['LAPORAN.md', 'Laporan 249 fitur yang dibuat otomatis'],
      ['docs/diagrams', 'ERD, transformasi ERD ke LRS, LRS (draw.io)'],
      ['docs/ea', 'Empat diagram UML dalam format XMI'],
      ['docs/wireframe/index.html', 'Wireframe 33 halaman'],
      ['scripts/laporan', 'Pembuat gambar dan laporan DOCX'],
    ],
    [32, 68],
  ),
);
cur.push(caption('Tabel', 4, 'Berkas Pendukung Proyek'));

flush();

/* ------------------------------ simpan ------------------------------ */

const doc = new Document({
  creator: 'JuraganPC',
  title: 'Laporan Manajemen Proyek JuraganPC',
  description: 'Laporan manajemen proyek perangkat lunak JuraganPC',
  styles: {
    default: {
      document: { run: { font: FONT, size: BODY }, paragraph: { spacing: { line: 360 } } },
      heading1: { run: { font: FONT, size: 32, bold: true, color: '000000' }, paragraph: { spacing: { before: 240, after: 240 } } },
      heading2: { run: { font: FONT, size: 28, bold: true, color: '000000' } },
      heading3: { run: { font: FONT, size: 26, bold: true, color: '000000' } },
    },
  },
  numbering: {
    config: [
      {
        reference: 'poin',
        levels: [
          { level: 0, format: 'bullet', text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
          { level: 1, format: 'bullet', text: '–', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1080, hanging: 360 } } } },
        ],
      },
    ],
  },
  sections,
});

const buffer = await Packer.toBuffer(doc);
writeFileSync(OUT, buffer);
console.log(`Laporan ditulis: ${OUT} (${(buffer.length / 1024).toFixed(0)} KB)`);
