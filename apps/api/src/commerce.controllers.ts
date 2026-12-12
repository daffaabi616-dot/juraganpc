import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Logger,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, COMPONENTS, PRESETS, presetItems } from '@juraganpc/catalog';
import { StoreService, defaultCost, type Order, type OrderItem, type OrderStatus } from './store.ts';
import { readSession, requireOwner, requireSession, requireStaff } from './session.ts';
import { createInvoicePdf } from './invoice.ts';
import { sendEmail, sendOrderEmail } from './email.ts';

const VALID_STATUS: OrderStatus[] = [
  'menunggu',
  'dibayar',
  'diproses',
  'dikirim',
  'selesai',
  'batal',
  'direfund',
];

/** Produk -> tanggal (YYYY-MM-DD) peringatan stok terakhir dikirim. */
const restockAlerted = new Map<string, string>();

function buildOrderItems(
  input: { id: string; qty?: number }[],
  store: StoreService,
  warehouseId: string,
): OrderItem[] {
  const result: OrderItem[] = [];
  for (const { id, qty } of input) {
    const component = store.allComponents().find((c) => c.id === id);
    if (!component) continue;
    const n = Math.max(1, Math.min(Number(qty ?? 1), 20));
    const stock = store.stockOf(id, warehouseId);
    if (stock <= 0) throw new BadRequestException(`${component.brand} ${component.model} sedang habis di gudang ini.`);
    if (n > stock) throw new BadRequestException(`Stok ${component.model} di gudang ini tinggal ${stock}.`);
    result.push({
      id,
      name: `${component.brand} ${component.model}`,
      brand: component.brand,
      category: component.category,
      price: store.priceOf(id),
      qty: n,
    });
  }
  return result;
}

@Controller('orders')
export class OrdersController {
  private readonly logger = new Logger('Orders');

  constructor(private readonly store: StoreService) {}

  @Get()
  list(@Req() req: Request) {
    const session = requireSession(req);
    const orders =
      session.role === 'staff' || session.role === 'owner'
        ? this.store.db.orders
        : this.store.db.orders.filter((o) => o.userId === session.id);
    return [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  @Get('export.csv')
  exportCsv(@Req() req: Request, @Res() res: Response) {
    requireStaff(req);
    const quote = (value: string | number | undefined) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const header = ['Kode', 'Tanggal', 'Pelanggan', 'Telepon', 'Gudang', 'Kanal', 'Metode', 'Status', 'Total'].join(',');
    const rows = [...this.store.db.orders]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((order) =>
        [
          quote(order.code),
          quote(order.createdAt),
          quote(order.customer.name),
          quote(order.customer.phone),
          quote(order.warehouseId ?? ''),
          quote(order.channel),
          quote(order.method),
          quote(order.status),
          order.total,
        ].join(','),
      );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="pesanan-juraganpc.csv"');
    res.end([header, ...rows].join('\n'));
  }

  @Get(':code/invoice')
  invoice(@Req() req: Request, @Param('code') code: string, @Res() res: Response) {
    const session = requireSession(req);
    const order = this.store.db.orders.find((o) => o.code === code || o.id === code);
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan.');
    if (session.role === 'customer' && order.userId !== session.id) {
      throw new NotFoundException('Pesanan tidak ditemukan.');
    }
    const pdf = createInvoicePdf(order, this.store.db.settings.storeName);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="invoice-${order.code}.pdf"`);
    res.end(pdf);
  }

  @Get(':code')
  detail(@Req() req: Request, @Param('code') code: string) {
    const session = requireSession(req);
    const order = this.store.db.orders.find((o) => o.code === code || o.id === code);
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan.');
    if (session.role === 'customer' && order.userId !== session.id) {
      throw new NotFoundException('Pesanan tidak ditemukan.');
    }
    return order;
  }

  @Post()
  create(
    @Req() req: Request,
    @Body()
    body: {
      items?: { id: string; qty?: number }[];
      customer?: { name?: string; phone?: string; email?: string; address?: string };
      method?: 'cash' | 'midtrans';
      channel?: 'online' | 'pos';
      warehouseId?: string;
      discount?: number;
      taxPercent?: number;
      payments?: { method: 'cash' | 'transfer' | 'midtrans'; amount: number }[];
      couponCode?: string;
      note?: string;
    },
  ) {
    const session = readSession(req);
    if (body.channel !== 'pos' && (!session || session.role !== 'customer')) {
      throw new UnauthorizedException('Silakan masuk ke akun customer untuk checkout.');
    }
    if (!body.items?.length) throw new BadRequestException('Pesanan tanpa item.');
    if (!body.customer?.name || !body.customer?.phone) {
      throw new BadRequestException('Nama dan nomor telepon wajib diisi.');
    }
    const warehouseId = body.warehouseId ?? this.store.db.warehouses[0]?.id ?? 'wh-main';
    if (!this.store.db.warehouses.some((w) => w.id === warehouseId)) {
      throw new BadRequestException('Gudang tidak ditemukan.');
    }
    const items = buildOrderItems(body.items, this.store, warehouseId);
    if (!items.length) throw new BadRequestException('Semua item tidak valid.');
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const couponCode = (body.couponCode ?? '').trim().toUpperCase();
    const coupon = couponCode
      ? this.store.db.coupons.find((row) => row.code === couponCode && row.active)
      : undefined;
    if (couponCode && !coupon) throw new BadRequestException('Kode kupon tidak valid.');
    const discount = coupon
      ? Math.round((subtotal * coupon.percent) / 100)
      : Math.min(subtotal, Math.max(0, Math.round(Number(body.discount ?? 0))));
    const taxPercent = Math.max(0, Math.min(100, Number(body.taxPercent ?? 0)));
    const tax = Math.round(((subtotal - discount) * taxPercent) / 100);
    const channel = body.channel === 'pos' ? 'pos' : 'online';
    const shipping = channel === 'online' ? Math.max(0, Math.round(this.store.db.settings.shippingFlat)) : 0;
    const total = subtotal - discount + tax + shipping;
    const method = body.method === 'midtrans' ? 'midtrans' : 'cash';
    const payments = (body.payments ?? [])
      .filter((part) => Number(part.amount) > 0)
      .map((part) => ({
        method: part.method === 'transfer' ? 'transfer' : part.method === 'midtrans' ? 'midtrans' : 'cash',
        amount: Math.round(Number(part.amount)),
      })) as Order['payments'];
    const finalPayments = payments?.length
      ? payments
      : method === 'cash'
        ? [{ method: 'cash' as const, amount: total }]
        : [];
    const paidTotal = finalPayments.reduce((sum, part) => sum + part.amount, 0);
    const cashReceived = finalPayments
      .filter((part) => part.method === 'cash')
      .reduce((sum, part) => sum + part.amount, 0);
    const change = paidTotal > total ? paidTotal - total : 0;
    const isPaid = finalPayments.length ? paidTotal >= total : method === 'cash';
    const order: Order = {
      id: `order-${Date.now()}`,
      code: this.store.nextOrderCode(),
      userId: session?.id,
      customer: {
        name: body.customer.name,
        phone: body.customer.phone,
        email: body.customer.email,
        address: body.customer.address,
      },
      items,
      subtotal,
      discount,
      coupon: coupon?.code,
      shipping,
      taxPercent,
      tax,
      total,
      method,
      status: isPaid ? 'dibayar' : 'menunggu',
      channel,
      warehouseId,
      staffName: session?.role === 'staff' || session?.role === 'owner' ? session.name : undefined,
      cashReceived: cashReceived || undefined,
      change: cashReceived ? change : undefined,
      payments: finalPayments,
      note: body.note?.trim() || undefined,
      statusHistory: [
        {
          status: isPaid ? 'dibayar' : 'menunggu',
          at: new Date().toISOString(),
          by: session?.name,
          note: 'Pesanan dibuat',
        },
      ],
      createdAt: new Date().toISOString(),
      paidAt: isPaid ? new Date().toISOString() : undefined,
    };
    this.store.db.orders.push(order);
    this.store.decrementStock(items, warehouseId);
    void sendOrderEmail(order, this.store.db.settings, 'receipt');
    return order;
  }

  @Patch(':id/archive')
  archive(@Req() req: Request, @Param('id') id: string) {
    const session = requireStaff(req);
    const order = this.store.db.orders.find((o) => o.id === id || o.code === id);
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan.');
    order.archived = !order.archived;
    this.store.audit(session.name, order.archived ? 'arsip-pesanan' : 'buka-arsip', order.code);
    this.store.save();
    return { id: order.id, archived: Boolean(order.archived) };
  }

  @Patch(':id/status')
  status(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() body: { status?: OrderStatus; reason?: string; courier?: string; tracking?: string },
  ) {
    const session = requireStaff(req);
    if (!body.status || !VALID_STATUS.includes(body.status)) throw new BadRequestException('Status tidak valid.');
    const order = this.store.db.orders.find((o) => o.id === id || o.code === id);
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan.');
    if (body.status === 'batal' && !body.reason?.trim()) {
      throw new BadRequestException('Alasan pembatalan wajib diisi.');
    }
    if (body.status === 'direfund') {
      throw new BadRequestException('Gunakan tombol refund agar stok dikembalikan.');
    }
    const before = order.status;
    order.status = body.status;
    if (body.status === 'dibayar' && !order.paidAt) order.paidAt = new Date().toISOString();
    if (body.status === 'batal') {
      order.cancelReason = body.reason;
      if (before !== 'batal') this.store.restoreStock(order.items, order.warehouseId);
    }
    if (body.courier) order.courier = body.courier;
    if (body.tracking) order.tracking = body.tracking;
    this.store.pushStatus(
      order,
      body.status,
      session.name,
      body.reason ?? (body.tracking ? `${body.courier ?? 'Kurir'} ${body.tracking}` : undefined),
    );
    this.store.audit(session.name, 'ubah-status', `${order.code}: ${before} -> ${body.status}`);
    this.store.save();
    void sendOrderEmail(order, this.store.db.settings, 'status');
    return order;
  }

  @Post(':id/return')
  retur(@Req() req: Request, @Param('id') id: string, @Body() body: { reason?: string }) {
    const session = requireStaff(req);
    const order = this.store.db.orders.find((o) => o.id === id || o.code === id);
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan.');
    if (!['dikirim', 'selesai'].includes(order.status)) {
      throw new BadRequestException('Retur hanya untuk pesanan yang sudah dikirim atau selesai.');
    }
    if (!body.reason?.trim()) throw new BadRequestException('Alasan retur wajib diisi.');
    order.status = 'retur';
    this.store.restoreStock(order.items, order.warehouseId);
    this.store.pushStatus(order, 'retur', session.name, body.reason.trim());
    this.store.audit(session.name, 'retur', `${order.code}: ${body.reason.trim()}`);
    this.store.save();
    void sendOrderEmail(order, this.store.db.settings, 'status');
    return order;
  }

  @Post(':id/refund')
  refund(@Req() req: Request, @Param('id') id: string, @Body() body: { reason?: string; amount?: number }) {
    const session = requireSession(req);
    if (session.role !== 'owner') throw new ForbiddenException('Refund hanya untuk owner.');
    const order = this.store.db.orders.find((o) => o.id === id || o.code === id);
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan.');
    if (order.status === 'direfund') throw new BadRequestException('Pesanan sudah direfund.');
    if (!['dibayar', 'diproses', 'dikirim', 'selesai'].includes(order.status)) {
      throw new BadRequestException('Hanya pesanan yang sudah dibayar bisa direfund.');
    }
    if (!body.reason?.trim()) throw new BadRequestException('Alasan refund wajib diisi.');
    const amount = Math.min(order.total, Math.max(0, Math.round(Number(body.amount ?? order.total))));
    const before = order.status;
    order.status = 'direfund';
    order.refund = {
      amount,
      reason: body.reason.trim(),
      at: new Date().toISOString(),
      by: session.name,
    };
    this.store.restoreStock(order.items, order.warehouseId);
    this.store.pushStatus(order, 'direfund', session.name, `${body.reason.trim()} (${amount})`);
    this.store.audit(session.name, 'refund', `${order.code} sebesar ${amount}`);
    this.store.save();
    this.logger.log(`Refund ${order.code} dari ${before}: ${amount}`);
    return order;
  }

  @Post(':id/pay-cash')
  payCash(@Req() req: Request, @Param('id') id: string, @Body() body: { received?: number }) {
    const session = requireStaff(req);
    const order = this.store.db.orders.find((o) => o.id === id || o.code === id);
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan.');
    const received = Number(body.received ?? 0);
    if (received < order.total) throw new BadRequestException('Uang diterima kurang dari total.');
    order.method = 'cash';
    order.status = 'dibayar';
    order.cashReceived = received;
    order.change = received - order.total;
    order.staffName = session.name;
    order.paidAt = new Date().toISOString();
    order.payments = [{ method: 'cash', amount: received }];
    this.store.pushStatus(order, 'dibayar', session.name, 'Pembayaran tunai');
    this.store.save();
    return order;
  }
}

@Controller('inventory')
export class InventoryController {
  constructor(private readonly store: StoreService) {}

  @Get()
  list(@Req() req: Request, @Query('warehouse') warehouse?: string) {
    requireStaff(req);
    const active = warehouse ?? this.store.db.warehouses[0]?.id;
    return this.store.allComponents().map((c) => ({
      id: c.id,
      category: c.category,
      categoryLabel: CATEGORIES.find((cat) => cat.key === c.category)?.label ?? c.category,
      brand: c.brand,
      model: c.model,
      price: this.store.priceOf(c.id),
      cost: this.store.costOf(c.id),
      stock: this.store.stockOf(c.id, active),
      totalStock: this.store.stockOf(c.id),
      tier: c.tier,
      image: this.store.db.images[c.id],
    }));
  }

  @Get('products')
  customProducts(@Req() req: Request) {
    requireStaff(req);
    return this.store.db.customProducts;
  }

  @Post('products')
  createProduct(
    @Req() req: Request,
    @Body()
    body: { category?: string; brand?: string; model?: string; price?: number; cost?: number; stock?: number; tier?: string },
  ) {
    const session = requireSession(req);
    if (session.role !== 'owner') throw new ForbiddenException('Hanya owner yang bisa menambah produk.');
    const category = (body.category ?? '').trim();
    const brand = (body.brand ?? '').trim();
    const model = (body.model ?? '').trim();
    const tier = (body.tier ?? 'mid').trim();
    if (!CATEGORIES.some((c) => c.key === category)) throw new BadRequestException('Kategori tidak valid.');
    if (!['low', 'mid', 'high', 'sultan', 'sparepart'].includes(tier)) throw new BadRequestException('Tier tidak valid.');
    if (!brand || !model) throw new BadRequestException('Merek dan model wajib diisi.');
    const price = Math.max(0, Math.round(Number(body.price ?? 0)));
    const stock = Math.max(0, Math.round(Number(body.stock ?? 0)));
    const id = `custom-${Date.now()}`;
    const product = { id, category, brand, model, price, tier, specs: {} };
    this.store.db.customProducts.push(product);
    this.store.db.components[id] = {
      stock,
      price,
      cost: body.cost === undefined ? defaultCost(price) : Math.max(0, Math.round(Number(body.cost))),
    };
    this.store.recordPrice(id, price);
    const main = this.store.db.warehouses[0]?.id ?? 'wh-main';
    this.store.db.warehouseStock[main] = this.store.db.warehouseStock[main] ?? {};
    this.store.db.warehouseStock[main][id] = stock;
    this.store.audit(session.name, 'tambah-produk', `${brand} ${model} (${category})`);
    this.store.save();
    return product;
  }

  @Delete('products/:id')
  deleteProduct(@Req() req: Request, @Param('id') id: string) {
    const session = requireSession(req);
    if (session.role !== 'owner') throw new ForbiddenException('Hanya owner yang bisa menghapus produk.');
    const product = this.store.db.customProducts.find((p) => p.id === id);
    if (!product) throw new NotFoundException('Produk tidak ditemukan.');
    this.store.db.customProducts = this.store.db.customProducts.filter((p) => p.id !== id);
    delete this.store.db.components[id];
    delete this.store.db.images[id];
    for (const stock of Object.values(this.store.db.warehouseStock)) delete stock[id];
    this.store.audit(session.name, 'hapus-produk', `${product.brand} ${product.model}`);
    this.store.save();
    return { deleted: true };
  }

  @Post(':id/image')
  uploadImage(@Req() req: Request, @Param('id') id: string, @Body() body: { dataUrl?: string }) {
    const session = requireStaff(req);
    const component = COMPONENTS.find((c) => c.id === id);
    if (!component) throw new NotFoundException('Komponen tidak ditemukan.');
    const match = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(body.dataUrl ?? '');
    if (!match) throw new BadRequestException('Berkas harus JPG, PNG, atau WebP.');
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 2_500_000) throw new BadRequestException('Ukuran foto maksimal 2,5 MB.');
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const dir = resolve(dirname(fileURLToPath(import.meta.url)), '../data/uploads');
    mkdirSync(dir, { recursive: true });
    const file = `${id.replace(/[^a-zA-Z0-9-]/g, '')}.${ext}`;
    writeFileSync(resolve(dir, file), buffer);
    this.store.db.images[id] = `/svc/uploads/${file}`;
    this.store.audit(session.name, 'foto-produk', `${component.brand} ${component.model}`);
    this.store.save();
    return { id, image: this.store.db.images[id] };
  }

  @Post('opname')
  opname(
    @Req() req: Request,
    @Body() body: { warehouseId?: string; items?: { componentId: string; counted: number }[] },
  ) {
    const session = requireStaff(req);
    const warehouseId = body.warehouseId ?? this.store.db.warehouses[0]?.id ?? 'wh-main';
    const stock = this.store.db.warehouseStock[warehouseId];
    if (!stock) throw new BadRequestException('Gudang tidak ditemukan.');
    if (!body.items?.length) throw new BadRequestException('Tidak ada hasil hitung.');
    let changes = 0;
    for (const row of body.items) {
      const component = COMPONENTS.find((c) => c.id === row.componentId);
      if (!component) continue;
      const counted = Math.max(0, Math.round(Number(row.counted)));
      if (stock[row.componentId] === counted) continue;
      stock[row.componentId] = counted;
      changes += 1;
    }
    for (const id of Object.keys(this.store.db.components)) {
      this.store.db.components[id].stock = Object.values(this.store.db.warehouseStock).reduce(
        (sum, row) => sum + (row[id] ?? 0),
        0,
      );
    }
    this.store.audit(session.name, 'opname', `${changes} komponen disesuaikan di ${warehouseId}`);
    this.store.save();
    return { ok: true, changes, warehouseId };
  }

  @Patch(':id')
  update(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() body: { stock?: number; price?: number; cost?: number; warehouseId?: string },
  ) {
    const session = requireStaff(req);
    const component = COMPONENTS.find((c) => c.id === id);
    if (!component) throw new NotFoundException('Komponen tidak ditemukan.');
    const current = this.store.db.components[id] ?? { stock: 0, price: component.price };
    if (body.price !== undefined) {
      current.price = Math.max(0, Math.round(Number(body.price)));
      this.store.recordPrice(id, current.price);
    }
    if (body.cost !== undefined) {
      current.cost = Math.max(0, Math.round(Number(body.cost)));
      this.store.audit(
        session.name,
        'hpp',
        `${component.brand} ${component.model} HPP = ${current.cost}`,
      );
    }
    if (body.stock !== undefined) {
      const warehouseId = body.warehouseId ?? this.store.db.warehouses[0]?.id ?? 'wh-main';
      const stock = this.store.db.warehouseStock[warehouseId];
      if (!stock) throw new BadRequestException('Gudang tidak ditemukan.');
      stock[id] = Math.max(0, Math.round(Number(body.stock)));
      current.stock = Object.values(this.store.db.warehouseStock).reduce((sum, row) => sum + (row[id] ?? 0), 0);
      this.store.audit(session.name, 'stok', `${component.brand} ${component.model} di ${warehouseId} = ${stock[id]}`);
    }
    this.store.db.components[id] = current;
    this.store.save();
    if (body.stock !== undefined) {
      const today = new Date().toISOString().slice(0, 10);
      if (current.stock > 5) {
        if (restockAlerted.get(id) !== today) restockAlerted.delete(id);
      } else if (restockAlerted.get(id) !== today) {
        restockAlerted.set(id, today);
        const owners = this.store.db.users.filter((u) => u.role === 'owner' && u.active !== false);
        for (const owner of owners) {
          void sendEmail(
            owner.email,
            `Stok menipis: ${component.brand} ${component.model}`,
            `<div style="font-family:Arial,sans-serif"><h2>Stok menipis</h2><p>${component.brand} ${component.model} tersisa ${current.stock} unit.</p><p>Segera buat purchase order.</p></div>`,
          );
        }
        this.store.audit('sistem', 'notifikasi-restock', `${component.brand} ${component.model} tersisa ${current.stock}`);
        this.store.save();
      }
    }
    return { id, stock: current.stock, price: current.price, cost: this.store.costOf(id) };
  }
}

@Controller('uploads')
export class UploadsController {
  @Get(':file')
  file(@Param('file') file: string, @Res() res: Response) {
    if (!/^[a-zA-Z0-9._-]+$/.test(file)) throw new NotFoundException('Berkas tidak ditemukan.');
    const path = resolve(dirname(fileURLToPath(import.meta.url)), '../data/uploads', file);
    if (!existsSync(path)) throw new NotFoundException('Berkas tidak ditemukan.');
    const ext = file.split('.').pop()?.toLowerCase();
    const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.end(readFileSync(path));
  }
}

@Controller('warehouses')
export class WarehousesController {
  constructor(private readonly store: StoreService) {}

  @Get()
  list(@Req() req: Request) {
    requireStaff(req);
    return this.store.db.warehouses.map((warehouse) => ({
      ...warehouse,
      sku: COMPONENTS.filter((c) => (this.store.db.warehouseStock[warehouse.id]?.[c.id] ?? 0) > 0).length,
      value: COMPONENTS.reduce(
        (sum, c) => sum + (this.store.db.warehouseStock[warehouse.id]?.[c.id] ?? 0) * this.store.priceOf(c.id),
        0,
      ),
    }));
  }

  @Post()
  create(@Req() req: Request, @Body() body: { name?: string; address?: string }) {
    const session = requireSession(req);
    if (session.role !== 'owner') throw new ForbiddenException('Hanya owner yang bisa menambah gudang.');
    if (!body.name?.trim()) throw new BadRequestException('Nama gudang wajib diisi.');
    const id = `wh-${Date.now()}`;
    this.store.db.warehouses.push({ id, name: body.name.trim(), address: body.address?.trim() ?? '' });
    this.store.db.warehouseStock[id] = {};
    this.store.audit(session.name, 'gudang-baru', body.name.trim());
    this.store.save();
    return { id, name: body.name.trim(), address: body.address ?? '' };
  }

  @Post('transfer')
  transfer(
    @Req() req: Request,
    @Body() body: { from?: string; to?: string; componentId?: string; qty?: number },
  ) {
    const session = requireStaff(req);
    if (!body.from || !body.to || !body.componentId) throw new BadRequestException('Data transfer tidak lengkap.');
    if (body.from === body.to) throw new BadRequestException('Gudang asal dan tujuan sama.');
    try {
      this.store.transferStock(body.from, body.to, body.componentId, Number(body.qty ?? 0));
    } catch (error) {
      throw new BadRequestException(error instanceof Error ? error.message : 'Transfer gagal.');
    }
    this.store.audit(session.name, 'transfer-stok', `${body.componentId}: ${body.from} -> ${body.to}`);
    return { ok: true };
  }
}

@Controller('stats')
export class StatsController {
  constructor(private readonly store: StoreService) {}

  @Get()
  summary(@Req() req: Request) {
    requireOwner(req);
    const orders = this.store.db.orders.filter((o) => o.status !== 'batal');
    const revenue = orders.reduce((sum, o) => sum + o.total, 0);
    const paid = orders.filter((o) => ['dibayar', 'diproses', 'dikirim', 'selesai'].includes(o.status));
    const today = new Date().toDateString();
    const todayOrders = orders.filter((o) => new Date(o.createdAt).toDateString() === today);
    const previous7Revenue = orders
      .filter((o) => {
        const days = Math.floor((Date.now() - new Date(o.createdAt).getTime()) / 86_400_000);
        return days >= 7 && days < 14;
      })
      .reduce((sum, o) => sum + o.total, 0);
    const last7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const key = d.toDateString();
      const total = orders
        .filter((o) => new Date(o.createdAt).toDateString() === key)
        .reduce((sum, o) => sum + o.total, 0);
      return {
        date: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString('id-ID', { weekday: 'short' }),
        total,
      };
    });
    const statusSummary = VALID_STATUS.map((status) => ({
      status,
      count: this.store.db.orders.filter((o) => o.status === status).length,
    }));
    const lowStock = COMPONENTS.filter((c) => this.store.stockOf(c.id) <= 5)
      .slice(0, 8)
      .map((c) => ({ id: c.id, name: `${c.brand} ${c.model}`, stock: this.store.stockOf(c.id) }));
    const customers = new Set(this.store.db.orders.map((o) => o.customer.email || o.customer.phone));
    const recent = [...this.store.db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
    const counts = new Map<string, number>();
    for (const order of orders) {
      if (order.staffName) counts.set(order.staffName, (counts.get(order.staffName) ?? 0) + order.total);
    }
    const staffPerformance = [...counts.entries()]
      .map(([name, revenue]) => ({ name, revenue }))
      .sort((a, b) => b.revenue - a.revenue);
    const byCategory = new Map<string, number>();
    for (const order of orders) {
      for (const item of order.items) {
        byCategory.set(item.category, (byCategory.get(item.category) ?? 0) + item.price * item.qty);
      }
    }
    const refunds = this.store.db.orders.filter((o) => o.status === 'direfund');
    const grossProfit = Math.round(
      this.store.marginOf(
        orders
          .filter((o) => o.status !== 'direfund')
          .flatMap((o) => o.items.map((item) => ({ id: item.id, price: item.price, qty: item.qty }))),
      ),
    );

    return {
      revenue,
      todayRevenue: todayOrders.reduce((sum, o) => sum + o.total, 0),
      orderCount: orders.length,
      todayOrderCount: todayOrders.length,
      averageOrder: paid.length ? Math.round(paid.reduce((s, o) => s + o.total, 0) / paid.length) : 0,
      paidCount: paid.length,
      customerCount: customers.size,
      posCount: orders.filter((o) => o.channel === 'pos').length,
      lowStock,
      last7,
      previous7Revenue,
      stockInToday: this.store.db.purchaseOrders
        .filter((po) => po.status === 'diterima' && po.receivedAt && new Date(po.receivedAt).toDateString() === today)
        .reduce((sum, po) => sum + po.items.reduce((qty, item) => qty + item.qty, 0), 0),
      monthlyRevenue: orders
        .filter((o) => {
          const d = new Date(o.createdAt);
          const now = new Date();
          return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        })
        .reduce((sum, o) => sum + o.total, 0),
      monthlyTarget: this.store.db.settings.monthlyTarget,
      statusSummary,
      recent,
      staffPerformance,
      categoryRevenue: [...byCategory.entries()]
        .map(([category, revenue]) => ({ category, revenue }))
        .sort((a, b) => b.revenue - a.revenue),
      refundCount: refunds.length,
      refundTotal: refunds.reduce((sum, o) => sum + (o.refund?.amount ?? 0), 0),
      grossProfit,
      catalog: {
        components: COMPONENTS.length,
        presets: PRESETS.length,
        presetValue: PRESETS.map((p) => ({
          name: p.name,
          total: presetItems(p).reduce((s, c) => s + this.store.priceOf(c.id), 0),
        })),
      },
    };
  }

  @Get('products')
  products(@Req() req: Request) {
    requireStaff(req);
    const map = new Map<string, { id: string; name: string; qty: number; revenue: number; category: string }>();
    for (const order of this.store.db.orders.filter((o) => o.status !== 'batal' && o.status !== 'direfund')) {
      for (const item of order.items) {
        const current = map.get(item.id) ?? { id: item.id, name: item.name, qty: 0, revenue: 0, category: item.category };
        current.qty += item.qty;
        current.revenue += item.price * item.qty;
        map.set(item.id, current);
      }
    }
    const byCategory = new Map<string, number>();
    for (const row of map.values()) {
      byCategory.set(row.category, (byCategory.get(row.category) ?? 0) + row.revenue);
    }
    return {
      top: [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 10),
      byCategory: [...byCategory.entries()]
        .map(([category, revenue]) => ({ category, revenue }))
        .sort((a, b) => b.revenue - a.revenue),
    };
  }

  @Get('customers')
  customers(@Req() req: Request) {
    requireStaff(req);
    const map = new Map<string, { name: string; phone: string; email?: string; orders: number; total: number; lastOrder: string }>();
    for (const order of this.store.db.orders) {
      const key = (order.customer.email || order.customer.phone).toLowerCase();
      const current = map.get(key) ?? {
        name: order.customer.name,
        phone: order.customer.phone,
        email: order.customer.email,
        orders: 0,
        total: 0,
        lastOrder: order.createdAt,
      };
      current.orders += 1;
      current.total += order.total;
      if (order.createdAt > current.lastOrder) current.lastOrder = order.createdAt;
      map.set(key, current);
    }
    return [...map.values()].sort((a, b) => b.total - a.total);
  }
}

@Controller('payments')
export class PaymentsController {
  constructor(private readonly store: StoreService) {}

  @Post('midtrans/:code')
  async midtrans(@Param('code') code: string) {
    const order = this.store.db.orders.find((o) => o.code === code || o.id === code);
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan.');
    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    if (!serverKey) {
      order.paymentRef = `MOCK-${order.code}`;
      this.store.save();
      return {
        mock: true,
        redirect_url: `/pembayaran/mock/${order.code}`,
        message: 'MIDTRANS_SERVER_KEY belum diisi. Memakai pembayaran simulasi.',
      };
    }
    const base = process.env.MIDTRANS_IS_PRODUCTION === 'true'
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
    const response = await fetch(base, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`,
      },
      body: JSON.stringify({
        transaction_details: { order_id: order.code, gross_amount: order.total },
        customer_details: {
          first_name: order.customer.name,
          email: order.customer.email,
          phone: order.customer.phone,
        },
        item_details: [
          ...order.items.map((item) => ({
            id: item.id.slice(0, 50),
            price: item.price,
            quantity: item.qty,
            name: item.name.slice(0, 50),
          })),
          ...((order.shipping ?? 0) > 0
            ? [{ id: 'shipping', price: order.shipping ?? 0, quantity: 1, name: 'Ongkir' }]
            : []),
          ...((order.discount ?? 0) > 0
            ? [{ id: 'discount', price: -(order.discount ?? 0), quantity: 1, name: 'Diskon' }]
            : []),
          ...((order.tax ?? 0) > 0 ? [{ id: 'tax', price: order.tax ?? 0, quantity: 1, name: 'Pajak' }] : []),
        ],
      }),
    });
    if (!response.ok) {
      const text = await response.text();
      throw new BadRequestException(`Midtrans menolak transaksi: ${text.slice(0, 200)}`);
    }
    const data = (await response.json()) as { token: string; redirect_url: string };
    order.paymentRef = data.token;
    this.store.save();
    return { mock: false, ...data };
  }

  @Post('qris/:code')
  async qris(@Param('code') code: string) {
    const order = this.store.db.orders.find((o) => o.code === code || o.id === code);
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan.');
    if (!process.env.MIDTRANS_SERVER_KEY) {
      order.qrString = `DEMO-QRIS-${order.code}`;
      this.store.save();
      return { mock: true, qrString: order.qrString, message: 'Kunci Midtrans kosong. QR ini hanya simulasi.' };
    }
    const data = await this.coreCharge(order, {
      payment_type: 'qris',
      qris: { acquirer: 'gopay' },
    });
    const qrUrl = (data.actions as { name: string; url: string }[] | undefined)?.find(
      (action) => action.name === 'generate-qr-code',
    )?.url;
    order.qrString = qrUrl ?? `DEMO-QRIS-${order.code}`;
    order.paymentRef = String(data.transaction_id ?? order.paymentRef ?? '');
    this.store.save();
    return { mock: false, qrString: order.qrString, transactionId: data.transaction_id };
  }

  @Post('va/:code')
  async virtualAccount(@Param('code') code: string, @Body() body: { bank?: string }) {
    const order = this.store.db.orders.find((o) => o.code === code || o.id === code);
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan.');
    const bank = (body.bank ?? 'bca').toLowerCase();
    if (!['bca', 'bni', 'bri', 'permata'].includes(bank)) throw new BadRequestException('Bank belum didukung.');
    if (!process.env.MIDTRANS_SERVER_KEY) {
      order.vaBank = bank;
      order.vaNumber = `8808${order.code.replace(/\D/g, '').padStart(10, '0')}`;
      this.store.save();
      return { mock: true, bank, vaNumber: order.vaNumber, message: 'Kunci Midtrans kosong. Nomor VA ini hanya simulasi.' };
    }
    const payload =
      bank === 'permata'
        ? { payment_type: 'bank_transfer', bank_transfer: { bank: 'permata' } }
        : { payment_type: 'bank_transfer', bank_transfer: { bank } };
    const data = await this.coreCharge(order, payload);
    const vaNumber = (data.va_numbers as { va_number: string }[] | undefined)?.[0]?.va_number ?? '';
    order.vaBank = bank;
    order.vaNumber = vaNumber;
    order.paymentRef = String(data.transaction_id ?? order.paymentRef ?? '');
    this.store.save();
    return { mock: false, bank, vaNumber, transactionId: data.transaction_id };
  }

  private async coreCharge(order: Order, payload: Record<string, unknown>) {
    const serverKey = process.env.MIDTRANS_SERVER_KEY as string;
    const base =
      process.env.MIDTRANS_IS_PRODUCTION === 'true'
        ? 'https://api.midtrans.com/v2/charge'
        : 'https://api.sandbox.midtrans.com/v2/charge';
    const response = await fetch(base, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`,
      },
      body: JSON.stringify({
        transaction_details: { order_id: `${order.code}-${Date.now() % 100000}`, gross_amount: order.total },
        customer_details: {
          first_name: order.customer.name,
          email: order.customer.email,
          phone: order.customer.phone,
        },
        ...payload,
      }),
    });
    const data = (await response.json()) as { status_code?: string; status_message?: string };
    if (!response.ok || !['200', '201'].includes(String(data.status_code))) {
      throw new BadRequestException(`Midtrans menolak: ${data.status_message ?? 'kesalahan tidak diketahui'}`);
    }
    return data as Record<string, unknown>;
  }

  @Post('mock/:code')
  mockPaid(@Param('code') code: string) {
    const order = this.store.db.orders.find((o) => o.code === code);
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan.');
    order.status = 'dibayar';
    order.paidAt = new Date().toISOString();
    order.paymentRef = `MOCK-${order.code}`;
    this.store.save();
    return order;
  }

  @Post('webhook')
  webhook(
    @Body()
    body: {
      order_id?: string;
      status_code?: string;
      gross_amount?: string;
      signature_key?: string;
      transaction_status?: string;
    },
  ) {
    // Midtrans mengirim signature SHA-512 dari order_id + status_code + gross_amount + kunci rahasia.
    // Sejak 28 Okt 2026 kuncinya "Signature Secret Key", bukan server key.
    const signKey = process.env.MIDTRANS_SIGNATURE_KEY || process.env.MIDTRANS_SERVER_KEY;
    if (signKey) {
      const expected = createHash('sha512')
        .update(`${body.order_id ?? ''}${body.status_code ?? ''}${body.gross_amount ?? ''}${signKey}`)
        .digest('hex');
      if (!body.signature_key || body.signature_key !== expected) {
        throw new ForbiddenException('Signature notifikasi Midtrans tidak valid.');
      }
    }
    // Snap memakai kode pesanan, Core API memakai kode + akhiran waktu: JP-2026-0001-12345.
    const order = this.store.db.orders.find(
      (o) => o.code === body.order_id || (body.order_id ?? '').startsWith(`${o.code}-`),
    );
    if (!order) return { ok: false };
    if (body.transaction_status === 'settlement' || body.transaction_status === 'capture') {
      order.status = 'dibayar';
      order.paidAt = new Date().toISOString();
    } else if (body.transaction_status === 'expire' || body.transaction_status === 'deny') {
      order.status = 'batal';
    }
    this.store.save();
    return { ok: true };
  }
}

@Controller('coupons')
export class CouponsController {
  constructor(private readonly store: StoreService) {}

  @Get(':code')
  check(@Param('code') code: string) {
    const coupon = this.store.db.coupons.find((row) => row.code === code.trim().toUpperCase() && row.active);
    if (!coupon) throw new NotFoundException('Kode kupon tidak ditemukan.');
    return { code: coupon.code, percent: coupon.percent };
  }
}

@Controller('newsletter')
export class NewsletterController {
  constructor(private readonly store: StoreService) {}

  @Post()
  subscribe(@Body() body: { email?: string }) {
    const email = (body.email ?? '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new BadRequestException('Email tidak valid.');
    if (!this.store.db.newsletter.some((row) => row.email === email)) {
      this.store.db.newsletter.push({ email, at: new Date().toISOString() });
      this.store.save();
    }
    return { ok: true, message: 'Email terdaftar untuk berita harga.' };
  }
}
