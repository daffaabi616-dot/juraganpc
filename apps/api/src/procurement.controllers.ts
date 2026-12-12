import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { COMPONENTS } from '@juraganpc/catalog';
import { requireSession, requireStaff } from './session.ts';
import { StoreService, type PurchaseOrder } from './store.ts';

@Controller('suppliers')
export class SuppliersController {
  constructor(private readonly store: StoreService) {}

  @Get()
  list(@Req() req: Request) {
    requireStaff(req);
    return this.store.db.suppliers.map((supplier) => ({
      ...supplier,
      orders: this.store.db.purchaseOrders.filter((po) => po.supplierId === supplier.id).length,
    }));
  }

  @Post()
  create(
    @Req() req: Request,
    @Body() body: { name?: string; contact?: string; phone?: string; address?: string },
  ) {
    const session = requireSession(req);
    if (session.role !== 'owner') throw new BadRequestException('Hanya owner yang bisa menambah supplier.');
    if (!body.name?.trim()) throw new BadRequestException('Nama supplier wajib diisi.');
    const supplier = {
      id: `sup-${Date.now()}`,
      name: body.name.trim(),
      contact: body.contact?.trim() ?? '',
      phone: body.phone?.trim() ?? '',
      address: body.address?.trim() ?? '',
    };
    this.store.db.suppliers.push(supplier);
    this.store.audit(session.name, 'supplier-baru', supplier.name);
    this.store.save();
    return supplier;
  }
}

@Controller('purchase-orders')
export class PurchaseOrdersController {
  constructor(private readonly store: StoreService) {}

  @Get()
  list(@Req() req: Request) {
    requireStaff(req);
    return [...this.store.db.purchaseOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  @Post()
  create(
    @Req() req: Request,
    @Body()
    body: {
      supplierId?: string;
      items?: { componentId: string; qty?: number; cost?: number }[];
      warehouseId?: string;
    },
  ) {
    const session = requireStaff(req);
    const supplier = this.store.db.suppliers.find((s) => s.id === body.supplierId);
    if (!supplier) throw new BadRequestException('Supplier tidak ditemukan.');
    if (!body.items?.length) throw new BadRequestException('Purchase order tanpa item.');
    const items = body.items
      .map((row) => {
        const component = COMPONENTS.find((c) => c.id === row.componentId);
        if (!component) return null;
        return {
          componentId: component.id,
          name: `${component.brand} ${component.model}`,
          qty: Math.max(1, Math.round(Number(row.qty ?? 1))),
          cost: Math.max(0, Math.round(Number(row.cost ?? component.price * 0.8))),
        };
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row));
    if (!items.length) throw new BadRequestException('Semua item tidak valid.');
    const po: PurchaseOrder = {
      id: `po-${Date.now()}`,
      code: `PO-${new Date().getFullYear()}-${String(this.store.db.purchaseOrders.length + 1).padStart(3, '0')}`,
      supplierId: supplier.id,
      status: 'draft',
      items,
      total: items.reduce((sum, item) => sum + item.cost * item.qty, 0),
      createdAt: new Date().toISOString(),
    };
    this.store.db.purchaseOrders.push(po);
    this.store.audit(session.name, 'purchase-order', `${po.code} untuk ${supplier.name}`);
    this.store.save();
    return po;
  }

  @Post(':id/receive')
  receive(@Req() req: Request, @Param('id') id: string, @Body() body: { warehouseId?: string }) {
    const session = requireStaff(req);
    const po = this.store.db.purchaseOrders.find((row) => row.id === id || row.code === id);
    if (!po) throw new NotFoundException('Purchase order tidak ditemukan.');
    if (po.status === 'diterima') throw new BadRequestException('Purchase order sudah diterima.');
    const warehouseId = body.warehouseId ?? this.store.db.warehouses[0]?.id ?? 'wh-main';
    const stock = this.store.db.warehouseStock[warehouseId];
    if (!stock) throw new BadRequestException('Gudang tidak ditemukan.');
    for (const item of po.items) {
      stock[item.componentId] = (stock[item.componentId] ?? 0) + item.qty;
      const component = this.store.db.components[item.componentId];
      if (component) {
        component.stock = Object.values(this.store.db.warehouseStock).reduce(
          (sum, row) => sum + (row[item.componentId] ?? 0),
          0,
        );
      }
    }
    po.status = 'diterima';
    po.receivedAt = new Date().toISOString();
    this.store.audit(session.name, 'terima-barang', `${po.code} ke ${warehouseId}`);
    this.store.save();
    return po;
  }
}
