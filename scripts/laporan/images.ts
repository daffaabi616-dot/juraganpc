// Render diagram dan wireframe JuraganPC menjadi PNG untuk laporan DOCX.
// Jalankan: bun scripts/laporan/images.ts
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = new URL('../..', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const OUT = join(ROOT, 'docs/laporan/img');
const TMP = join(tmpdir(), 'juraganpc-laporan');
mkdirSync(OUT, { recursive: true });
mkdirSync(TMP, { recursive: true });

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

/* ------------------------------ util ------------------------------ */

function decode(s: string) {
  return s
    .replace(/&#10;/g, '\n')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function attrs(tag: string) {
  const out: Record<string, string> = {};
  for (const m of tag.matchAll(/([\w:-]+)="([^"]*)"/g)) out[m[1]] = decode(m[2]);
  return out;
}

function styleMap(style: string) {
  const out: Record<string, string> = {};
  for (const part of style.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
    else if (part.trim()) out[part.trim()] = '1';
  }
  return out;
}

function wrap(text: string, width: number, fontSize: number) {
  const per = Math.max(4, Math.floor(width / (fontSize * 0.53)));
  const lines: string[] = [];
  for (const raw of text.split('\n')) {
    const words = raw.split(/\s+/);
    let line = '';
    for (const w of words) {
      if (!line.length) line = w;
      else if ((line + ' ' + w).length <= per) line += ' ' + w;
      else {
        lines.push(line);
        line = w;
      }
    }
    lines.push(line);
  }
  return lines;
}

function svgDoc(w: number, h: number, body: string, bg = '#ffffff') {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<rect width="100%" height="100%" fill="${bg}"/>
<style>text{font-family:'Segoe UI',Arial,Helvetica,sans-serif;}</style>
${body}
</svg>`;
}

/* --------------------------- drawio parser --------------------------- */

type Cell = {
  id: string;
  value: string;
  style: Record<string, string>;
  vertex: boolean;
  edge: boolean;
  source?: string;
  target?: string;
  x: number;
  y: number;
  w: number;
  h: number;
};

function drawioCells(file: string): Cell[] {
  const xml = readFileSync(file, 'utf8');
  const cells: Cell[] = [];
  const re = /<mxCell\s+([^>]*?)\/>|<mxCell\s+([^>]*?)>([\s\S]*?)<\/mxCell>/g;
  for (const m of xml.matchAll(re)) {
    const a = attrs(m[1] ?? m[2]);
    const inner = m[3] ?? '';
    const g = inner.match(/<mxGeometry\s+([^>]*?)\/?>/);
    const ga = g ? attrs(g[1]) : {};
    cells.push({
      id: a.id,
      value: a.value ?? '',
      style: styleMap(a.style ?? ''),
      vertex: a.vertex === '1',
      edge: a.edge === '1',
      source: a.source,
      target: a.target,
      x: Number(ga.x ?? 0),
      y: Number(ga.y ?? 0),
      w: Number(ga.width ?? 0),
      h: Number(ga.height ?? 0),
    });
  }
  return cells;
}

function labelLines(value: string) {
  if (!value) return [];
  const html = value
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  return decode(html)
    .split('\n')
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function drawText(
  lines: string[],
  x: number,
  y: number,
  w: number,
  h: number,
  fontSize: number,
  o: { align?: 'left' | 'center'; valign?: 'top' | 'middle'; bold?: boolean; italic?: boolean; pad?: number } = {},
) {
  if (!lines.length) return '';
  const align = o.align ?? 'center';
  const valign = o.valign ?? 'middle';
  const pad = o.pad ?? 4;
  const out: string[] = [];
  const lh = fontSize * 1.28;
  let total = lines.length * lh;
  let top = valign === 'middle' ? y + (h - total) / 2 + fontSize : y + pad + fontSize;
  if (valign === 'top' && total > h - pad) top = y + pad + fontSize;
  for (const line of lines) {
    const tx = align === 'left' ? x + pad : x + w / 2;
    out.push(
      `<text x="${tx.toFixed(1)}" y="${top.toFixed(1)}" font-size="${fontSize}" ` +
        `${align === 'center' ? 'text-anchor="middle"' : ''} ` +
        `${o.bold ? 'font-weight="700"' : ''} ${o.italic ? 'font-style="italic"' : ''} fill="#000">${esc(line)}</text>`,
    );
    top += lh;
  }
  return out.join('');
}

function anchor(cx: number, cy: number, w: number, h: number, tx: number, ty: number) {
  const dx = tx - cx;
  const dy = ty - cy;
  if (!dx && !dy) return [cx, cy];
  const sx = dx ? (w / 2) / Math.abs(dx) : Infinity;
  const sy = dy ? (h / 2) / Math.abs(dy) : Infinity;
  const s = Math.min(sx, sy);
  return [cx + dx * s, cy + dy * s];
}

function drawioSvg(file: string) {
  const cells = drawioCells(file);
  const byId = new Map(cells.map((c) => [c.id, c]));
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const c of cells) {
    if (!c.vertex) continue;
    minX = Math.min(minX, c.x);
    minY = Math.min(minY, c.y);
    maxX = Math.max(maxX, c.x + c.w);
    maxY = Math.max(maxY, c.y + c.h);
  }
  let body = '';

  for (const c of cells) {
    if (!c.vertex) continue;
    const st = c.style;
    const shape = st.shape ?? (st.ellipse === '1' ? 'ellipse' : st.rhombus === '1' ? 'rhombus' : 'rect');
    const fill = st.fillColor && st.fillColor !== 'none' ? st.fillColor : '#ffffff';
    const stroke = st.strokeColor ?? '#000000';
    const fs = Number(st.fontSize ?? 12);
    const bold = st.fontStyle === '1';
    const italic = st.fontStyle === '2';
    const rounded = st.rounded === '1';
    const title = st.text === '1' || shape === 'text';

    if (title) {
      body += drawText(labelLines(c.value), c.x, c.y, c.w, c.h, fs, { align: 'center', italic, bold });
      continue;
    }
    if (shape === 'ellipse') {
      body += `<ellipse cx="${c.x + c.w / 2}" cy="${c.y + c.h / 2}" rx="${c.w / 2}" ry="${c.h / 2}" fill="${fill}" stroke="${stroke}"/>`;
    } else if (shape === 'rhombus') {
      const cx = c.x + c.w / 2;
      const cy = c.y + c.h / 2;
      body += `<polygon points="${cx},${c.y} ${c.x + c.w},${cy} ${cx},${c.y + c.h} ${c.x},${cy}" fill="${fill}" stroke="${stroke}"/>`;
    } else {
      body += `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" ${rounded ? 'rx="8"' : ''} fill="${fill}" stroke="${stroke}"/>`;
    }
    const lines = labelLines(c.value);
    const top = st.verticalAlign === 'top';
    let shown = lines.map((line) => wrap(line, c.w - 10, fs)).flat();
    if (top) {
      const maxLines = Math.floor((c.h - 8) / (fs * 1.28));
      shown = shown.slice(0, Math.max(1, maxLines));
    }
    if (shape === 'rhombus') {
      body += drawText(shown, c.x + c.w * 0.18, c.y, c.w * 0.64, c.h, fs, { align: 'center', bold, italic });
    } else {
      body += drawText(shown, c.x, c.y, c.w, c.h, fs, { align: top ? 'left' : 'center', valign: top ? 'top' : 'middle', bold, italic, pad: Number(st.spacing ?? 4) });
    }
  }

  for (const c of cells) {
    if (!c.edge) continue;
    const s = byId.get(c.source ?? '');
    const t = byId.get(c.target ?? '');
    if (!s || !t) continue;
    const [x1, y1] = anchor(s.x + s.w / 2, s.y + s.h / 2, s.w, s.h, t.x + t.w / 2, t.y + t.h / 2);
    const [x2, y2] = anchor(t.x + t.w / 2, t.y + t.h / 2, t.w, t.h, s.x + s.w / 2, s.y + s.h / 2);
    const st = c.style;
    const startArrow = st.startArrow ?? 'none';
    const endArrow = st.endArrow ?? 'none';
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const sx = x2 - Math.cos(ang) * 14;
    const sy = y2 - Math.sin(ang) * 14;
    body += `<line x1="${x1}" y1="${y1}" x2="${sx}" y2="${sy}" stroke="#000" stroke-width="1"/>`;
    if (endArrow === 'classic') {
      body += `<polygon points="${x2},${y2} ${x2 - 12 * Math.cos(ang - 0.42)},${y2 - 12 * Math.sin(ang - 0.42)} ${x2 - 12 * Math.cos(ang + 0.42)},${y2 - 12 * Math.sin(ang + 0.42)}" fill="#000"/>`;
    }
    if (endArrow === 'ERmany') {
      const L = 12;
      for (const d of [-0.42, 0, 0.42]) {
        body += `<line x1="${x2}" y1="${y2}" x2="${x2 - L * Math.cos(ang - d)}" y2="${y2 - L * Math.sin(ang - d)}" stroke="#000"/>`;
      }
    }
    if (endArrow === 'ERone') {
      const nx = Math.cos(ang + Math.PI / 2) * 6;
      const ny = Math.sin(ang + Math.PI / 2) * 6;
      body += `<line x1="${x2 - 10 * Math.cos(ang) + nx}" y1="${y2 - 10 * Math.sin(ang) + ny}" x2="${x2 - 10 * Math.cos(ang) - nx}" y2="${y2 - 10 * Math.sin(ang) - ny}" stroke="#000"/>`;
    }
    if (startArrow === 'ERone') {
      const a2 = ang + Math.PI;
      const nx = Math.cos(a2 + Math.PI / 2) * 6;
      const ny = Math.sin(a2 + Math.PI / 2) * 6;
      body += `<line x1="${x1 - 10 * Math.cos(a2) + nx}" y1="${y1 - 10 * Math.sin(a2) + ny}" x2="${x1 - 10 * Math.cos(a2) - nx}" y2="${y1 - 10 * Math.sin(a2) - ny}" stroke="#000"/>`;
    }
    if (startArrow === 'ERmany') {
      const a2 = ang + Math.PI;
      for (const d of [-0.42, 0, 0.42]) {
        body += `<line x1="${x1}" y1="${y1}" x2="${x1 - 12 * Math.cos(a2 - d)}" y2="${y1 - 12 * Math.sin(a2 - d)}" stroke="#000"/>`;
      }
    }
    if (st.startArrow === 'none' && st.endArrow === 'none' && c.value) {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      body += drawText(labelLines(c.value), mx - 60, my - 20, 120, 18, 10, { align: 'center' });
    }
  }

  const pad = 24;
  const w = Math.ceil(maxX - minX + pad * 2);
  const h = Math.ceil(maxY - minY + pad * 2);
  body = `<g transform="translate(${pad - minX},${pad - minY})">${body}</g>`;
  return { svg: svgDoc(w, h, body), w, h };
}

/* ------------------------------ XMI ------------------------------ */

type XNode = { id: string; name: string; type: string; x: number; y: number; w: number; h: number; attrs: string[] };

function parseXmi(file: string) {
  const xml = readFileSync(file, 'utf8');
  const nodes = new Map<string, XNode>();
  const re = /<(packagedElement|node|edge|Association|lifeline)\s+([^>]*?)\/?>/g;
  for (const m of xml.matchAll(re)) {
    const a = attrs(m[2]);
    if (!a['xmi:id']) continue;
    if (m[1] === 'edge' || m[1] === 'Association') {
      const id = a['xmi:id'];
      const src = a.source ?? a.start;
      const tgt = a.target ?? a.end;
      if (src && tgt) nodes.set(id, { id, name: a.name ?? '', type: 'edge', x: 0, y: 0, w: 0, h: 0, attrs: [src, tgt] });
      continue;
    }
    nodes.set(a['xmi:id'], { id: a['xmi:id'], name: a.name ?? '', type: a['xmi:type'] ?? '', x: 0, y: 0, w: 0, h: 0, attrs: [] });
  }
  // atribut kelas
  const classRe = /<packagedElement xmi:type="uml:Class" xmi:id="([^"]+)"[\s\S]*?<\/packagedElement>/g;
  for (const m of xml.matchAll(classRe)) {
    const node = nodes.get(m[1]);
    if (!node) continue;
    for (const a of m[0].matchAll(/<ownedAttribute[^>]*name="([^"]*)"/g)) node.attrs.push(a[1]);
  }
  // geometry
  for (const m of xml.matchAll(/<element geometry="([^"]*)" subject="([^"]+)"/g)) {
    const node = nodes.get(m[2]);
    if (!node) continue;
    const g: Record<string, string> = {};
    for (const p of m[1].split(';')) {
      const i = p.indexOf('=');
      if (i > 0) g[p.slice(0, i).trim()] = p.slice(i + 1).trim();
    }
    if (g.Left === undefined) continue;
    node.x = Number(g.Left);
    node.y = Number(g.Top);
    node.w = Number(g.Right) - Number(g.Left);
    node.h = Number(g.Bottom) - Number(g.Top);
  }
  return nodes;
}

function umlFrame(n: XNode, title: string, w: number, h: number) {
  let body = `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" fill="#ffffff" stroke="#000"/>`;
  body += `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="24" fill="#e8eef7" stroke="#000"/>`;
  body += drawText([n.name], n.x, n.y, n.w, 24, 12, { align: 'center', bold: true });
  body += drawText(n.attrs.map((a) => `- ${a}`), n.x, n.y + 24, n.w, n.h - 24, 10, { align: 'left', pad: 5 });
  return body;
}

function useCaseSvg(file: string, title: string) {
  const nodes = parseXmi(file);
  const items = [...nodes.values()].filter((n) => n.type !== 'edge' && n.h > 0);
  const links = [...nodes.values()].filter((n) => n.type === 'edge');
  const maxX = Math.max(...items.map((n) => n.x + n.w));
  const maxY = Math.max(...items.map((n) => n.y + n.h));
  const pad = 30;
  let body = '';
  body += drawText([title], 0, 0, maxX + pad, 34, 16, { align: 'center', bold: true });
  const titleH = 40;
  for (const l of links) {
    const [sId, tId] = l.attrs;
    const s = nodes.get(sId);
    const t = nodes.get(tId);
    if (!s || !t || !s.h || !t.h) continue;
    const [x1, y1] = anchor(s.x + s.w / 2, s.y + s.h / 2, s.type === 'uml:Actor' ? 0 : s.w, s.type === 'uml:Actor' ? 0 : s.h, t.x + t.w / 2, t.y + t.h / 2);
    body += `<line x1="${x1}" y1="${y1 + titleH}" x2="${t.x + t.w / 2}" y2="${t.y + t.h / 2 + titleH}" stroke="#000" stroke-width="0.9"/>`;
  }
  for (const n of items) {
    if (n.type === 'uml:Actor') {
      const cx = n.x + n.w / 2;
      const top = n.y + titleH + 8;
      const r = 11;
      body += `<circle cx="${cx}" cy="${top + r}" r="${r}" fill="#fff" stroke="#000"/>`;
      body += `<line x1="${cx}" y1="${top + 2 * r}" x2="${cx}" y2="${top + 2 * r + 28}" stroke="#000"/>`;
      body += `<line x1="${cx - 16}" y1="${top + 2 * r + 10}" x2="${cx + 16}" y2="${top + 2 * r + 10}" stroke="#000"/>`;
      body += `<line x1="${cx}" y1="${top + 2 * r + 28}" x2="${cx - 14}" y2="${top + 2 * r + 48}" stroke="#000"/>`;
      body += `<line x1="${cx}" y1="${top + 2 * r + 28}" x2="${cx + 14}" y2="${top + 2 * r + 48}" stroke="#000"/>`;
      body += drawText(wrap(n.name, n.w + 20, 11), cx - n.w / 2 - 10, top + 2 * r + 50, n.w + 20, 26, 11, { align: 'center' });
      continue;
    }
    body += `<ellipse cx="${n.x + n.w / 2}" cy="${n.y + n.h / 2 + titleH}" rx="${n.w / 2}" ry="${n.h / 2}" fill="#fff" stroke="#000"/>`;
    body += drawText(wrap(n.name, n.w * 0.8, 11), n.x + n.w * 0.1, n.y + titleH, n.w * 0.8, n.h, 11, { align: 'center' });
  }
  const w = Math.ceil(maxX + pad * 2);
  const h = Math.ceil(maxY + titleH + pad * 2);
  return { svg: svgDoc(w, h, `<g transform="translate(${pad},${pad})">${body}</g>`), w, h };
}

function activitySvg(file: string, title: string) {
  const nodes = parseXmi(file);
  const items = [...nodes.values()].filter((n) => n.type !== 'edge' && n.h > 0);
  const links = [...nodes.values()].filter((n) => n.type === 'edge');
  const maxX = Math.max(...items.map((n) => n.x + n.w));
  const maxY = Math.max(...items.map((n) => n.y + n.h));
  const pad = 30;
  const titleH = 40;
  let body = drawText([title], 0, 0, maxX + pad, 30, 15, { align: 'center', bold: true });
  items.forEach((n) => (n.y += titleH));
  for (const l of links) {
    const s = nodes.get(l.attrs[0]);
    const t = nodes.get(l.attrs[1]);
    if (!s || !t) continue;
    const scx = s.x + s.w / 2;
    const scy = s.y + s.h / 2;
    const tcx = t.x + t.w / 2;
    const tcy = t.y + t.h / 2;
    let d = '';
    if (Math.abs(scx - tcx) < 6) {
      const [x1, y1] = anchor(scx, scy, s.w, s.h, tcx, tcy);
      const [x2, y2] = anchor(tcx, tcy, t.w, t.h, scx, scy);
      d = `M${x1},${y1} L${x2},${y2}`;
    } else {
      const [x1, y1] = anchor(scx, scy, s.w, s.h, tcx, tcy);
      const [x2, y2] = anchor(tcx, tcy, t.w, t.h, scx, scy);
      d = `M${x1},${y1} L${x1},${tcy} L${x2},${tcy}`;
    }
    body += `<path d="${d}" fill="none" stroke="#000" stroke-width="1"/>`;
    const [ex, ey] = anchor(tcx, tcy, t.w, t.h, scx, scy);
    const a = Math.abs(scx - tcx) < 6 ? (tcy > scy ? Math.PI / 2 : -Math.PI / 2) : (tcx > scx ? 0 : Math.PI);
    const hx = 11 * Math.cos(a);
    const hy = 11 * Math.sin(a);
    const px = Math.cos(a + Math.PI / 2) * 5;
    const py = Math.sin(a + Math.PI / 2) * 5;
    body += `<polygon points="${ex},${ey} ${ex - hx + px},${ey - hy + py} ${ex - hx - px},${ey - hy - py}" fill="#000"/>`;
    if (s.type === 'uml:DecisionNode') {
      const label = tcx < scx - 20 ? 'Tidak' : 'Ya';
      body += drawText([label], (scx + tcx) / 2 - 30, (scy + tcy) / 2 - 26, 60, 16, 10, { align: 'center', italic: true });
    }
  }
  for (const n of items) {
    if (n.type === 'uml:InitialNode') {
      body += `<circle cx="${n.x + n.w / 2}" cy="${n.y + n.h / 2}" r="${Math.min(n.w, n.h) / 2}" fill="#000"/>`;
    } else if (n.type === 'uml:ActivityFinalNode') {
      const cx = n.x + n.w / 2;
      const cy = n.y + n.h / 2;
      const r = Math.min(n.w, n.h) / 2;
      body += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#000" stroke-width="1.5"/><circle cx="${cx}" cy="${cy}" r="${r - 5}" fill="#000"/>`;
    } else if (n.type === 'uml:DecisionNode') {
      const cx = n.x + n.w / 2;
      const cy = n.y + n.h / 2;
      body += `<polygon points="${cx},${n.y} ${n.x + n.w},${cy} ${cx},${n.y + n.h} ${n.x},${cy}" fill="#fff" stroke="#000"/>`;
      body += drawText(wrap(n.name, n.w * 0.62, 10), n.x + n.w * 0.19, n.y, n.w * 0.62, n.h, 10, { align: 'center' });
    } else {
      body += `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="10" fill="#fff" stroke="#000"/>`;
      body += drawText(wrap(n.name, n.w - 14, 11), n.x, n.y, n.w, n.h, 11, { align: 'center' });
    }
  }
  const w = Math.ceil(maxX + pad * 2);
  const h = Math.ceil(maxY + titleH + pad * 2);
  return { svg: svgDoc(w, h, `<g transform="translate(${pad},${pad})">${body}</g>`), w, h };
}

function classSvg(file: string, title: string) {
  const nodes = parseXmi(file);
  const items = [...nodes.values()].filter((n) => n.type === 'uml:Class' && n.h > 0);
  const links = [...nodes.values()].filter((n) => n.type === 'edge');
  const maxX = Math.max(...items.map((n) => n.x + n.w));
  const maxY = Math.max(...items.map((n) => n.y + n.h));
  const pad = 30;
  const titleH = 40;
  let body = drawText([title], 0, 0, maxX + pad, 30, 15, { align: 'center', bold: true });
  for (const l of links) {
    const s = nodes.get(l.attrs[0]);
    const t = nodes.get(l.attrs[1]);
    if (!s || !t || !s.h || !t.h) continue;
    const [x1, y1] = anchor(s.x + s.w / 2, s.y + s.h / 2, s.w, s.h, t.x + t.w / 2, t.y + t.h / 2);
    const [x2, y2] = anchor(t.x + t.w / 2, t.y + t.h / 2, t.w, t.h, s.x + s.w / 2, s.y + s.h / 2);
    body += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="0.9"/>`;
  }
  for (const n of items) {
    const y = n.y + titleH;
    body += umlFrame({ ...n, y }, title, 0, 0);
  }
  const w = Math.ceil(maxX + pad * 2);
  const h = Math.ceil(maxY + titleH + pad * 2);
  return { svg: svgDoc(w, h, `<g transform="translate(${pad},${pad})">${body}</g>`), w, h };
}

function sequenceSvg(file: string, title: string) {
  const xml = readFileSync(file, 'utf8');
  const nodes = parseXmi(file);
  const lifelines = [...nodes.values()].filter((n) => n.type === 'uml:Lifeline' && n.h > 0).sort((a, b) => a.x - b.x);
  const messages = [...xml.matchAll(/<message ([^>]*?)\/>/g)].map((m) => attrs(m[1]));
  const covered = new Map<string, string>();
  for (const m of xml.matchAll(/<fragment [^>]*xmi:id="([^"]+)"[^>]*covered="([^"]+)"/g)) covered.set(m[1], m[2]);
  const pad = 30;
  const titleH = 40;
  const top = pad + titleH;
  const headH = 40;
  const step = 46;
  const bottom = top + headH + step * (messages.length + 2);
  const left = Math.min(...lifelines.map((l) => l.x));
  const right = Math.max(...lifelines.map((l) => l.x + l.w));
  let body = drawText([title], left - pad, pad - 6, right - left + pad * 2, 30, 15, { align: 'center', bold: true });
  for (const l of lifelines) {
    body += `<rect x="${l.x}" y="${top}" width="${l.w}" height="${headH}" rx="4" fill="#e8eef7" stroke="#000"/>`;
    body += drawText(wrap(l.name, l.w - 8, 11), l.x, top, l.w, headH, 11, { align: 'center', bold: true });
    body += `<line x1="${l.x + l.w / 2}" y1="${top + headH}" x2="${l.x + l.w / 2}" y2="${bottom}" stroke="#000" stroke-dasharray="5 5"/>`;
  }
  const byId = new Map(lifelines.map((l) => [l.id, l]));
  messages.forEach((msg, i) => {
    const y = top + headH + step * (i + 1);
    const sId = covered.get(msg.sendEvent ?? '') ?? '';
    const tId = covered.get(msg.receiveEvent ?? '') ?? '';
    const a = byId.get(sId);
    const b = byId.get(tId);
    if (!a || !b) return;
    const x1 = a.x + a.w / 2;
    const x2 = b.x + b.w / 2;
    const dir = x2 > x1 ? 1 : -1;
    body += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#000"/>`;
    body += `<polygon points="${x2},${y} ${x2 - 12 * dir},${y - 4} ${x2 - 12 * dir},${y + 4}" fill="#000"/>`;
    const label = msg.name ?? '';
    const lx = Math.min(x1, x2);
    const lw = Math.abs(x2 - x1);
    body += drawText([label], lx, y - 22, lw, 20, 10, { align: 'center', italic: false });
  });
  const w = Math.ceil(right - left + pad * 2);
  const h = Math.ceil(bottom + pad);
  return { svg: svgDoc(w, h, `<g transform="translate(${pad - left},0)">${body}</g>`), w, h };
}

/* --------------------------- chrome render --------------------------- */

function render(path: string, out: string, scale = 1) {
  const res = Bun.spawnSync(
    [
      CHROME,
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${join(TMP, 'profile')}`,
      `--force-device-scale-factor=${scale}`,
      `--window-size=${Math.ceil(size.w)},${Math.ceil(size.h)}`,
      `--screenshot=${out}`,
      path,
    ],
    { stdout: 'pipe', stderr: 'pipe' },
  );
  if (!res.success) throw new Error(res.stderr.toString());
}

let size = { w: 800, h: 600 };

function writeSvg(name: string, doc: { svg: string; w: number; h: number }, scale = 1) {
  const svgPath = join(TMP, `${name}.svg`);
  writeFileSync(svgPath, doc.svg);
  size = { w: doc.w, h: doc.h };
  const pngPath = join(OUT, `${name}.png`);
  render(svgPath.replace(/\\/g, '/'), pngPath.replace(/\\/g, '/'), scale);
  console.log(`OK ${name}: ${doc.w}x${doc.h} -> ${pngPath}`);
}

/* ------------------------------ wireframe ------------------------------ */

async function screenshotWireframe() {
  const port = 9333;
  const profile = join(TMP, 'wf-profile');
  const chrome = Bun.spawn(
    [
      CHROME,
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      'about:blank',
    ],
    { stdout: 'ignore', stderr: 'ignore' },
  );

  let wsUrl = '';
  for (let i = 0; i < 40 && !wsUrl; i++) {
    await Bun.sleep(250);
    try {
      const tabs = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as { type: string; webSocketDebuggerUrl: string }[];
      const page = tabs.find((t) => t.type === 'page');
      if (page) wsUrl = page.webSocketDebuggerUrl;
    } catch {}
  }
  if (!wsUrl) throw new Error('Chrome CDP tidak siap');

  const ws = new WebSocket(wsUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map<number, (v: any) => void>();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(String(ev.data));
    if (msg.id && pending.has(msg.id)) {
      if (msg.error) console.error('CDP error', msg.error);
      pending.get(msg.id)!(msg.result ?? { error: msg.error });
      pending.delete(msg.id);
    }
  };
  const send = (method: string, params: any = {}) =>
    new Promise<any>((resolve) => {
      const n = ++id;
      pending.set(n, resolve);
      ws.send(JSON.stringify({ id: n, method, params }));
    });

  await send('Page.enable');
  await send('Runtime.enable');
  await Bun.sleep(200);
  await send('Emulation.setDeviceMetricsOverride', { width: 1320, height: 1000, deviceScaleFactor: 2, mobile: false });
  await send('Page.navigate', { url: 'file:///C:/Users/daffa/OneDrive/Documents/JuraganPC/docs/wireframe/index.html' });
  await Bun.sleep(1500);
  await send('Runtime.evaluate', {
    expression: `document.querySelector('header.page').style.display='none';
      document.querySelector('nav.side').style.display='none';
      document.querySelector('.wrap').style.gridTemplateColumns='1fr';
      document.querySelector('main').style.padding='0';
      document.body.style.background='#fff';
      document.querySelectorAll('.frame').forEach((f,i)=>f.dataset.wf=String(i));`,
  });
  await Bun.sleep(300);
  const rects = await send('Runtime.evaluate', {
    expression:
      "JSON.stringify(Array.from(document.querySelectorAll('.frame')).map(function(f){var r=f.getBoundingClientRect();var h=f.querySelector('h3');return {x:r.x+window.scrollX,y:r.y+window.scrollY,w:r.width,h:r.height,title:h?h.textContent:''}}))",
    returnByValue: true,
  });
  if (!rects || !rects.result) throw new Error('Runtime.evaluate gagal: ' + JSON.stringify(rects).slice(0, 400));
  const frames = JSON.parse(rects.result.value) as { x: number; y: number; w: number; h: number; title: string }[];
  const list: { file: string; title: string }[] = [];
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const cap = await send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 80,
      clip: { x: Math.floor(f.x), y: Math.floor(f.y), width: Math.ceil(f.w), height: Math.ceil(f.h), scale: 1.4 },
      captureBeyondViewport: true,
    });
    const name = `wf-${String(i + 1).padStart(2, '0')}`;
    writeFileSync(join(OUT, `${name}.jpg`), Buffer.from(cap.data, 'base64'));
    list.push({ file: name, title: f.title.trim() });
    console.log(`OK ${name}: ${f.title.trim()} (${Math.round(f.w)}x${Math.round(f.h)})`);
  }
  writeFileSync(join(OUT, 'wireframe.json'), JSON.stringify(list, null, 2));
  ws.close();
  chrome.kill();
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {}
}

/* ------------------------------ main ------------------------------ */

const D = join(ROOT, 'docs');
writeSvg('erd', drawioSvg(join(D, 'diagrams/01-erd-juraganpc.drawio')));
writeSvg('transformasi', drawioSvg(join(D, 'diagrams/02-transformasi-lrs-juraganpc.drawio')));
writeSvg('lrs', drawioSvg(join(D, 'diagrams/03-lrs-juraganpc.drawio')));
writeSvg('usecase', useCaseSvg(join(D, 'ea/JuraganPC-UseCase.xmi'), 'Use Case Diagram JuraganPC'));
writeSvg('activity', activitySvg(join(D, 'ea/JuraganPC-Activity.xmi'), 'Activity Diagram Checkout JuraganPC'));
writeSvg('sequence', sequenceSvg(join(D, 'ea/JuraganPC-Sequence.xmi'), 'Sequence Diagram Checkout JuraganPC'));
writeSvg('class', classSvg(join(D, 'ea/JuraganPC-Class.xmi'), 'Class Diagram Domain JuraganPC'));
await screenshotWireframe();
