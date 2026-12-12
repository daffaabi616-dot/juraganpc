// Membuat Laporan_Manajemen_Proyek_JuraganPC.docx dari data proyek dan diagram yang ada.
// Jalankan: bun scripts/generate-laporan-docx.ts
import {
  AlignmentType,
  Document,
  Footer,
  Header,
  PageBreak,
  PageNumber,
  Packer,
  Paragraph,
  SimpleField,
  TextRun,
  BorderStyle,
} from 'docx';
import { writeFileSync } from 'node:fs';
import { FONT, border } from './laporan/helpers.ts';
import { bab1, bab2 } from './laporan/bab12.ts';
import { bab3a } from './laporan/bab3a.ts';
import { bab3b } from './laporan/bab3b.ts';
import { bab4, bab5 } from './laporan/bab45.ts';

const LINE = 360;

function coverLine(text: string, opts: { size?: number; bold?: boolean; after?: number; italic?: boolean } = {}): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { line: LINE, after: opts.after ?? 0 },
    children: [new TextRun({ text, bold: opts.bold, italic: opts.italic, size: opts.size ?? 24, font: FONT })],
  });
}

const blank = (n = 1) => Array.from({ length: n }, () => coverLine(''));

function cover(): Paragraph[] {
  return [
    ...blank(3),
    coverLine('LAPORAN MANAJEMEN PROYEK', { size: 32, bold: true, after: 240 }),
    coverLine('RANCANG BANGUN SISTEM INFORMASI PENJUALAN', { size: 28, bold: true }),
    coverLine('DAN SIMULATOR RAKIT KOMPUTER BERBASIS WEB', { size: 28, bold: true }),
    coverLine('PADA JURAGANPC', { size: 28, bold: true, after: 600 }),
    ...blank(2),
    coverLine('Disusun Untuk Memenuhi Mata Kuliah:', { size: 24 }),
    coverLine('MANAJEMEN PROYEK PERANGKAT LUNAK', { size: 24, bold: true }),
    coverLine('Dosen Pengampu:', { size: 24 }),
    coverLine('[Nama Dosen Pengampu]', { size: 24, after: 600 }),
    ...blank(2),
    coverLine('Disusun Oleh:', { size: 24, after: 120 }),
    coverLine('Nama Lengkap  :  [Nama Lengkap]', { size: 24 }),
    coverLine('NIM  :  [NIM]', { size: 24 }),
    coverLine('Kelas  :  [Kelas]', { size: 24, after: 600 }),
    ...blank(3),
    coverLine('PROGRAM STUDI SISTEM INFORMASI', { size: 24, bold: true }),
    coverLine('FAKULTAS ILMU KOMPUTER', { size: 24, bold: true }),
    coverLine('UNIVERSITAS PAMULANG', { size: 24, bold: true }),
    coverLine('2026', { size: 24, bold: true }),
  ];
}

function tocHeading(text: string): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 240, line: LINE },
    children: [new TextRun({ text, bold: true, size: 28, font: FONT })],
  });
}

function tocField(instruction: string, placeholder: string): Paragraph {
  return new Paragraph({
    spacing: { line: LINE, after: 120 },
    children: [new SimpleField(instruction, placeholder)],
  });
}

const header = new Header({
  children: [
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: '000000' } },
      spacing: { after: 120 },
      children: [new TextRun({ text: 'Laporan Manajemen Proyek — JuraganPC', size: 18, font: FONT, italics: true })],
    }),
  ],
});

const footer = new Footer({
  children: [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ children: [PageNumber.CURRENT], size: 20, font: FONT })],
    }),
  ],
});

const page = {
  size: { width: 11906, height: 16838 },
  margin: { top: 1701, right: 1701, bottom: 1701, left: 2268 },
};

const doc = new Document({
  creator: 'JuraganPC',
  title: 'Laporan Manajemen Proyek JuraganPC',
  description: 'Rancang bangun sistem informasi penjualan dan simulator rakit komputer berbasis web',
  features: { updateFields: true },
  styles: {
    default: {
      document: {
        run: { font: FONT, size: 24 },
        paragraph: { spacing: { line: LINE, after: 120 } },
      },
      heading1: {
        run: { font: FONT, size: 28, bold: true, color: '000000' },
        paragraph: { spacing: { before: 0, after: 240, line: LINE }, alignment: AlignmentType.CENTER },
      },
      heading2: {
        run: { font: FONT, size: 24, bold: true, color: '000000' },
        paragraph: { spacing: { before: 240, after: 120, line: LINE } },
      },
      heading3: {
        run: { font: FONT, size: 24, bold: true, color: '000000' },
        paragraph: { spacing: { before: 200, after: 100, line: LINE } },
      },
    },
    paragraphStyles: [
      {
        id: 'CaptionGambar',
        name: 'Caption Gambar',
        basedOn: 'Normal',
        next: 'Normal',
        quickFormat: true,
        run: { font: FONT, size: 21 },
        paragraph: { alignment: AlignmentType.CENTER, spacing: { line: 300 } },
      },
      {
        id: 'CaptionTabel',
        name: 'Caption Tabel',
        basedOn: 'Normal',
        next: 'Normal',
        quickFormat: true,
        run: { font: FONT, size: 21 },
        paragraph: { alignment: AlignmentType.CENTER, spacing: { line: 300 } },
      },
    ],
  },
  sections: [
    {
      properties: { page },
      children: cover(),
    },
    {
      properties: { page: { ...page, pageNumbers: { start: 1 } } },
      headers: { default: header },
      footers: { default: footer },
      children: [
        tocHeading('DAFTAR ISI'),
        tocField('TOC \\o "1-3" \\h \\z \\u', 'Klik kanan lalu pilih Perbarui Bidang untuk menampilkan daftar isi.'),
        new Paragraph({ children: [new PageBreak()] }),
        tocHeading('DAFTAR GAMBAR'),
        tocField('TOC \\h \\z \\t "Caption Gambar,1"', 'Klik kanan lalu pilih Perbarui Bidang untuk menampilkan daftar gambar.'),
        new Paragraph({ children: [new PageBreak()] }),
        tocHeading('DAFTAR TABEL'),
        tocField('TOC \\h \\z \\t "Caption Tabel,1"', 'Klik kanan lalu pilih Perbarui Bidang untuk menampilkan daftar tabel.'),
        ...bab1(),
        ...bab2(),
        ...bab3a(),
        ...bab3b(),
        ...bab4(),
        ...bab5(),
      ],
    },
  ],
});

const buffer = await Packer.toBuffer(doc);
const out = 'Laporan_Manajemen_Proyek_JuraganPC.docx';
writeFileSync(out, buffer);
console.log(`OK: ${out} (${(buffer.length / 1024 / 1024).toFixed(2)} MB)`);
