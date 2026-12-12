/**
 * Membuat file XMI 2.1 Enterprise Architect lengkap dengan diagram.
 * Format mengikuti ekspor asli EA: <diagram><model package=.../> + elemen dan konektor diagram.
 * Jalankan: bun scripts/generate-ea-xmi.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const dir = join(root, 'docs/ea');
mkdirSync(dir, { recursive: true });

let counter = 0;
const id = (prefix = 'EAID') => `${prefix}_${String(++counter).padStart(6, '0')}_JPC`;

type Attribute = { id: string; raw: string; name: string; type: string };

type Element = {
  id: string;
  type: string;
  name: string;
  sType: string;
  x: number;
  y: number;
  w: number;
  h: number;
  attributes?: Attribute[];
  note?: string;
};

type Connector = {
  id: string;
  type: string;
  source: string;
  target: string;
  name?: string;
  sourceRole?: string;
  targetRole?: string;
  targetMultiplicity?: string;
  eaType?: string;
};

type Diagram = {
  id: string;
  name: string;
  type: string;
  elements: Element[];
  connectors: Connector[];
};

const esc = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const geometry = (el: Element) =>
  `Left=${el.x};Top=${el.y};Right=${el.x + el.w};Bottom=${el.y + el.h};`;

function makeElement(
  key: string,
  name: string,
  type: string,
  sType: string,
  x: number,
  y: number,
  w: number,
  h: number,
  attributes?: string[],
  note?: string,
): Element {
  return {
    id: `EAID_${key}`,
    name,
    type,
    sType,
    x,
    y,
    w,
    h,
    note,
    attributes: attributes?.map((raw) => {
      const [namePart, typePart] = raw.split(':');
      return { id: id('EAID_ATTR'), raw, name: namePart.trim(), type: (typePart ?? '').trim() };
    }),
  };
}

function linkTag(eaType?: string): string {
  if (eaType === 'ControlFlow') return 'ControlFlow';
  if (eaType === 'Sequence') return 'Sequence';
  if (eaType === 'Dependency') return 'Dependency';
  return 'Association';
}

function link(key: string, source: string, target: string, eaType: string, extra: Partial<Connector> = {}): Connector {
  const type =
    eaType === 'Dependency'
      ? 'uml:Dependency'
      : eaType === 'ControlFlow'
        ? 'uml:ControlFlow'
        : eaType === 'Sequence'
          ? 'uml:Message'
          : 'uml:Association';
  return { id: `EAID_LINK_${key}`, type, source, target, eaType, ...extra };
}

/** Bagian UML 2.1 (model). */
function umlElement(el: Element): string {
  const attrs = (el.attributes ?? [])
    .map(
      (a) =>
        `        <ownedAttribute xmi:type="uml:Property" xmi:id="${a.id}" name="${esc(a.name)}" visibility="private"/>`,
    )
    .join('\n');
  return [
    `      <packagedElement xmi:type="${el.type}" xmi:id="${el.id}" name="${esc(el.name)}" visibility="public">`,
    attrs,
    '      </packagedElement>',
  ]
    .filter(Boolean)
    .join('\n');
}

function extensionElement(el: Element, connectorsByElement: Map<string, Connector[]>, localId: number): string {
  const links = connectorsByElement.get(el.id) ?? [];
  const linksXml = links.length
    ? [
        '      <links>',
        ...links.map((c) => `        <${linkTag(c.eaType)} xmi:id="${c.id}" start="${c.source}" end="${c.target}"/>`),
        '      </links>',
      ].join('\n')
    : '';
  const attrs = (el.attributes ?? [])
    .map(
      (a) => [
        '        <attribute xmi:idref="' + a.id + '" name="' + esc(a.name) + '" scope="Private">',
        '          <properties type="' + esc(a.type) + '" collection="false" static="0" duplicates="0" changeability="changeable"/>',
        '          <bounds lower="1" upper="1"/>',
        '          <stereotype/>',
        '          <styleex value="volatile=0;"/>',
        '          <tags/>',
        '          <xrefs/>',
        '        </attribute>',
      ].join('\n'),
    )
    .join('\n');
  return [
    `    <element xmi:idref="${el.id}" xmi:type="${el.type}" name="${esc(el.name)}" scope="public">`,
    `      <model package="PKG_ID" tpos="0" ea_localid="${localId}" ea_eleType="element"/>`,
    `      <properties isSpecification="false" sType="${el.sType}" nType="0" scope="public"${el.note ? ` documentation="${esc(el.note)}"` : ''}/>`,
    '      <project author="JuraganPC" version="1.0" phase="1.0" created="2026-12-12 10:00:00" modified="2026-12-12 10:00:00" complexity="1" status="Proposed"/>',
    '      <code gentype="&lt;none&gt;"/>',
    '      <style appearance="BackColor=-1;BorderColor=-1;BorderWidth=-1;FontColor=-1;VSwimLanes=1;HSwimLanes=1;BorderStyle=0;"/>',
    '      <tags/>',
    '      <xrefs/>',
    `      <extendedProperties tagged="0" package_name="${esc(el.sType)}"/>`,
    attrs ? '      <attributes>' : '',
    attrs,
    attrs ? '      </attributes>' : '',
    linksXml,
    '    </element>',
  ]
    .filter((line) => line !== '')
    .join('\n');
}

function extensionConnector(c: Connector, source: Element, target: Element, sourceId: number, targetId: number, points?: string, seqno?: number): string {
  const eaType = c.eaType ?? 'Association';
  const labels = [
    c.sourceRole ? `lb="${esc(c.sourceRole)}"` : '',
    c.targetRole ? `rb="${esc(c.targetRole)}${c.targetMultiplicity ? ' ' + esc(c.targetMultiplicity) : ''}"` : '',
    c.eaType === 'Sequence' && c.name ? `mt="${esc(c.name + '()')}"` : '',
  ]
    .filter(Boolean)
    .join(' ');
  return [
    `    <connector xmi:idref="${c.id}">`,
    `      <source xmi:idref="${c.source}">`,
    `        <model ea_localid="${sourceId}" type="${source.sType}" name="${esc(source.name)}"/>`,
    '        <role visibility="Public" targetScope="instance"/>',
    '        <type aggregation="none" containment="Unspecified"/>',
    '        <constraints/>',
    '        <modifiers isOrdered="false" changeable="none" isNavigable="false"/>',
    '        <style value="Union=0;Derived=0;AllowDuplicates=0;Owned=0;Navigable=Non-Navigable;"/>',
    '        <documentation/>',
    '        <tags/>',
    '        <xrefs/>',
    '      </source>',
    `      <target xmi:idref="${c.target}">`,
    `        <model ea_localid="${targetId}" type="${target.sType}" name="${esc(target.name)}"/>`,
    '        <role visibility="Public" targetScope="instance"/>',
    '        <type aggregation="none" containment="Unspecified"/>',
    '        <constraints/>',
    '        <modifiers isOrdered="false" changeable="none" isNavigable="true"/>',
    '        <style value="Union=0;Derived=0;AllowDuplicates=0;Owned=0;Navigable=Navigable;"/>',
    '        <documentation/>',
    '        <tags/>',
    '        <xrefs/>',
    '      </target>',
    '      <model ea_localid="' + counter + '"/>',
    `      <properties${c.name ? ` name="${esc(c.name)}"` : ''} ea_type="${eaType}" direction="Source -&gt; Destination"/>`,
    '      <documentation/>',
    `      <appearance linemode="${c.eaType === 'Sequence' ? '1' : '3'}" linecolor="-1" linewidth="0" seqno="${seqno ?? 0}" headStyle="0" lineStyle="0"/>`,
    `      <labels ${labels}/>`,
    points
      ? c.eaType === 'Sequence'
        ? `      <extendedProperties stateflags="Activation=0;ExtendActivationUp=0;" virtualInheritance="0" privatedata1="Synchronous" privatedata2="retval=void;" privatedata3="Call" privatedata4="0" privatedata5="SX=0;SY=-6;EX=0;EY=0;$LLB=;LLT=;LMT=CX=49:CY=13:OX=0:OY=0:HDN=0:BLD=0:ITA=0:UND=0:CLR=-1:ALN=1:DIR=0:ROT=0;LMB=;LRT=;LRB=;IRHS=;ILHS=;" sequence_points="${points}"/>`
        : `      <extendedProperties virtualInheritance="0" sequence_points="${points}"/>`
      : '      <extendedProperties virtualInheritance="0"/>',
    '      <style/>',
    '      <xrefs/>',
    '      <tags/>',
    '    </connector>',
  ].join('\n');
}

function buildXmi(packageName: string, packageKey: string, elements: Element[], connectors: Connector[], diagram: Diagram, umlOverride?: string) {
  const packageId = `EAPK_${packageKey}`;
  const elementById = new Map(elements.map((el) => [el.id, el]));
  const localIds = new Map(elements.map((el, index) => [el.id, index + 10]));

  // Model UML.
  const uml = umlOverride ?? elements.map(umlElement).join('\n');

  // Extension elemen.
  const connectorsByElement = new Map<string, Connector[]>();
  for (const c of connectors) {
    for (const end of [c.source, c.target]) {
      const list = connectorsByElement.get(end) ?? [];
      list.push(c);
      connectorsByElement.set(end, list);
    }
  }
  const extElements = elements
    .map((el, index) => extensionElement(el, connectorsByElement, index + 10).replace('PKG_ID', packageId))
    .join('\n');

  // Extension konektor.
  const extConnectors = connectors
    .map((c, index) => {
      const source = elementById.get(c.source);
      const target = elementById.get(c.target);
      if (!source || !target) throw new Error(`Konektor ${c.id} tanpa ujung`);
      const points =
        c.eaType === 'Sequence'
          ? `PtStartX=${source.x + 80};PtStartY=${100 + index * 40};PtEndX=${target.x + 80};PtEndY=${100 + index * 40};`
          : undefined;
      const seqno = c.eaType === 'Sequence' ? connectors.indexOf(c) + 1 : 0;
      return extensionConnector(c, source, target, localIds.get(source.id) ?? 1, localIds.get(target.id) ?? 2, points, seqno);
    })
    .join('\n');

  // Isi diagram: elemen nyata + konektor sebagai elemen diagram.
  const diagramItems = [
    ...diagram.elements.map(
      (el) => `          <element geometry="${geometry(el)}" subject="${el.id}" seqno="0" style=""/>`,
    ),
    ...diagram.connectors.map(
      (c) => `          <element geometry="SX=0;SY=0;EX=0;EY=0;Path=;" subject="${c.id}" style=";Hidden=0;"/>`,
    ),
  ].join('\n');

  const xmi = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<xmi:XMI xmi:version="2.1" xmlns:uml="http://schema.omg.org/spec/UML/2.1" xmlns:xmi="http://schema.omg.org/spec/XMI/2.1">',
    '  <xmi:Documentation exporter="Enterprise Architect" exporterVersion="6.5"/>',
    '  <uml:Model xmi:type="uml:Model" name="EA_Model" visibility="public">',
    `    <packagedElement xmi:type="uml:Package" xmi:id="${packageId}" name="${esc(packageName)}" visibility="public">`,
    uml.replaceAll('      <', '        <').replaceAll('      </', '        </'),
    '    </packagedElement>',
    '  </uml:Model>',
    '  <xmi:Extension extender="Enterprise Architect" extenderID="6.5">',
    '    <elements>',
    `    <element xmi:idref="${packageId}" xmi:type="uml:Package" name="${esc(packageName)}" scope="public">`,
    '      <model package2="' + packageId + '" package="EAPK_ROOT_JPC" tpos="0" ea_localid="1" ea_eleType="package"/>',
    '      <properties isSpecification="false" sType="Package" nType="0" scope="public"/>',
    '      <project author="JuraganPC" version="1.0" phase="1.0" created="2026-12-12 10:00:00" modified="2026-12-12 10:00:00" complexity="1" status="Proposed"/>',
    '      <packageproperties version="1.0"/>',
    '    </element>',
    extElements,
    '    </elements>',
    '    <connectors>',
    extConnectors,
    '    </connectors>',
    '    <primitivetypes>',
    '      <packagedElement xmi:type="uml:Package" xmi:id="EAPrimitiveTypesPackage" name="EA_PrimitiveTypes_Package" visibility="public"/>',
    '    </primitivetypes>',
    '    <profiles/>',
    '    <diagrams>',
    `      <diagram xmi:id="${diagram.id}">`,
    `        <model package="${packageId}" localID="1" owner="${packageId}"/>`,
    `        <properties name="${esc(diagram.name)}" type="${diagram.type}"/>`,
    '        <project author="JuraganPC" version="1.0" created="2026-12-12 10:00:00" modified="2026-12-12 10:00:00"/>',
    '        <style1 value="ShowPrivate=1;ShowProtected=1;ShowPublic=1;HideRelationships=0;Locked=0;Border=1;HighlightForeign=1;PackageContents=1;ShowDetails=0;Orientation=P;Zoom=100;ShowTags=0;ShowShape=1;ConnectorNotation=UML 2.1;"/>',
    '        <style2 value="ExcludeRTF=0;DocAll=0;HideQuals=0;SeqTopMargin=50;SwimlanesActive=1;MatrixActive=0;Theme=:119;SuppressedCompartments=;"/>',
    '        <swimlanes value="locked=false;orientation=0;width=0;inbar=false;names=false;color=-1;bold=false;"/>',
    '        <matrixitems value="locked=false;matrixactive=false;swimlanesactive=true;kanbanactive=false;width=1;clrLine=0;"/>',
    '        <extendedProperties/>',
    '        <elements>',
    diagramItems,
    '        </elements>',
    '      </diagram>',
    '    </diagrams>',
    '  </xmi:Extension>',
    '</xmi:XMI>',
  ].join('\n');

  const file = `JuraganPC-${packageKey.replace(/_/g, '-').replace('Pkg', '')}.xmi`;
  writeFileSync(join(dir, file), xmi);
  return { file, diagrams: 1, elements: elements.length, connectors: connectors.length };
}

const results: { file: string; diagrams: number; elements: number; connectors: number }[] = [];

/* ------------------------------------------------------------- Use case */
{
  const actors = [
    makeElement('ACT_CUSTOMER', 'Customer', 'uml:Actor', 'Actor', 40, 240, 90, 90),
    makeElement('ACT_STAFF', 'Staff', 'uml:Actor', 'Actor', 40, 470, 90, 90),
    makeElement('ACT_OWNER', 'Owner', 'uml:Actor', 'Actor', 40, 700, 90, 90),
    makeElement('ACT_MIDTRANS', 'Midtrans', 'uml:Actor', 'Actor', 1180, 300, 100, 90),
    makeElement('ACT_RESEND', 'Resend Email', 'uml:Actor', 'Actor', 1180, 470, 100, 90),
  ];
  const uc = (key: string, name: string, x: number, y: number) =>
    makeElement(`UC_${key}`, name, 'uml:UseCase', 'UseCase', x, y, 220, 64);
  const cases = [
    uc('REGISTER', 'Daftar dan verifikasi email', 230, 40),
    uc('LOGIN', 'Masuk akun', 230, 130),
    uc('CATALOG', 'Lihat katalog dan detail produk', 230, 220),
    uc('BUILD', 'Simulasi rakit dan cek kompatibilitas', 230, 310),
    uc('CHECKOUT', 'Checkout dan pilih pengiriman', 230, 400),
    uc('TRACK', 'Pantau status pesanan', 230, 490),
    uc('WISHLIST', 'Kelola wishlist dan rakitan', 230, 580),
    uc('POS', 'Transaksi POS', 560, 40),
    uc('ORDERS', 'Proses pesanan dan retur', 560, 130),
    uc('INVENTORY', 'Kelola inventaris dan gudang', 560, 220),
    uc('CUSTOMERS', 'Kelola pelanggan', 560, 310),
    uc('PAY', 'Bayar pesanan', 560, 400),
    uc('EMAIL', 'Kirim email transaksi', 880, 490),
    uc('DASHBOARD', 'Lihat dashboard dan target', 880, 40),
    uc('REPORTS', 'Lihat laporan penjualan', 880, 130),
    uc('PRESETS', 'Kelola preset dan produk', 880, 220),
    uc('STAFF', 'Kelola staff dan keamanan', 880, 310),
    uc('SETTINGS', 'Atur toko dan integrasi', 880, 400),
  ];
  const links: Connector[] = [
    ...['REGISTER', 'LOGIN', 'CATALOG', 'BUILD', 'CHECKOUT', 'TRACK', 'WISHLIST', 'PAY'].map((k) =>
      link(`C_${k}`, 'EAID_ACT_CUSTOMER', `EAID_UC_${k}`, 'Association'),
    ),
    ...['POS', 'ORDERS', 'INVENTORY', 'CUSTOMERS', 'TRACK', 'PAY'].map((k) =>
      link(`S_${k}`, 'EAID_ACT_STAFF', `EAID_UC_${k}`, 'Association'),
    ),
    ...['DASHBOARD', 'REPORTS', 'PRESETS', 'STAFF', 'SETTINGS'].map((k) =>
      link(`O_${k}`, 'EAID_ACT_OWNER', `EAID_UC_${k}`, 'Association'),
    ),
    link('PAY_MIDTRANS', 'EAID_UC_PAY', 'EAID_ACT_MIDTRANS', 'Association'),
    link('EMAIL_RESEND', 'EAID_UC_EMAIL', 'EAID_ACT_RESEND', 'Association'),
    link('CHECKOUT_PAY', 'EAID_UC_CHECKOUT', 'EAID_UC_PAY', 'Dependency', { name: 'include' }),
  ];
  const diagram: Diagram = {
    id: id('EAID_DG'),
    name: 'Use Case JuraganPC',
    type: 'Use Case',
    elements: [...actors, ...cases],
    connectors: links,
  };
  results.push(buildXmi('JuraganPC - Use Case', 'UseCase', [...actors, ...cases], links, diagram));
}

/* --------------------------------------------------------------- Class */
{
  const cls = (key: string, name: string, x: number, y: number, attrs: string[]) =>
    makeElement(`CLS_${key}`, name, 'uml:Class', 'Class', x, y, 250, 34 + attrs.length * 16, attrs);
  const classes = [
    cls('USER', 'User', 40, 40, ['id: string', 'name: string', 'email: string', 'role: Role', 'passwordHash: string', 'active: boolean', 'twoFactorEnabled: boolean', 'createdAt: string']),
    cls('CUSTOMERMETA', 'CustomerMeta', 40, 290, ['key: string', 'notes: string', 'tags: string[]', 'addresses: CustomerAddress[]']),
    cls('BUILD', 'Build', 40, 440, ['id: string', 'userId: string', 'name: string', 'itemIds: string[]', 'total: number', 'createdAt: string']),
    cls('COMPONENT', 'Component', 40, 610, ['id: string', 'category: Category', 'brand: string', 'model: string', 'price: number', 'tier: Tier', 'stock: number', 'specs: object']),
    cls('ORDER', 'Order', 360, 40, ['id: string', 'code: string', 'userId: string', 'status: OrderStatus', 'method: PaymentMethod', 'channel: string', 'subtotal: number', 'discount: number', 'shipping: number', 'tax: number', 'total: number', 'courier: string', 'tracking: string', 'createdAt: string', 'paidAt: string']),
    cls('ORDERITEM', 'OrderItem', 360, 430, ['id: string', 'name: string', 'brand: string', 'category: string', 'price: number', 'qty: number']),
    cls('PAYMENT', 'PaymentPart', 360, 580, ['method: string', 'amount: number']),
    cls('REFUND', 'Refund', 360, 680, ['amount: number', 'reason: string', 'at: string', 'by: string']),
    cls('WAREHOUSE', 'Warehouse', 700, 40, ['id: string', 'name: string', 'address: string']),
    cls('SUPPLIER', 'Supplier', 700, 180, ['id: string', 'name: string', 'contact: string', 'phone: string', 'address: string']),
    cls('PURCHASEORDER', 'PurchaseOrder', 700, 330, ['id: string', 'code: string', 'supplierId: string', 'status: string', 'total: number', 'receivedAt: string']),
    cls('PRESET', 'StoredPreset', 700, 500, ['slug: string', 'name: string', 'tier: string', 'items: PresetItem[]', 'published: boolean', 'priceMode: string', 'versions: Version[]']),
    cls('CUSTOMPRODUCT', 'CustomProduct', 700, 700, ['id: string', 'category: string', 'brand: string', 'model: string', 'price: number', 'tier: string']),
    cls('COUPON', 'Coupon', 1020, 40, ['code: string', 'percent: number', 'active: boolean']),
    cls('PRICEPOINT', 'PricePoint', 1020, 170, ['id: string', 'at: string', 'price: number']),
    cls('AUDIT', 'AuditEntry', 1020, 290, ['id: string', 'at: string', 'actor: string', 'action: string', 'detail: string']),
    cls('SETTINGS', 'Settings', 1020, 430, ['storeName: string', 'taxPercent: number', 'shippingFlat: number', 'monthlyTarget: number', 'reportSchedule: string', 'retentionDays: number']),
    cls('NEWSLETTER', 'Newsletter', 1020, 620, ['email: string', 'at: string']),
  ];
  const links: Connector[] = [
    link('USER_ORDER', 'EAID_CLS_USER', 'EAID_CLS_ORDER', 'Association', { sourceRole: 'user', targetRole: 'orders', targetMultiplicity: '0..*' }),
    link('USER_BUILD', 'EAID_CLS_USER', 'EAID_CLS_BUILD', 'Association', { sourceRole: 'user', targetRole: 'builds', targetMultiplicity: '0..*' }),
    link('ORDER_ITEM', 'EAID_CLS_ORDER', 'EAID_CLS_ORDERITEM', 'Association', { sourceRole: 'order', targetRole: 'items', targetMultiplicity: '1..*' }),
    link('ORDER_PAYMENT', 'EAID_CLS_ORDER', 'EAID_CLS_PAYMENT', 'Association', { sourceRole: 'order', targetRole: 'payments', targetMultiplicity: '0..*' }),
    link('ORDER_REFUND', 'EAID_CLS_ORDER', 'EAID_CLS_REFUND', 'Association', { sourceRole: 'order', targetRole: 'refund', targetMultiplicity: '0..1' }),
    link('WAREHOUSE_SUPPLIER', 'EAID_CLS_WAREHOUSE', 'EAID_CLS_SUPPLIER', 'Association', { sourceRole: 'warehouse', targetRole: 'suppliers', targetMultiplicity: '0..*' }),
    link('SUPPLIER_PO', 'EAID_CLS_SUPPLIER', 'EAID_CLS_PURCHASEORDER', 'Association', { sourceRole: 'supplier', targetRole: 'orders', targetMultiplicity: '0..*' }),
    link('COMPONENT_CUSTOM', 'EAID_CLS_COMPONENT', 'EAID_CLS_CUSTOMPRODUCT', 'Association', { sourceRole: 'component', targetRole: 'custom', targetMultiplicity: '0..1' }),
    link('COMPONENT_PRICE', 'EAID_CLS_COMPONENT', 'EAID_CLS_PRICEPOINT', 'Association', { sourceRole: 'component', targetRole: 'prices', targetMultiplicity: '0..*' }),
  ];
  const diagram: Diagram = { id: id('EAID_DG'), name: 'Class Diagram Domain JuraganPC', type: 'Logical', elements: classes, connectors: links };
  results.push(buildXmi('JuraganPC - Class Diagram', 'Class', classes, links, diagram));
}

/* ------------------------------------------------------------ Activity */
{
  const action = (key: string, name: string, x: number, y: number, w = 210, h = 56) =>
    makeElement(`ACT_${key}`, name, 'uml:OpaqueAction', 'Action', x, y, w, h);
  const node = (key: string, name: string, x: number, y: number, w: number, h: number, type: string, sType: string) =>
    makeElement(`ACT_${key}`, name, type, sType, x, y, w, h);
  const nodes = [
    node('START', 'Mulai', 600, 30, 40, 40, 'uml:InitialNode', 'Initial'),
    action('OPEN', 'Buka halaman checkout', 550, 110),
    node('LOGIN_CHECK', 'Sudah masuk?', 580, 210, 140, 70, 'uml:DecisionNode', 'Decision'),
    action('LOGIN', 'Masuk atau daftar akun', 280, 220),
    action('VALIDATE', 'Validasi item dan stok', 550, 320),
    node('STOCK_CHECK', 'Stok cukup?', 580, 410, 140, 70, 'uml:DecisionNode', 'Decision'),
    action('ERROR', 'Tampilkan pesan stok', 280, 420),
    action('RESERVE', 'Buat pesanan dan kurangi stok', 550, 520),
    node('METHOD', 'Pilih metode bayar', 580, 610, 140, 70, 'uml:DecisionNode', 'Decision'),
    action('CASH', 'Catat pembayaran tunai', 280, 620),
    action('SNAP', 'Buat transaksi Midtrans', 840, 620),
    node('PAY_CHECK', 'Pembayaran lunas?', 580, 720, 140, 70, 'uml:DecisionNode', 'Decision'),
    action('PAID', 'Ubah status menjadi dibayar', 550, 820),
    action('EMAIL', 'Kirim email status', 550, 920),
    action('DONE', 'Tampilkan halaman sukses', 550, 1020),
    node('END', 'Selesai', 600, 1120, 40, 40, 'uml:ActivityFinalNode', 'Final'),
  ];
  const flows: Connector[] = [
    link('F1', 'EAID_ACT_START', 'EAID_ACT_OPEN', 'ControlFlow'),
    link('F2', 'EAID_ACT_OPEN', 'EAID_ACT_LOGIN_CHECK', 'ControlFlow'),
    link('F3', 'EAID_ACT_LOGIN_CHECK', 'EAID_ACT_LOGIN', 'ControlFlow', { name: 'Tidak' }),
    link('F4', 'EAID_ACT_LOGIN_CHECK', 'EAID_ACT_VALIDATE', 'ControlFlow', { name: 'Ya' }),
    link('F5', 'EAID_ACT_LOGIN', 'EAID_ACT_VALIDATE', 'ControlFlow'),
    link('F6', 'EAID_ACT_VALIDATE', 'EAID_ACT_STOCK_CHECK', 'ControlFlow'),
    link('F7', 'EAID_ACT_STOCK_CHECK', 'EAID_ACT_ERROR', 'ControlFlow', { name: 'Tidak' }),
    link('F8', 'EAID_ACT_ERROR', 'EAID_ACT_OPEN', 'ControlFlow'),
    link('F9', 'EAID_ACT_STOCK_CHECK', 'EAID_ACT_RESERVE', 'ControlFlow', { name: 'Ya' }),
    link('F10', 'EAID_ACT_RESERVE', 'EAID_ACT_METHOD', 'ControlFlow'),
    link('F11', 'EAID_ACT_METHOD', 'EAID_ACT_CASH', 'ControlFlow', { name: 'Tunai' }),
    link('F12', 'EAID_ACT_METHOD', 'EAID_ACT_SNAP', 'ControlFlow', { name: 'Midtrans' }),
    link('F13', 'EAID_ACT_CASH', 'EAID_ACT_PAID', 'ControlFlow'),
    link('F14', 'EAID_ACT_SNAP', 'EAID_ACT_PAY_CHECK', 'ControlFlow'),
    link('F15', 'EAID_ACT_PAY_CHECK', 'EAID_ACT_PAID', 'ControlFlow', { name: 'Ya' }),
    link('F16', 'EAID_ACT_PAY_CHECK', 'EAID_ACT_SNAP', 'ControlFlow', { name: 'Belum' }),
    link('F17', 'EAID_ACT_PAID', 'EAID_ACT_EMAIL', 'ControlFlow'),
    link('F18', 'EAID_ACT_EMAIL', 'EAID_ACT_DONE', 'ControlFlow'),
    link('F19', 'EAID_ACT_DONE', 'EAID_ACT_END', 'ControlFlow'),
  ];
  const umlActivity = [
    '    <packagedElement xmi:type="uml:Activity" xmi:id="EAID_ACTIVITY_CHECKOUT" name="Checkout dan Pembayaran" visibility="public">',
    ...nodes.map((n) => `      <node xmi:type="${n.type}" xmi:id="${n.id}" name="${esc(n.name)}"/>`),
    ...flows.map((f) => `      <edge xmi:type="uml:ControlFlow" xmi:id="${f.id}" source="${f.source}" target="${f.target}"/>`),
    '    </packagedElement>',
  ].join('\n');
  const diagram: Diagram = { id: id('EAID_DG'), name: 'Activity Checkout dan Pembayaran', type: 'Activity', elements: nodes, connectors: flows };
  results.push(buildXmi('JuraganPC - Activity Checkout', 'Activity', nodes, flows, diagram, umlActivity));
}

/* ------------------------------------------------------------ Sequence */
{
  const life = (key: string, name: string, x: number) =>
    makeElement(`LIFE_${key}`, name, 'uml:Sequence', 'Sequence', x, 40, 160, 620);
  const lifelines = [
    life('CUSTOMER', 'Customer', 40),
    life('WEB', 'Web Checkout', 280),
    life('API', 'API OrdersController', 520),
    life('STORE', 'StoreService', 760),
    life('MIDTRANS', 'Midtrans', 1000),
    life('EMAIL', 'Resend Email', 1240),
  ];
  const msg = (key: string, source: string, target: string, name: string) =>
    link(`MSG_${key}`, `EAID_LIFE_${source}`, `EAID_LIFE_${target}`, 'Sequence', { name });
  const messages = [
    msg('1', 'CUSTOMER', 'WEB', 'Isi data dan klik bayar'),
    msg('2', 'WEB', 'API', 'POST /orders'),
    msg('3', 'API', 'STORE', 'buildOrderItems + decrementStock'),
    msg('4', 'STORE', 'API', 'order tersimpan'),
    msg('5', 'API', 'MIDTRANS', 'POST /snap/transactions'),
    msg('6', 'MIDTRANS', 'API', 'token dan redirect_url'),
    msg('7', 'API', 'WEB', '201 order + pembayaran'),
    msg('8', 'WEB', 'CUSTOMER', 'Arahkan ke pembayaran'),
    msg('9', 'MIDTRANS', 'API', 'webhook settlement'),
    msg('10', 'API', 'STORE', 'pushStatus(dibayar)'),
    msg('11', 'API', 'EMAIL', 'sendOrderEmail(status)'),
    msg('12', 'EMAIL', 'CUSTOMER', 'Email status pesanan'),
  ];
  const umlSeq = [
    '    <packagedElement xmi:type="uml:Collaboration" xmi:id="EAID_COLLAB_SEQ" name="EA_Collaboration1" visibility="public">',
    '      <ownedBehavior xmi:type="uml:Interaction" xmi:id="EAID_INTERACT_SEQ" name="EA_Interaction1" visibility="public">',
    ...lifelines.map((l) => `        <lifeline xmi:type="uml:Lifeline" xmi:id="${l.id}" name="${esc(l.name)}" visibility="public" represents="${l.id}_REP"/>`),
    ...messages.map((m, i) => `        <fragment xmi:type="uml:OccurrenceSpecification" xmi:id="EAID_FR_S_${i}" covered="${m.source}"/>`),
    ...messages.map((m, i) => `        <fragment xmi:type="uml:OccurrenceSpecification" xmi:id="EAID_FR_R_${i}" covered="${m.target}"/>`),
    ...messages.map((m, i) => `        <message xmi:type="uml:Message" xmi:id="${m.id}" name="${esc(m.name ?? '')}" messageKind="complete" messageSort="synchCall" sendEvent="EAID_FR_S_${i}" receiveEvent="EAID_FR_R_${i}"/>`),
    '      </ownedBehavior>',
    ...lifelines.map((l) => `      <ownedAttribute xmi:type="uml:Property" xmi:id="${l.id}_REP"/>`),
    '    </packagedElement>',
  ].join('\n');
  const diagram: Diagram = { id: id('EAID_DG'), name: 'Sequence Checkout dan Pembayaran', type: 'Sequence', elements: lifelines, connectors: messages };
  results.push(buildXmi('JuraganPC - Sequence Checkout', 'Sequence', lifelines, messages, diagram, umlSeq));
}

console.log(JSON.stringify(results, null, 2));
