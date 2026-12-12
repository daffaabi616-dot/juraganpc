// Generate diagram ERD, transformasi ERD -> LRS, dan LRS (draw.io) untuk JuraganPC.
// Jalankan: bun run scripts/gen-diagrams.ts
import { mkdirSync, writeFileSync } from 'node:fs';

interface Entity {
  name: string;
  attrs: string[];
  pk: string[];
  fk: string[];
  x: number;
  y: number;
}

interface Relation {
  a: string;
  b: string;
  label: string;
  x: number;
  y: number;
  ca: string;
  cb: string;
}

const entities: Entity[] = [
  { name: 'USERS', x: 1500, y: 800, pk: ['id_user'], fk: [],
    attrs: ['id_user', 'nama', 'email', 'password', 'role', 'aktif', '2fa_aktif', 'dibuat_pada'] },
  { name: 'OTP', x: 600, y: 800, pk: ['email'], fk: [],
    attrs: ['email', 'kode', 'kedaluwarsa', 'percobaan'] },
  { name: 'BUILD', x: 2400, y: 800, pk: ['id_build'], fk: ['id_user'],
    attrs: ['id_build', 'id_user', 'nama', 'total', 'dibuat_pada'] },
  { name: 'BUILD_ITEM', x: 3300, y: 800, pk: ['id_build_item'], fk: ['id_build', 'id_component'],
    attrs: ['id_build_item', 'id_build', 'id_component'] },
  { name: 'COMPONENTS', x: 4200, y: 800, pk: ['id_component'], fk: [],
    attrs: ['id_component', 'kategori', 'merek', 'model', 'harga', 'tier', 'stok', 'spesifikasi'] },
  { name: 'WAREHOUSE_STOCK', x: 5100, y: 800, pk: ['id_warehouse', 'id_component'], fk: ['id_warehouse', 'id_component'],
    attrs: ['id_warehouse', 'id_component', 'qty'] },
  { name: 'CUSTOMER_META', x: 600, y: 1800, pk: ['id_customer'], fk: [],
    attrs: ['id_customer', 'catatan', 'tag'] },
  { name: 'CUSTOMER_ADDRESS', x: 1500, y: 1800, pk: ['id_alamat'], fk: ['id_customer'],
    attrs: ['id_alamat', 'id_customer', 'label', 'alamat'] },
  { name: 'ORDERS', x: 2400, y: 1800, pk: ['id_order'], fk: ['id_user', 'id_warehouse'],
    attrs: ['id_order', 'kode', 'id_user', 'nama_pelanggan', 'telepon', 'email', 'alamat', 'total',
      'metode', 'status', 'channel', 'id_warehouse', 'staff', 'subtotal', 'diskon', 'pajak',
      'catatan', 'kurir', 'resi', 'dibuat_pada', 'dibayar_pada'] },
  { name: 'ORDER_ITEM', x: 3300, y: 1300, pk: ['id_order_item'], fk: ['id_order', 'id_component'],
    attrs: ['id_order_item', 'id_order', 'id_component', 'nama', 'harga', 'qty'] },
  { name: 'WAREHOUSES', x: 5100, y: 1800, pk: ['id_warehouse'], fk: [],
    attrs: ['id_warehouse', 'nama', 'alamat'] },
  { name: 'AUDIT_LOG', x: 600, y: 2800, pk: ['id_audit'], fk: [],
    attrs: ['id_audit', 'waktu', 'aktor', 'aksi', 'detail'] },
  { name: 'PAYMENT', x: 1500, y: 2800, pk: ['id_payment'], fk: ['id_order'],
    attrs: ['id_payment', 'id_order', 'metode', 'jumlah'] },
  { name: 'STATUS_HISTORY', x: 2400, y: 2800, pk: ['id_status'], fk: ['id_order'],
    attrs: ['id_status', 'id_order', 'status', 'waktu', 'oleh', 'catatan'] },
  { name: 'REFUND', x: 3300, y: 2800, pk: ['id_refund'], fk: ['id_order'],
    attrs: ['id_refund', 'id_order', 'jumlah', 'alasan', 'waktu', 'oleh'] },
  { name: 'SUPPLIERS', x: 4200, y: 2800, pk: ['id_supplier'], fk: [],
    attrs: ['id_supplier', 'nama', 'kontak', 'telepon', 'alamat'] },
  { name: 'PURCHASE_ORDERS', x: 5100, y: 2800, pk: ['id_po'], fk: ['id_supplier'],
    attrs: ['id_po', 'kode', 'id_supplier', 'status', 'total', 'dibuat_pada', 'diterima_pada'] },
  { name: 'PURCHASE_ITEM', x: 5100, y: 3800, pk: ['id_po_item'], fk: ['id_po', 'id_component'],
    attrs: ['id_po_item', 'id_po', 'id_component', 'nama', 'qty', 'biaya'] },
  { name: 'SETTINGS', x: 600, y: 3800, pk: ['id_setting'], fk: [],
    attrs: ['id_setting', 'nama_toko', 'logo', 'lokasi', 'whatsapp', 'rekening', 'pajak_persen', 'ongkir', 'jam_buka'] },
];

const relations: Relation[] = [
  { a: 'OTP', b: 'USERS', label: 'memverifikasi', x: 1050, y: 800, ca: '1', cb: '1' },
  { a: 'USERS', b: 'BUILD', label: 'memiliki', x: 1950, y: 800, ca: '1', cb: 'N' },
  { a: 'BUILD', b: 'BUILD_ITEM', label: 'berisi', x: 2850, y: 800, ca: '1', cb: 'N' },
  { a: 'COMPONENTS', b: 'BUILD_ITEM', label: 'dipakai', x: 3750, y: 800, ca: '1', cb: 'N' },
  { a: 'COMPONENTS', b: 'WAREHOUSE_STOCK', label: 'tersedia', x: 4650, y: 800, ca: '1', cb: 'N' },
  { a: 'USERS', b: 'CUSTOMER_META', label: 'menyimpan', x: 1050, y: 1300, ca: '1', cb: '1' },
  { a: 'CUSTOMER_META', b: 'CUSTOMER_ADDRESS', label: 'punya', x: 1050, y: 1800, ca: '1', cb: 'N' },
  { a: 'USERS', b: 'ORDERS', label: 'membuat', x: 1900, y: 1250, ca: '1', cb: 'N' },
  { a: 'COMPONENTS', b: 'ORDER_ITEM', label: 'terjual', x: 3750, y: 1000, ca: '1', cb: 'N' },
  { a: 'ORDERS', b: 'ORDER_ITEM', label: 'berisi', x: 2850, y: 1550, ca: '1', cb: 'N' },
  { a: 'ORDERS', b: 'PAYMENT', label: 'dibayar', x: 1950, y: 2300, ca: '1', cb: 'N' },
  { a: 'ORDERS', b: 'STATUS_HISTORY', label: 'riwayat', x: 2400, y: 2300, ca: '1', cb: 'N' },
  { a: 'ORDERS', b: 'REFUND', label: 'direfund', x: 2850, y: 2300, ca: '1', cb: '1' },
  { a: 'WAREHOUSES', b: 'ORDERS', label: 'mengirim', x: 3750, y: 1800, ca: '1', cb: 'N' },
  { a: 'WAREHOUSES', b: 'WAREHOUSE_STOCK', label: 'menyimpan stok', x: 5100, y: 1300, ca: '1', cb: 'N' },
  { a: 'SUPPLIERS', b: 'PURCHASE_ORDERS', label: 'memasok', x: 4650, y: 2800, ca: '1', cb: 'N' },
  { a: 'PURCHASE_ORDERS', b: 'PURCHASE_ITEM', label: 'berisi', x: 5100, y: 3300, ca: '1', cb: 'N' },
  { a: 'COMPONENTS', b: 'PURCHASE_ITEM', label: 'dibeli', x: 4650, y: 2300, ca: '1', cb: 'N' },
];

const entityByName = new Map(entities.map((e) => [e.name, e]));

class Xml {
  cells: string[] = [];
  n = 2;

  id(prefix: string) {
    return `${prefix}-${this.n++}`;
  }

  add(xml: string) {
    this.cells.push(xml);
  }

  vertex(value: string, style: string, x: number, y: number, w: number, h: number, id = this.id('v')) {
    this.add(
      `<mxCell id="${id}" value="${esc(value)}" style="${esc(style)}" vertex="1" parent="1">` +
        `<mxGeometry x="${rnd(x)}" y="${rnd(y)}" width="${rnd(w)}" height="${rnd(h)}" as="geometry"/></mxCell>`,
    );
    return id;
  }

  edge(source: string, target: string, value: string, style: string, points: [number, number][] = []) {
    const pts = points.length
      ? `<Array as="points">${points.map(([x, y]) => `<mxPoint x="${rnd(x)}" y="${rnd(y)}"/>`).join('')}</Array>`
      : '';
    this.add(
      `<mxCell id="${this.id('e')}" value="${esc(value)}" style="${esc(style)}" edge="1" parent="1" source="${source}" target="${target}">` +
        `<mxGeometry relative="1" as="geometry">${pts}</mxGeometry></mxCell>`,
    );
  }

  file(title: string) {
    return `<mxfile host="app.diagrams.net" type="device" compressed="false">
  <diagram name="${esc(title)}" id="${esc(title.replace(/\W+/g, '-'))}">
    <mxGraphModel dx="2400" dy="1600" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="5800" pageHeight="4400" math="0" shadow="0">
      <root><mxCell id="0"/><mxCell id="1" parent="0"/>${this.cells.join('')}</root>
    </mxGraphModel>
  </diagram>
</mxfile>`;
  }
}

function rnd(n: number) {
  return Math.round(n);
}

function esc(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const entityStyle = 'rounded=0;whiteSpace=wrap;html=1;fillColor=#ffffff;strokeColor=#000000;fontColor=#000000;fontSize=12;fontStyle=1;verticalAlign=middle;';
const attrStyle = 'ellipse;whiteSpace=wrap;html=1;fillColor=#ffffff;strokeColor=#000000;fontColor=#000000;fontSize=10;';
const relStyle = 'rhombus;whiteSpace=wrap;html=1;fillColor=#ffffff;strokeColor=#000000;fontColor=#000000;fontSize=10;';
const lineStyle = 'endArrow=none;html=1;rounded=0;strokeColor=#000000;fontColor=#000000;fontSize=11;fontStyle=1;';

const titleStyle = 'text;html=1;align=center;verticalAlign=middle;fontFamily=Georgia;fontSize=20;fontStyle=2;fontColor=#000000;';

function title(xml: Xml, text: string, y: number) {
  xml.vertex(text, titleStyle, 1700, y, 2400, 50);
}

function erd() {
  const xml = new Xml();
  const ids = new Map<string, string>();

  for (const e of entities) {
    const centerId = xml.vertex(e.name, entityStyle, e.x - 90, e.y - 26, 180, 52);
    ids.set(e.name, centerId);
    e.attrs.forEach((attr, i) => {
      const per = 4;
      const row = Math.floor(i / per);
      const inRow = Math.min(per, e.attrs.length - row * per);
      const col = i % per;
      const x = e.x - ((inRow - 1) * 140) / 2 + col * 140 - 65;
      const y = e.y - 95 - row * 84 - 22;
      const isPk = e.pk.includes(attr);
      xml.vertex(isPk ? `<u>${attr}</u>` : attr, attrStyle, x, y, 130, 44);
    });
  }

  for (const r of relations) {
    const diamond = xml.vertex(r.label, relStyle, r.x - 70, r.y - 35, 140, 70);
    xml.edge(ids.get(r.a)!, diamond, r.ca, lineStyle);
    xml.edge(diamond, ids.get(r.b)!, r.cb, lineStyle);
  }

  title(xml, 'Gambar 3.3 Entity Relationship Diagram', 4150);
  return xml.file('ERD JuraganPC');
}

function transform() {
  const xml = new Xml();
  const ids = new Map<string, string>();
  const groupStyle = 'rounded=1;whiteSpace=wrap;html=1;dashed=1;fillColor=none;strokeColor=#e06666;strokeWidth=1;';
  const nameStyle = entityStyle;
  const textStyle = 'text;html=1;align=left;verticalAlign=middle;fontSize=10;fontColor=#000000;';

  for (const e of entities) {
    const cols = 3;
    const rowCount = Math.ceil(e.attrs.length / cols);
    const width = 420;
    const height = 74 + rowCount * 24;
    xml.vertex('', groupStyle, e.x - width / 2, e.y - 34, width, height);
    ids.set(e.name, xml.vertex(e.name, nameStyle, e.x - 80, e.y - 24, 160, 44));
    e.attrs.forEach((attr, i) => {
      const row = Math.floor(i / cols);
      const col = i % cols;
      const x = e.x - width / 2 + 12 + col * 135;
      const y = e.y + 26 + row * 24;
      const label = e.pk.includes(attr) ? `<u>${attr}</u>` : e.fk.includes(attr) ? `${attr} (FK)` : attr;
      xml.vertex(label, textStyle, x, y, 130, 20);
    });
  }

  for (const r of relations) {
    const diamond = xml.vertex(r.label, relStyle, r.x - 70, r.y - 30, 140, 60);
    xml.edge(ids.get(r.a)!, diamond, r.ca, lineStyle);
    xml.edge(diamond, ids.get(r.b)!, r.cb, lineStyle);
  }

  title(xml, 'Gambar 3.4 Transformasi ERD ke LRS', 4150);
  return xml.file('Transformasi ERD ke LRS JuraganPC');
}

const lrsLayout: Record<string, [number, number]> = {
  OTP: [600, 500], USERS: [1300, 500], BUILD: [2000, 500], BUILD_ITEM: [2700, 500], COMPONENTS: [3400, 500],
  CUSTOMER_META: [600, 1300], CUSTOMER_ADDRESS: [1300, 1300], ORDERS: [2000, 1300], ORDER_ITEM: [2700, 1300], WAREHOUSE_STOCK: [3400, 1300],
  AUDIT_LOG: [600, 2100], PAYMENT: [1300, 2100], STATUS_HISTORY: [2000, 2100], REFUND: [2700, 2100], WAREHOUSES: [3400, 2100],
  SETTINGS: [600, 2900], SUPPLIERS: [1300, 2900], PURCHASE_ORDERS: [2000, 2900], PURCHASE_ITEM: [2700, 2900],
};

function lrs() {
  const xml = new Xml();
  const ids = new Map<string, string>();
  const boxW = 290;

  for (const e of entities) {
    const [cx, cy] = lrsLayout[e.name];
    const rows = e.attrs.length;
    const h = 42 + rows * 17;
    const rowsHtml = e.attrs
      .map((attr) => {
        const tag = e.pk.includes(attr) ? '<b>PK</b> ' : e.fk.includes(attr) ? '<b>FK</b> ' : '';
        const name = e.pk.includes(attr) ? `<u>${attr}</u>` : attr;
        return `<div style="text-align:left;line-height:17px">${tag}${name}</div>`;
      })
      .join('');
    const html = `<div style="text-align:center;font-weight:bold;border-bottom:1px solid #000;padding-bottom:3px;margin-bottom:3px">${e.name}</div>${rowsHtml}`;
    const style = 'rounded=0;whiteSpace=wrap;html=1;align=left;verticalAlign=top;spacing=5;fontSize=11;fillColor=#ffffff;strokeColor=#000000;';
    ids.set(e.name, xml.vertex(html, style, cx - boxW / 2, cy, boxW, h));
  }

  const lrsEdge = 'edgeStyle=entityRelationEdgeStyle;html=1;startArrow=ERone;endArrow=ERmany;strokeColor=#000000;fontColor=#000000;fontSize=10;';
  for (const r of relations) {
    xml.edge(ids.get(r.a)!, ids.get(r.b)!, `${r.ca} : ${r.cb}`, lrsEdge);
  }

  title(xml, 'Gambar 3.5 Perancangan LRS', 3650);
  return xml.file('LRS JuraganPC');
}

mkdirSync('docs/diagrams', { recursive: true });
writeFileSync('docs/diagrams/01-erd-juraganpc.drawio', erd());
writeFileSync('docs/diagrams/02-transformasi-lrs-juraganpc.drawio', transform());
writeFileSync('docs/diagrams/03-lrs-juraganpc.drawio', lrs());
console.log('OK: 3 file ditulis ke docs/diagrams');
