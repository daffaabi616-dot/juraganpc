import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { COMPONENTS } from '@juraganpc/catalog';
import { requireStaff } from './session.ts';
import { StoreService } from './store.ts';

function keyOf(order: { customer: { email?: string; phone: string } }): string {
  return (order.customer.email || order.customer.phone).toLowerCase();
}

@Controller('customers')
export class CustomersController {
  constructor(private readonly store: StoreService) {}

  private aggregate() {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        phone: string;
        email?: string;
        orders: number;
        total: number;
        lastOrder: string;
        firstOrder: string;
      }
    >();
    for (const order of this.store.db.orders) {
      if (order.status === 'batal') continue;
      const key = keyOf(order);
      const current = map.get(key) ?? {
        key,
        name: order.customer.name,
        phone: order.customer.phone,
        email: order.customer.email,
        orders: 0,
        total: 0,
        lastOrder: order.createdAt,
        firstOrder: order.createdAt,
      };
      current.orders += 1;
      current.total += order.status === 'direfund' ? 0 : order.total;
      if (order.createdAt > current.lastOrder) current.lastOrder = order.createdAt;
      if (order.createdAt < current.firstOrder) current.firstOrder = order.createdAt;
      map.set(key, current);
    }
    return [...map.values()]
      .map((row) => {
        const meta = this.store.db.customerMeta.find((m) => m.key === row.key);
        const points = Math.floor(row.total / 10_000);
        const segment = row.total >= 50_000_000 ? 'VIP' : row.orders >= 2 ? 'Loyal' : 'Baru';
        return { ...row, points, segment, notes: meta?.notes ?? '', tags: meta?.tags ?? [] };
      })
      .sort((a, b) => b.total - a.total);
  }

  @Get('export.csv')
  exportCsv(@Req() req: Request, @Res() res: Response) {
    requireStaff(req);
    const quote = (value: string | number | undefined) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const header = ['Nama', 'Telepon', 'Email', 'Pesanan', 'Total', 'Poin', 'Segmen', 'Tag', 'Catatan'].join(',');
    const rows = this.aggregate().map((c) =>
      [c.name, c.phone, c.email ?? '', c.orders, c.total, c.points, c.segment, c.tags.join('|'), c.notes]
        .map(quote)
        .join(','),
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="pelanggan-juraganpc.csv"');
    res.end([header, ...rows].join('\n'));
  }

  @Get()
  list(@Req() req: Request) {
    requireStaff(req);
    return this.aggregate();
  }

  @Get(':key')
  detail(@Req() req: Request, @Param('key') rawKey: string) {
    requireStaff(req);
    const key = decodeURIComponent(rawKey).toLowerCase();
    const customer = this.aggregate().find((row) => row.key === key);
    if (!customer) throw new NotFoundException('Pelanggan tidak ditemukan.');
    const orders = this.store.db.orders
      .filter((order) => keyOf(order) === key)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((order) => ({
        id: order.id,
        code: order.code,
        total: order.total,
        status: order.status,
        method: order.method,
        channel: order.channel,
        createdAt: order.createdAt,
        items: order.items,
      }));
    const userIds = new Set(this.store.db.orders.filter((o) => keyOf(o) === key).map((o) => o.userId).filter(Boolean));
    const builds = this.store.db.builds.filter((build) => userIds.has(build.userId));
    const productCount = new Map<string, number>();
    for (const order of this.store.db.orders.filter((o) => keyOf(o) === key)) {
      for (const item of order.items) productCount.set(item.name, (productCount.get(item.name) ?? 0) + item.qty);
    }
    return {
      ...customer,
      orders,
      builds,
      favorites: [...productCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
    };
  }

  @Get(':key/addresses')
  listAddresses(@Req() req: Request, @Param('key') rawKey: string) {
    requireStaff(req);
    const key = decodeURIComponent(rawKey).toLowerCase();
    const meta = this.store.db.customerMeta.find((m) => m.key === key);
    return meta?.addresses ?? [];
  }

  @Post(':key/addresses')
  addAddress(@Req() req: Request, @Param('key') rawKey: string, @Body() body: { label?: string; address?: string }) {
    requireStaff(req);
    const key = decodeURIComponent(rawKey).toLowerCase();
    const label = (body.label ?? '').trim();
    const address = (body.address ?? '').trim();
    if (!label || !address) throw new BadRequestException('Label dan alamat wajib diisi.');
    let meta = this.store.db.customerMeta.find((m) => m.key === key);
    if (!meta) {
      meta = { key, notes: '', tags: [], addresses: [] };
      this.store.db.customerMeta.push(meta);
    }
    meta.addresses = meta.addresses ?? [];
    const item = { id: `addr-${Date.now()}`, label, address };
    meta.addresses.push(item);
    this.store.save();
    return item;
  }

  @Delete(':key')
  removeCustomer(@Req() req: Request, @Param('key') rawKey: string) {
    const session = requireStaff(req);
    const key = decodeURIComponent(rawKey).toLowerCase();
    let changed = 0;
    for (const order of this.store.db.orders) {
      if (keyOf(order) !== key) continue;
      order.customer = { name: 'Pelanggan dihapus', phone: '-' };
      changed += 1;
    }
    this.store.db.customerMeta = this.store.db.customerMeta.filter((m) => m.key !== key);
    this.store.audit(session.name, 'hapus-pelanggan', `${key} (${changed} pesanan dianonimkan)`);
    this.store.save();
    return { ok: true, orders: changed };
  }

  @Delete(':key/addresses/:id')
  removeAddress(@Req() req: Request, @Param('key') rawKey: string, @Param('id') id: string) {
    requireStaff(req);
    const key = decodeURIComponent(rawKey).toLowerCase();
    const meta = this.store.db.customerMeta.find((m) => m.key === key);
    if (meta?.addresses) meta.addresses = meta.addresses.filter((a) => a.id !== id);
    this.store.save();
    return { ok: true };
  }

  @Patch(':key')
  update(@Req() req: Request, @Param('key') rawKey: string, @Body() body: { notes?: string; tags?: string[] }) {
    requireStaff(req);
    const key = decodeURIComponent(rawKey).toLowerCase();
    const exists = this.store.db.customerMeta.find((meta) => meta.key === key);
    const tags = (body.tags ?? [])
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 6);
    if (exists) {
      if (body.notes !== undefined) exists.notes = body.notes;
      if (body.tags !== undefined) exists.tags = tags;
    } else {
      this.store.db.customerMeta.push({ key, notes: body.notes ?? '', tags, addresses: [] });
    }
    this.store.save();
    return this.store.db.customerMeta.find((meta) => meta.key === key);
  }
}
