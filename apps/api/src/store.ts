import { Injectable, Logger } from '@nestjs/common';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMPONENTS, PRESETS, presetItems, type Component } from '@juraganpc/catalog';
import { loadState, saveState, supabaseEnabled } from './supabase.ts';
import { hashPassword } from './password.ts';

/** Sandi akun demo: demo123. Hanya dipakai di data contoh. */
const DEMO_PASSWORD_HASH = hashPassword('demo123');

/** Email tetap untuk akun demo, agar data lama ikut pindah. */
const DEMO_EMAILS: Record<string, string> = {
  'u-customer': 'customer@demo.juraganpc.id',
  'u-staff': 'staff@demo.juraganpc.id',
  'u-owner': 'owner@demo.juraganpc.id',
};

export type Role = 'customer' | 'staff' | 'owner';
export type OrderStatus =
  | 'menunggu'
  | 'dibayar'
  | 'diproses'
  | 'dikirim'
  | 'selesai'
  | 'batal'
  | 'direfund'
  | 'retur';
export type PaymentMethod = 'cash' | 'midtrans';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  active?: boolean;
  passwordHash?: string;
  twoFactorSecret?: string;
  twoFactorPending?: string;
  twoFactorEnabled?: boolean;
  createdAt: string;
}

export interface Warehouse {
  id: string;
  name: string;
  address: string;
}

export interface CustomProduct {
  id: string;
  category: string;
  brand: string;
  model: string;
  price: number;
  tier: string;
  specs: Record<string, string | number | string[]>;
}

export interface OrderItem {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  qty: number;
}

export interface Refund {
  amount: number;
  reason: string;
  at: string;
  by: string;
}

export interface PaymentPart {
  method: 'cash' | 'transfer' | 'midtrans';
  amount: number;
}

export interface StatusEvent {
  status: OrderStatus;
  at: string;
  by?: string;
  note?: string;
}

export interface Supplier {
  id: string;
  name: string;
  contact: string;
  phone: string;
  address: string;
}

export interface PurchaseItem {
  componentId: string;
  name: string;
  qty: number;
  cost: number;
}

export interface PurchaseOrder {
  id: string;
  code: string;
  supplierId: string;
  status: 'draft' | 'diterima' | 'batal';
  items: PurchaseItem[];
  total: number;
  createdAt: string;
  receivedAt?: string;
}

export interface CustomerAddress {
  id: string;
  label: string;
  address: string;
}

export interface CustomerMeta {
  key: string;
  notes: string;
  tags: string[];
  addresses: CustomerAddress[];
}

export interface Order {
  id: string;
  code: string;
  userId?: string;
  customer: { name: string; phone: string; email?: string; address?: string };
  items: OrderItem[];
  total: number;
  method: PaymentMethod;
  status: OrderStatus;
  channel: 'online' | 'pos';
  warehouseId?: string;
  staffName?: string;
  subtotal?: number;
  discount?: number;
  coupon?: string;
  shipping?: number;
  taxPercent?: number;
  tax?: number;
  payments?: PaymentPart[];
  cashReceived?: number;
  change?: number;
  paymentRef?: string;
  qrString?: string;
  vaNumber?: string;
  vaBank?: string;
  note?: string;
  statusHistory?: StatusEvent[];
  courier?: string;
  tracking?: string;
  cancelReason?: string;
  refund?: Refund;
  archived?: boolean;
  createdAt: string;
  paidAt?: string;
}

export interface Build {
  id: string;
  userId: string;
  name: string;
  itemIds: string[];
  total: number;
  createdAt: string;
}

export interface Settings {
  logoUrl: string;
  location: string;
  storeName: string;
  tagline: string;
  whatsapp: string;
  bankAccount: string;
  taxPercent: number;
  shippingFlat: number;
  monthlyTarget: number;
  openHours: string;
  currency: string;
  receiptFooter: string;
  reportSchedule: 'off' | 'daily' | 'weekly';
  reportEmail: string;
  retentionDays: number;
  lastReportAt?: string;
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
}

export interface StoredPreset {
  slug: string;
  name: string;
  tagline: string;
  tier: 'low' | 'mid' | 'high' | 'sultan';
  items: { category: string; id: string }[];
  published: boolean;
  priceMode: 'dynamic' | 'fixed';
  fixedTotal?: number;
  versions: { at: string; total: number; itemCount: number; by: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface PricePoint {
  id: string;
  at: string;
  price: number;
}

export interface Db {
  components: Record<string, { stock: number; price: number; cost?: number }>;
  users: User[];
  builds: Build[];
  orders: Order[];
  otps: Record<string, { code: string; expiresAt: number; attempts: number; verifiedAt?: number }>;
  warehouses: Warehouse[];
  warehouseStock: Record<string, Record<string, number>>;
  settings: Settings;
  audit: AuditEntry[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  customerMeta: CustomerMeta[];
  customProducts: CustomProduct[];
  presets: StoredPreset[];
  coupons: { code: string; percent: number; active: boolean }[];
  newsletter: { email: string; at: string }[];
  images: Record<string, string>;
  priceHistory: PricePoint[];
  counter: number;
}

const MAIN_WAREHOUSE = 'wh-main';

/** HPP awal: 82% dari harga jual, jadi margin kotor 18% seperti data demo lama. */
export function defaultCost(price: number): number {
  return Math.round(price * 0.82);
}

const DEMO_USERS: User[] = [
  { id: 'u-customer', name: 'Budi Santoso', email: 'customer@demo.juraganpc.id', role: 'customer', active: true, createdAt: new Date().toISOString() },
  { id: 'u-staff', name: 'Sari Wulandari', email: 'staff@demo.juraganpc.id', role: 'staff', active: true, createdAt: new Date().toISOString() },
  { id: 'u-owner', name: 'Juragan PC', email: 'owner@demo.juraganpc.id', role: 'owner', active: true, createdAt: new Date().toISOString() },
];

export const DEFAULT_SETTINGS: Settings = {
  logoUrl: '',
  location: 'Jl. Mangga Dua Raya 18, Jakarta Utara',
  storeName: 'JuraganPC',
  tagline: 'Rakit PC impian tanpa salah komponen',
  whatsapp: '628567955515',
  bankAccount: 'BCA 1234567890 a.n. JuraganPC',
  taxPercent: 11,
  shippingFlat: 25_000,
  monthlyTarget: 50_000_000,
  openHours: 'Senin-Sabtu 09.00-20.00 WIB',
  currency: 'IDR',
  receiptFooter: 'Terima kasih sudah berbelanja di JuraganPC.',
  reportSchedule: 'off',
  reportEmail: '',
  retentionDays: 365,
};

function findComponent(model: string) {
  const found = COMPONENTS.find((c) => `${c.brand} ${c.model}`.toLowerCase().includes(model.toLowerCase()));
  if (!found) throw new Error(`Komponen seed tidak ditemukan: ${model}`);
  return found;
}

function makeItems(models: string[]): OrderItem[] {
  return models.map((model) => {
    const c = findComponent(model);
    return { id: c.id, name: `${c.brand} ${c.model}`, brand: c.brand, category: c.category, price: c.price, qty: 1 };
  });
}

function daysAgo(days: number, hour = 10): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
}

function seedOrders(): Order[] {
  const preset = (slug: string) => presetItems(PRESETS.find((p) => p.slug === slug)!);
  const toItems = (models: string[]) => makeItems(models);
  const midModels = preset('mid-end').map((c) => c.model);
  const lowModels = preset('low-end').map((c) => c.model);
  const highModels = preset('high-end').map((c) => c.model);

  const rows: Omit<Order, 'id' | 'code' | 'total'>[] = [
    {
      customer: { name: 'Budi Santoso', phone: '081234567890', email: 'budi@demo.juraganpc.id', address: 'Jl. Melati 12, Jakarta Selatan' },
      items: toItems(midModels),
      method: 'cash',
      status: 'selesai',
      channel: 'online',
      warehouseId: MAIN_WAREHOUSE,
      userId: 'u-customer',
      staffName: 'Sari Wulandari',
      createdAt: daysAgo(0, 9),
      paidAt: daysAgo(0, 9),
    },
    {
      customer: { name: 'Rina Kartika', phone: '081298765432', email: 'rina@example.com', address: 'Jl. Kenanga 3, Bandung' },
      items: toItems(highModels),
      method: 'midtrans',
      status: 'dibayar',
      channel: 'online',
      warehouseId: 'wh-bandung',
      createdAt: daysAgo(1, 14),
      paidAt: daysAgo(1, 14),
      paymentRef: 'MIDTRANS-SEED-002',
    },
    {
      customer: { name: 'Andi Pratama', phone: '085211112222', address: 'Jl. Merdeka 8, Surabaya' },
      items: toItems(lowModels),
      method: 'cash',
      status: 'diproses',
      channel: 'online',
      warehouseId: MAIN_WAREHOUSE,
      staffName: 'Sari Wulandari',
      createdAt: daysAgo(2, 11),
    },
    {
      customer: { name: 'Siti Aulia', phone: '082133334444', email: 'siti@example.com' },
      items: toItems(['Ryzen 5 7600', 'B650M Gaming Plus', 'Vengeance 32GB DDR5', 'RTX 5060 Ti 16GB', 'SN850X 1TB']),
      method: 'cash',
      status: 'selesai',
      channel: 'pos',
      warehouseId: MAIN_WAREHOUSE,
      staffName: 'Sari Wulandari',
      cashReceived: 15_000_000,
      createdAt: daysAgo(3, 16),
    },
    {
      customer: { name: 'Dimas Saputra', phone: '081377778888', address: 'Jl. Pahlawan 21, Semarang' },
      items: toItems(['Ryzen 7 9800X3D', 'TUF Gaming B850M-Plus', 'Trident Z5 Neo 32GB', 'RTX 5070 Ti 16GB', '990 Pro 2TB', 'Focus GX-850', 'O11 Dynamic EVO', 'Liquid Freezer III 360']),
      method: 'midtrans',
      status: 'dikirim',
      channel: 'online',
      warehouseId: MAIN_WAREHOUSE,
      courier: 'JNE REG',
      tracking: 'JNE2026000123',
      createdAt: daysAgo(4, 13),
      paidAt: daysAgo(4, 13),
      paymentRef: 'MIDTRANS-SEED-005',
    },
    {
      customer: { name: 'Nadia Putri', phone: '081255556666', email: 'nadia@example.com' },
      items: toItems(['Logitech G Pro X TKL', 'Razer DeathAdder V3', 'LG 27GP850-B']),
      method: 'midtrans',
      status: 'menunggu',
      channel: 'online',
      warehouseId: 'wh-bandung',
      createdAt: daysAgo(5, 10),
    },
  ];

  return rows.map((row, index) => {
    const total = row.items.reduce((sum, item) => sum + item.price * item.qty, 0);
    return {
      ...row,
      id: `seed-order-${index + 1}`,
      code: `JP-2026-${String(index + 1).padStart(4, '0')}`,
      total,
      change: row.cashReceived ? row.cashReceived - total : undefined,
    };
  });
}

function defaultWarehouses(): Warehouse[] {
  return [
    { id: MAIN_WAREHOUSE, name: 'Gudang Utama Jakarta', address: 'Jl. Mangga Dua Raya 18, Jakarta Utara' },
    { id: 'wh-bandung', name: 'Cabang Bandung', address: 'Jl. Asia Afrika 112, Bandung' },
  ];
}

@Injectable()
export class StoreService {
  private readonly logger = new Logger(StoreService.name);
  private file = resolve(dirname(fileURLToPath(import.meta.url)), '../data/db.json');
  private readonly listeners = new Set<() => void>();
  db!: Db;

  constructor() {
    this.load();
    if (supabaseEnabled()) void this.hydrate();
  }

  private seed(): Db {
    const orders = seedOrders();
    const components = Object.fromEntries(
      COMPONENTS.map((c) => [c.id, { stock: c.stock, price: c.price, cost: defaultCost(c.price) }]),
    );
    // Bagi stok awal ke dua gudang agar multi gudang langsung terlihat.
    const warehouseStock: Record<string, Record<string, number>> = { [MAIN_WAREHOUSE]: {}, 'wh-bandung': {} };
    for (const component of COMPONENTS) {
      const bandung = Math.floor(component.stock / 3);
      warehouseStock['wh-bandung'][component.id] = bandung;
      warehouseStock[MAIN_WAREHOUSE][component.id] = component.stock - bandung;
    }
    return {
      components,
      users: [
        ...DEMO_USERS.map((user) => ({ ...user, passwordHash: DEMO_PASSWORD_HASH })),
        ...orders
          .filter((o) => o.customer.email && !DEMO_USERS.some((u) => u.email === o.customer.email))
          .map((o, i) => ({
            id: `u-seed-${i + 1}`,
            name: o.customer.name,
            email: o.customer.email!,
            role: 'customer' as Role,
            active: true,
            createdAt: o.createdAt,
          })),
      ],
      builds: [
        {
          id: 'build-seed-1',
          userId: 'u-customer',
          name: 'Rencana Sultan 2026',
          itemIds: presetItems(PRESETS.find((p) => p.slug === 'sultan')!).map((c) => c.id),
          total: presetItems(PRESETS.find((p) => p.slug === 'sultan')!).reduce((s, c) => s + c.price, 0),
          createdAt: daysAgo(2, 20),
        },
      ],
      orders,
      otps: {},
      warehouses: defaultWarehouses(),
      warehouseStock,
      settings: { ...DEFAULT_SETTINGS },
      audit: [
        { id: 'audit-seed-1', at: daysAgo(1, 9), actor: 'Juragan PC', action: 'seed', detail: 'Data demo dimuat.' },
      ],
      suppliers: [
        { id: 'sup-1', name: 'PT Sinar Komputer', contact: 'Andi Wijaya', phone: '0215550101', address: 'Jakarta' },
        { id: 'sup-2', name: 'CV Digital Nusantara', contact: 'Maya Sari', phone: '0225550202', address: 'Bandung' },
        { id: 'sup-3', name: 'PT Peripheral Jaya', contact: 'Rudi Hartono', phone: '0315550303', address: 'Surabaya' },
      ],
      purchaseOrders: [],
      customerMeta: [],
      customProducts: [],
      presets: [],
      coupons: [
        { code: 'HEMAT10', percent: 10, active: true },
        { code: 'JURAGAN5', percent: 5, active: true },
      ],
      newsletter: [],
      images: {},
      priceHistory: [],
      counter: orders.length,
    };
  }

  /** Lengkapi data lama agar cocok dengan bentuk terbaru. */
  private normalize(db: Db): Db {
    const next = { ...this.seed(), ...db } as Db;
    next.components = db.components ?? next.components;
    const demoEmails = new Set(DEMO_USERS.map((user) => user.email));
    next.users = (db.users ?? next.users).map((u) => {
      const email = DEMO_EMAILS[u.id] ?? u.email;
      return {
        active: true,
        ...u,
        email,
        ...(u.passwordHash || !demoEmails.has(email) ? {} : { passwordHash: DEMO_PASSWORD_HASH }),
      };
    });
    next.builds = db.builds ?? [];
    next.orders = (db.orders ?? next.orders).map((o) => ({ warehouseId: MAIN_WAREHOUSE, ...o }));
    next.otps = db.otps ?? {};
    next.warehouses = db.warehouses?.length ? db.warehouses : defaultWarehouses();
    next.settings = { ...DEFAULT_SETTINGS, ...(db.settings ?? {}) };
    next.audit = db.audit ?? [];
    next.suppliers = db.suppliers ?? next.suppliers;
    next.purchaseOrders = db.purchaseOrders ?? [];
    next.customerMeta = (db.customerMeta ?? []).map((meta) => ({ ...meta, addresses: meta.addresses ?? [] }));
    next.customProducts = db.customProducts ?? [];
    next.presets = db.presets ?? [];
    next.coupons = db.coupons ?? next.coupons;
    next.newsletter = db.newsletter ?? [];
    next.images = db.images ?? {};
    next.priceHistory = db.priceHistory ?? [];
    next.counter = db.counter ?? next.orders.length;
    if (!db.warehouseStock) {
      const stock: Record<string, Record<string, number>> = {};
      for (const warehouse of next.warehouses) stock[warehouse.id] = {};
      for (const [id, row] of Object.entries(next.components)) stock[MAIN_WAREHOUSE][id] = row.stock;
      next.warehouseStock = stock;
    } else {
      next.warehouseStock = db.warehouseStock;
    }
    return next;
  }

  private load() {
    if (existsSync(this.file)) {
      try {
        this.db = this.normalize(JSON.parse(readFileSync(this.file, 'utf8')) as Db);
        this.snapshotPrices();
        this.save();
        return;
      } catch {
        this.logger.warn('Berkas db.json rusak, memakai data seed baru.');
      }
    }
    this.db = this.seed();
    this.snapshotPrices();
    this.save();
  }

  /** Catat satu titik harga komponen. */
  recordPrice(id: string, price: number) {
    this.db.priceHistory.push({ id, at: new Date().toISOString(), price });
    const entries = this.db.priceHistory.filter((point) => point.id === id);
    if (entries.length > 120) {
      const drop = new Set(entries.slice(0, entries.length - 120).map((point) => `${point.at}|${point.price}`));
      this.db.priceHistory = this.db.priceHistory.filter(
        (point) => point.id !== id || !drop.has(`${point.at}|${point.price}`),
      );
    }
    if (this.db.priceHistory.length > 6000) {
      this.db.priceHistory = this.db.priceHistory.slice(-6000);
    }
  }

  /** Simpan harga harian sekali per hari untuk semua komponen. */
  private snapshotPrices() {
    const today = new Date().toISOString().slice(0, 10);
    for (const component of this.allComponents()) {
      const entries = this.db.priceHistory.filter((point) => point.id === component.id);
      const latest = entries[entries.length - 1];
      if (!latest || latest.at.slice(0, 10) !== today) {
        this.db.priceHistory.push({
          id: component.id,
          at: new Date().toISOString(),
          price: this.priceOf(component.id),
        });
      }
    }
  }

  /** Ambil snapshot Supabase lalu pakai bila lebih baru. */
  private async hydrate() {
    const remote = await loadState<Db>();
    if (!remote) {
      saveState(this.db);
      return;
    }
    this.db = this.normalize(remote);
    this.snapshotPrices();
    this.logger.log('State dimuat dari Supabase (app_state).');
    this.saveLocal();
  }

  private saveLocal() {
    mkdirSync(dirname(this.file), { recursive: true });
    writeFileSync(this.file, JSON.stringify(this.db, null, 2));
  }

  save() {
    this.saveLocal();
    saveState(this.db);
    for (const listener of this.listeners) {
      try {
        listener();
      } catch (error) {
        this.logger.warn(`Pendengar perubahan gagal: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  /** Daftar pendengar perubahan state. Kembalikan fungsi untuk berhenti berlangganan. */
  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  stockOf(id: string, warehouseId?: string): number {
    if (warehouseId) return this.db.warehouseStock[warehouseId]?.[id] ?? 0;
    const perWarehouse = Object.values(this.db.warehouseStock).reduce((sum, row) => sum + (row[id] ?? 0), 0);
    return perWarehouse || (this.db.components[id]?.stock ?? 0);
  }

  allComponents(): Component[] {
    const custom = this.db.customProducts.map((product) => ({
      ...product,
      price: this.priceOf(product.id),
      stock: this.stockOf(product.id),
    })) as unknown as Component[];
    return [...COMPONENTS, ...custom];
  }

  priceOf(id: string): number {
    return this.db.components[id]?.price ?? COMPONENTS.find((c) => c.id === id)?.price ?? 0;
  }

  /** HPP (harga pokok) per SKU. Bila belum diatur, pakai 82% dari harga jual. */
  costOf(id: string): number {
    const cost = this.db.components[id]?.cost;
    return cost === undefined ? defaultCost(this.priceOf(id)) : cost;
  }

  /** Laba kotor dari sekumpulan item: harga jual dikurangi HPP per SKU. */
  marginOf(items: { id: string; price: number; qty: number }[]): number {
    return items.reduce((sum, item) => sum + (item.price - this.costOf(item.id)) * item.qty, 0);
  }

  nextOrderCode(): string {
    this.db.counter += 1;
    return `JP-${new Date().getFullYear()}-${String(this.db.counter).padStart(4, '0')}`;
  }

  private recalcTotal(id: string) {
    const row = this.db.components[id];
    if (!row) return;
    row.stock = Object.values(this.db.warehouseStock).reduce((sum, stock) => sum + (stock[id] ?? 0), 0);
  }

  decrementStock(items: OrderItem[], warehouseId: string = MAIN_WAREHOUSE) {
    const stock = this.db.warehouseStock[warehouseId] ?? (this.db.warehouseStock[warehouseId] = {});
    for (const item of items) {
      stock[item.id] = Math.max(0, (stock[item.id] ?? 0) - item.qty);
      this.recalcTotal(item.id);
    }
    this.save();
  }

  restoreStock(items: OrderItem[], warehouseId: string = MAIN_WAREHOUSE) {
    const stock = this.db.warehouseStock[warehouseId] ?? (this.db.warehouseStock[warehouseId] = {});
    for (const item of items) {
      stock[item.id] = (stock[item.id] ?? 0) + item.qty;
      this.recalcTotal(item.id);
    }
    this.save();
  }

  transferStock(from: string, to: string, componentId: string, qty: number) {
    const source = this.db.warehouseStock[from];
    const target = this.db.warehouseStock[to];
    if (!source || !target) throw new Error('Gudang tidak ditemukan.');
    const amount = Math.max(1, Math.round(qty));
    if ((source[componentId] ?? 0) < amount) throw new Error('Stok gudang asal tidak cukup.');
    source[componentId] = (source[componentId] ?? 0) - amount;
    target[componentId] = (target[componentId] ?? 0) + amount;
    this.save();
  }

  /** Tambah riwayat status pesanan. */
  pushStatus(order: Order, status: OrderStatus, by?: string, note?: string) {
    order.statusHistory = order.statusHistory ?? [];
    order.statusHistory.push({ status, at: new Date().toISOString(), by, note });
  }

  audit(actor: string, action: string, detail: string) {
    this.db.audit.unshift({
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      at: new Date().toISOString(),
      actor,
      action,
      detail,
    });
    this.db.audit = this.db.audit.slice(0, 500);
    this.save();
  }

  userById(id: string): User | undefined {
    return this.db.users.find((u) => u.id === id);
  }

  upsertUser(email: string, name: string, role: Role = 'customer'): User {
    const found = this.db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (found) {
      if (name && !found.name) {
        found.name = name;
        this.save();
      }
      return found;
    }
    const user: User = {
      id: `u-${Date.now()}`,
      name,
      email: email.toLowerCase(),
      role,
      active: true,
      createdAt: new Date().toISOString(),
    };
    this.db.users.push(user);
    this.save();
    return user;
  }

  registerUser(email: string, name: string, passwordHash: string): User {
    const found = this.db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (found?.passwordHash) throw new Error('Email sudah terdaftar. Silakan masuk.');
    if (found) {
      found.name = name || found.name;
      found.passwordHash = passwordHash;
      this.save();
      return found;
    }
    const user: User = {
      id: `u-${Date.now()}`,
      name: name || email.split('@')[0],
      email: email.toLowerCase(),
      role: 'customer',
      active: true,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    this.db.users.push(user);
    this.save();
    return user;
  }

  loginUser(email: string, password: string, verify: (hash: string, password: string) => boolean): User | null {
    const found = this.db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!found || !found.passwordHash) return null;
    if (!verify(found.passwordHash, password)) return null;
    if (found.active === false) return null;
    return found;
  }
}
