import { Controller, Get, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { COMPONENTS, categoryName } from '@juraganpc/catalog';
import { requireOwner } from './session.ts';
import { StoreService, type Order } from './store.ts';
import { createTablePdf } from './invoice.ts';

const PAID = ['dibayar', 'diproses', 'dikirim', 'selesai'];

function range(from?: string, to?: string) {
  const end = to ? new Date(`${to}T23:59:59`) : new Date();
  const start = from ? new Date(`${from}T00:00:00`) : new Date(end.getTime() - 29 * 86_400_000);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    const fallbackEnd = new Date();
    return { start: new Date(fallbackEnd.getTime() - 29 * 86_400_000), end: fallbackEnd };
  }
  return { start, end };
}

@Controller('reports')
export class ReportsController {
  constructor(private readonly store: StoreService) {}

  private compute(from?: string, to?: string) {
    const { start, end } = range(from, to);
    const inRange = (order: Order) => {
      const time = new Date(order.createdAt).getTime();
      return time >= start.getTime() && time <= end.getTime();
    };
    const orders = this.store.db.orders.filter(inRange);
    const valid = orders.filter((o) => o.status !== 'batal');
    const paid = valid.filter((o) => PAID.includes(o.status));
    const refunded = orders.filter((o) => o.status === 'direfund');
    const revenue = paid.reduce((sum, o) => sum + o.total, 0);
    let itemRevenue = 0;
    let cogs = 0;

    const productMap = new Map<
      string,
      { name: string; qty: number; revenue: number; cost: number; category: string }
    >();
    const categoryMap = new Map<string, number>();
    const staffMap = new Map<string, { revenue: number; orders: number }>();
    const paymentMap = new Map<string, number>();
    for (const order of paid) {
      for (const item of order.items) {
        const itemCost = this.store.costOf(item.id) * item.qty;
        itemRevenue += item.price * item.qty;
        cogs += itemCost;
        const current =
          productMap.get(item.id) ?? { name: item.name, qty: 0, revenue: 0, cost: 0, category: item.category };
        current.qty += item.qty;
        current.revenue += item.price * item.qty;
        current.cost += itemCost;
        productMap.set(item.id, current);
        categoryMap.set(item.category, (categoryMap.get(item.category) ?? 0) + item.price * item.qty);
      }
      const staffName = order.staffName ?? 'Online';
      const staff = staffMap.get(staffName) ?? { revenue: 0, orders: 0 };
      staff.revenue += order.total;
      staff.orders += 1;
      staffMap.set(staffName, staff);
      const method = order.method === 'cash' ? 'Tunai' : 'Midtrans';
      paymentMap.set(method, (paymentMap.get(method) ?? 0) + order.total);
    }

    const days: { date: string; label: string; total: number; orders: number }[] = [];
    const cursor = new Date(start);
    cursor.setHours(0, 0, 0, 0);
    let guard = 0;
    while (cursor <= end && guard < 120) {
      const key = cursor.toISOString().slice(0, 10);
      const dayOrders = paid.filter((o) => o.createdAt.slice(0, 10) === key);
      days.push({
        date: key,
        label: cursor.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
        total: dayOrders.reduce((sum, o) => sum + o.total, 0),
        orders: dayOrders.length,
      });
      cursor.setDate(cursor.getDate() + 1);
      guard += 1;
    }

    const grossProfit = Math.round(itemRevenue - cogs);
    const grossMarginPercent = itemRevenue ? Math.round(((itemRevenue - cogs) / itemRevenue) * 1000) / 10 : 0;

    return {
      from: start.toISOString().slice(0, 10),
      to: end.toISOString().slice(0, 10),
      revenue,
      orderCount: valid.length,
      paidCount: paid.length,
      averageOrder: paid.length ? Math.round(revenue / paid.length) : 0,
      itemRevenue: Math.round(itemRevenue),
      cogs: Math.round(cogs),
      grossProfit,
      grossMarginPercent,
      itemsSold: [...productMap.values()].reduce((sum, item) => sum + item.qty, 0),
      refundCount: refunded.length,
      refundTotal: refunded.reduce((sum, o) => sum + (o.refund?.amount ?? 0), 0),
      topProducts: [...productMap.entries()]
        .map(([id, row]) => ({ id, ...row, profit: Math.round(row.revenue - row.cost) }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10),
      byCategory: [...categoryMap.entries()]
        .map(([category, revenue]) => ({ category, label: categoryName(category), revenue }))
        .sort((a, b) => b.revenue - a.revenue),
      byStaff: [...staffMap.entries()].map(([name, row]) => ({ name, ...row })).sort((a, b) => b.revenue - a.revenue),
      paymentMix: [...paymentMap.entries()].map(([method, total]) => ({ method, total })),
      daily: days,
    };
  }

  @Get('summary')
  summary(@Req() req: Request, @Query('from') from?: string, @Query('to') to?: string) {
    requireOwner(req);
    return this.compute(from, to);
  }

  @Get('export.pdf')
  pdf(@Req() req: Request, @Res() res: Response, @Query('from') from?: string, @Query('to') to?: string) {
    requireOwner(req);
    const data = this.compute(from, to);
    const rows: (string | number)[][] = [
      ['Omzet', data.revenue],
      ['Pesanan', data.orderCount],
      ['Rata-rata', data.averageOrder],
      ['HPP (harga pokok)', data.cogs],
      [`Laba kotor (margin ${data.grossMarginPercent}%)`, data.grossProfit],
      ['Item terjual', data.itemsSold],
      ['Refund', data.refundCount],
      ['Nilai refund', data.refundTotal],
    ];
    const pdf = createTablePdf(
      'Laporan Penjualan JuraganPC',
      `Periode ${data.from} sampai ${data.to}`,
      ['Ringkasan', 'Nilai'],
      rows,
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="laporan-juraganpc.pdf"');
    res.end(pdf);
  }

  @Get('export.xls')
  xls(@Req() req: Request, @Res() res: Response, @Query('from') from?: string, @Query('to') to?: string) {
    requireOwner(req);
    const data = this.compute(from, to);
    const esc = (value: string | number) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const cell = (value: string | number) => `<td>${esc(value)}</td>`;
    const summaryRows = [
      ['Omzet', data.revenue],
      ['Pesanan', data.orderCount],
      ['Rata-rata', data.averageOrder],
      ['HPP (harga pokok)', data.cogs],
      [`Laba kotor (margin ${data.grossMarginPercent}%)`, data.grossProfit],
      ['Refund', data.refundTotal],
    ];
    const html = `<html><head><meta charset="utf-8"></head><body>
      <h2>Laporan JuraganPC</h2>
      <p>Periode ${esc(data.from)} sampai ${esc(data.to)}</p>
      <table border="1"><tr><th>Ringkasan</th><th>Nilai</th></tr>
      ${summaryRows.map((row) => `<tr>${row.map(cell).join('')}</tr>`).join('')}
      </table>
      <h3>Produk terlaris</h3>
      <table border="1"><tr><th>Produk</th><th>Qty</th><th>Omzet</th><th>HPP</th><th>Laba</th></tr>
      ${data.topProducts.map((row) => `<tr>${[row.name, row.qty, row.revenue, row.cost, row.profit].map(cell).join('')}</tr>`).join('')}
      </table>
      <h3>Per kategori</h3>
      <table border="1"><tr><th>Kategori</th><th>Omzet</th></tr>
      ${data.byCategory.map((row) => `<tr>${[row.label, row.revenue].map(cell).join('')}</tr>`).join('')}
      </table>
    </body></html>`;
    res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="laporan-juraganpc.xls"');
    res.end(html);
  }
}

/** Dipakai untuk memastikan nama kategori tetap valid saat komponen baru ditambah. */
export const REPORT_COMPONENT_COUNT = COMPONENTS.length;
