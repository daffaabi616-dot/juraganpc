import Link from 'next/link';
import { ReceiptText, Search } from 'lucide-react';
import { getSession, serverApi } from '@/lib/api';
import { dateTimeId, idr, ORDER_STATUS, statusLabel } from '@/lib/format';
import { OrderStatusSelect } from '@/components/order-status-select';
import { OrderActions } from '@/components/order-actions';

interface Order {
  id: string;
  code: string;
  customer: { name: string; phone: string };
  items: { id: string; name: string; qty: number; price: number }[];
  total: number;
  method: string;
  status: string;
  channel: string;
  staffName?: string;
  warehouseId?: string;
  archived?: boolean;
  createdAt: string;
}

interface Warehouse {
  id: string;
  name: string;
}

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; archived?: string }>;
}) {
  const sp = await searchParams;
  const [orders, warehouses, session] = await Promise.all([
    serverApi<Order[]>('/orders'),
    serverApi<Warehouse[]>('/warehouses'),
    getSession(),
  ]);
  const list = orders ?? [];
  const warehouseName = (id?: string) => warehouses?.find((w) => w.id === id)?.name ?? '—';
  const canRefund = session?.role === 'owner';
  const showArchived = sp.archived === '1';
  const filtered = list
    .filter((o) => (showArchived ? o.archived === true : !o.archived))
    .filter((o) => (sp.status ? o.status === sp.status : true))
    .filter((o) =>
      sp.q
        ? `${o.code} ${o.customer.name} ${o.customer.phone}`.toLowerCase().includes(sp.q.toLowerCase())
        : true,
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Pesanan</h1>
          <p className="text-xs text-slate-500">{list.length} pesanan dari kanal online dan POS. Refund mengembalikan stok otomatis.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a href="/svc/orders/export.csv" className="btn btn-ghost !py-2 !text-xs">Ekspor CSV</a>
          <form action="/admin/pesanan" className="flex gap-2">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input name="q" defaultValue={sp.q ?? ''} placeholder="Cari kode / nama" className="field !py-2 !pl-9 !text-xs" />
            </div>
            <button className="btn btn-ghost !py-2 !text-xs">Cari</button>
          </form>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <Link href="/admin/pesanan" className={`chip ${!sp.status && !showArchived ? 'chip-brand' : ''}`}>Semua</Link>
        <Link href="/admin/pesanan?archived=1" className={`chip ${showArchived ? 'chip-brand' : ''}`}>Arsip</Link>
        {ORDER_STATUS.map((s) => (
          <Link key={s} href={`/admin/pesanan?status=${s}`} className={`chip ${sp.status === s ? 'chip-brand' : ''}`}>
            {statusLabel(s)}
          </Link>
        ))}
      </div>

      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Pelanggan</th>
                <th>Item</th>
                <th>Kanal</th>
                <th>Metode</th>
                <th>Total</th>
                <th>Gudang</th>
                <th>Status</th>
                <th>Waktu</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((order) => (
                <tr key={order.id}>
                  <td className="whitespace-nowrap font-bold">
                    <Link href={`/admin/pesanan/${encodeURIComponent(order.code)}`} className="hover:text-orange-300">
                      {order.code}
                    </Link>
                  </td>
                  <td>
                    <div className="text-xs font-semibold">{order.customer.name}</div>
                    <div className="text-[10px] text-slate-500">{order.customer.phone}</div>
                  </td>
                  <td>
                    <div className="max-w-[220px] truncate text-[11px] text-slate-300">
                      {order.items[0]?.name}
                      {order.items.length > 1 ? ` +${order.items.length - 1} lain` : ''}
                    </div>
                    <div className="text-[10px] text-slate-500">{order.items.reduce((s, i) => s + i.qty, 0)} unit</div>
                  </td>
                  <td className="uppercase text-[10px] text-slate-400">{order.channel}</td>
                  <td className="text-[11px] text-slate-400">{order.method === 'cash' ? 'Tunai' : 'Midtrans'}</td>
                  <td className="whitespace-nowrap font-semibold text-orange-400">{idr(order.total)}</td>
                  <td className="text-[10px] text-slate-400">{warehouseName(order.warehouseId)}</td>
                  <td><OrderStatusSelect id={order.id} status={order.status} /></td>
                  <td className="whitespace-nowrap text-[10px] text-slate-500">{dateTimeId(order.createdAt)}</td>
                  <td><OrderActions id={order.id} code={order.code} total={order.total} status={order.status} canRefund={canRefund} archived={Boolean(order.archived)} phone={order.customer.phone} /></td>
                </tr>
              ))}
              {!filtered.length ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-xs text-slate-500">
                    <ReceiptText size={20} className="mx-auto mb-2 text-slate-600" />
                    Tidak ada pesanan dengan filter ini.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
