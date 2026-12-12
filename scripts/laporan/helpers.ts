// Helper docx untuk Laporan Manajemen Proyek JuraganPC.
import {
  AlignmentType,
  BorderStyle,
  HeadingLevel,
  ImageRun,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  VerticalAlign,
} from 'docx';
import { readFileSync, existsSync } from 'node:fs';

export const FONT = 'Times New Roman';
export const IMG_DIR = 'docs/laporan/img';
export const CONTENT_WIDTH = 7900; // twips, A4 dikurangi margin 4/3/3/3 cm

export const border = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
export const cellBorders = {
  top: border,
  bottom: border,
  left: border,
  right: border,
};

export function heading1(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 240, line: 360 },
    children: [new TextRun({ text, bold: true, size: 28, font: FONT })],
  });
}

export function heading2(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 120, line: 360 },
    children: [new TextRun({ text, bold: true, size: 24, font: FONT })],
  });
}

export function heading3(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 200, after: 100, line: 360 },
    children: [new TextRun({ text, bold: true, size: 24, font: FONT })],
  });
}

export function p(text: string, opts: { indent?: boolean; align?: 'left' | 'center' | 'both' } = {}): Paragraph {
  const align =
    opts.align === 'center' ? AlignmentType.CENTER : opts.align === 'left' ? AlignmentType.LEFT : AlignmentType.JUSTIFIED;
  return new Paragraph({
    alignment: align,
    indent: opts.indent === false ? undefined : { firstLine: 709 },
    spacing: { line: 360, after: 120 },
    children: [new TextRun({ text, size: 24, font: FONT })],
  });
}

export function plain(text: string, opts: { align?: 'left' | 'center'; bold?: boolean; italic?: boolean; size?: number; indent?: boolean } = {}): Paragraph {
  return new Paragraph({
    alignment: opts.align === 'center' ? AlignmentType.CENTER : AlignmentType.LEFT,
    indent: opts.indent === false ? undefined : { firstLine: 709 },
    spacing: { line: 360, after: 120 },
    children: [new TextRun({ text, bold: opts.bold, italics: opts.italic, size: opts.size ?? 24, font: FONT })],
  });
}

export function bullet(text: string, level = 0): Paragraph {
  return new Paragraph({
    bullet: { level },
    alignment: AlignmentType.JUSTIFIED,
    spacing: { line: 360, after: 60 },
    children: [new TextRun({ text, size: 24, font: FONT })],
  });
}

export function numbered(n: number, text: string): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { left: 425, hanging: 284 },
    spacing: { line: 360, after: 60 },
    children: [new TextRun({ text: `${n}. ${text}`, size: 24, font: FONT })],
  });
}

export function caption(text: string, kind: 'Gambar' | 'Tabel'): Paragraph {
  return new Paragraph({
    style: kind === 'Gambar' ? 'CaptionGambar' : 'CaptionTabel',
    alignment: AlignmentType.CENTER,
    spacing: { before: kind === 'Gambar' ? 60 : 200, after: kind === 'Gambar' ? 200 : 100, line: 300 },
    children: [new TextRun({ text, size: 21, font: FONT })],
  });
}

export function cell(text: string, opts: { header?: boolean; width: number; align?: 'left' | 'center'; size?: number; bold?: boolean }): TableCell {
  return new TableCell({
    width: { size: opts.width, type: WidthType.DXA },
    verticalAlign: VerticalAlign.CENTER,
    shading: opts.header ? { fill: 'D9D9D9' } : undefined,
    margins: { top: 40, bottom: 40, left: 80, right: 80 },
    children: [
      new Paragraph({
        alignment: opts.align === 'center' ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { line: 240, after: 0 },
        children: [new TextRun({ text, bold: opts.header || opts.bold, size: opts.size ?? 19, font: FONT })],
      }),
    ],
  });
}

export function table(
  headers: string[],
  rows: (string | number)[][],
  widths: number[],
  opts: { center?: number[]; size?: number } = {},
): Table {
  const sum = widths.reduce((a, b) => a + b, 0);
  const cols = widths.map((w) => Math.round((w / sum) * CONTENT_WIDTH));
  const head = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) => cell(h, { header: true, width: cols[i], align: 'center', size: opts.size })),
  });
  const body = rows.map(
    (r) =>
      new TableRow({
        children: r.map((v, i) =>
          cell(String(v), {
            width: cols[i],
            size: opts.size,
            align: opts.center?.includes(i) ? 'center' : 'left',
          }),
        ),
      }),
  );
  return new Table({
    columnWidths: cols,
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    borders: {
      top: border,
      bottom: border,
      left: border,
      right: border,
      insideHorizontal: border,
      insideVertical: border,
    },
    rows: [head, ...body],
  });
}

export function figure(file: string, width = 520): Paragraph {
  const path = `${IMG_DIR}/${file}`;
  if (!existsSync(path)) throw new Error(`Gambar tidak ditemukan: ${path}`);
  const data = readFileSync(path);
  const size = imageSize(data, file);
  const w = Math.min(width, size.w);
  const h = Math.round((size.h / size.w) * w);
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 120, after: 60 },
    children: [
      new ImageRun({
        type: file.endsWith('.png') ? 'png' : 'jpg',
        data,
        transformation: { width: w, height: h },
      }),
    ],
  });
}

function imageSize(data: Buffer, file: string): { w: number; h: number } {
  if (file.endsWith('.png')) return { w: data.readUInt32BE(16), h: data.readUInt32BE(20) };
  let i = 2;
  while (i < data.length) {
    if (data[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = data[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { w: data.readUInt16BE(i + 7), h: data.readUInt16BE(i + 5) };
    }
    i += 2 + data.readUInt16BE(i + 2);
  }
  return { w: 1000, h: 700 };
}

export function mono(lines: string[]): Paragraph {
  return new Paragraph({
    spacing: { line: 240, after: 200 },
    indent: { left: 284 },
    children: lines.flatMap((line, idx) => {
      const runs: TextRun[] = [new TextRun({ text: line, font: 'Consolas', size: 17 })];
      if (idx < lines.length - 1) runs.push(new TextRun({ break: 1 }));
      return runs;
    }),
  });
}
