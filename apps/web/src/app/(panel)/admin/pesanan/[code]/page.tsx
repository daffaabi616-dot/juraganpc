import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Banknote, Clock3, MapPin, Package, ReceiptText, Truck, User } from 'lucide-react';
import { getSession, serverApi } from '@/lib/api';
import { dateTimeId, idr, statusLabel, statusStyle } from '@/lib/format';
import { OrderActions } from '@/components/order-actions';

interface OrderDetail {
  id: string;
  code: string;
  userId?: string;
  customer: { name: string; phone: string; email?: string; address?: string };
  items: { id: string; name: string; qty: number; price: number }[];
  subtotal?: number;
  discount?: number;
  coupon?: string;
  shipping?: number;
  taxPercent?: number;
  tax?: number;
  total: number;
  method: string;
  status: string;
  channel: string;
  warehouseId?: string;
  staffName?: string;
  payments?: { method: string; amount: number }[];
  cashReceived?: number;
  change?: number;
  paymentRef?: string;
  qrString?: string;
  vaNumber?: string;
  vaBank?: string;
  note?: string;
  courier?: string;
  tracking?: string;
  cancelReason?: string;
  archived?: boolean;
  refund?: { amount: number; reason: string; at: string; by: string };
  statusHistory?: { status: string; at: string; by?: string; note?: string }[];
  createdAt: string;
  paidAt?: string;
}

const methodLabel: Record<string, string> = { cash: 'Tunai', transfer: 'Transfer', midtrans: 'Midtrans' };

export default async function OrderDetailPage({ params }: { params: Promise<{ code: string }> }) {
  const user = await getSession();
  const { code } = await params;
  const [order, warehouses] = await Promise.all([
    serverApi<OrderDetail>(`/orders/${encodeURIComponent(code)}`),
    serverApi<{ id: string; name: string }[]>('/warehouses'),
  ]);
  if (!order) notFound();

  const warehouseName = warehouses?.find((w) => w.id === order.warehouseId)?.name ?? order.warehouseId ?? '—';
  const totalQty = order.items.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = order.subtotal ?? order.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shipping = order.shipping ?? 0;
  const tax = order.tax ?? 0;
  const discount = order.discount ?? 0;

  return (
    <div className="space-y-4">
      <Link href="/admin/pesanan" className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-white">
        <ArrowLeft size={12} /> Semua pesanan
      </Link>

      <div className="panel flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-black tracking-tight">{order.code}</h1>
            <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase ${statusStyle(order.status)}`}>
              {statusLabel(order.status)}
            </span>
            {order.archived ? <span className="chip !py-0.5 !text-[9px]">Arsip</span> : null}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            {dateTimeId(order.createdAt)} · {order.channel.toUpperCase()} · {methodLabel[order.method] ?? order.method} · {warehouseName}
          </p>
        </div>
        <OrderActions
          id={order.id}
          code={order.code}
          total={order.total}
          status={order.status}
          canRefund={user?.role === 'owner'}
          archived={Boolean(order.archived)}
          phone={order.customer.phone}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-4">
          <section className="panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <h2 className="flex items-center gap-2 text-sm font-black"><Package size={15} className="text-orange-400" /> Item pesanan</h2>
              <span className="text-[10px] text-slate-500">{order.items.length} jenis · {totalQty} unit</span>
            </div>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr><th>Produk</th><th>Harga</th><th>Qty</th><th className="text-right">Subtotal</th></tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={`${item.id}-${item.name}`}>
                      <td className="text-xs font-semibold">{item.name}</td>
                      <td className="whitespace-nowrap text-[11px] text-slate-300">{idr(item.price)}</td>
                      <td className="text-[11px] text-slate-300">{item.qty}</td>
                      <td className="whitespace-nowrap text-right text-xs font-bold text-orange-400">{idr(item.price * item.qty)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel p-5">
            <h2 className="flex items-center gap-2 text-sm font-black"><ReceiptText size={15} className="text-orange-400" /> Rincian biaya</h2>
            <dl className="mt-3 space-y-1.5 text-xs">
              <div className="flex justify-between"><dt className="text-slate-400">Subtotal</dt><dd>{idr(subtotal)}</dd></div>
              {discount ? (
                <div className="flex justify-between text-lime-300">
                  <dt>Diskon{order.coupon ? ` (${order.coupon})` : ''}</dt>
                  <dd>-{idr(discount)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between"><dt className="text-slate-400">Ongkir</dt><dd>{shipping ? idr(shipping) : 'Gratis'}</dd></div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Pajak{order.taxPercent !== undefined ? ` (${order.taxPercent}%)` : ''}</dt>
                <dd>{idr(tax)}</dd>
              </div>
              <div className="mt-2 flex justify-between border-t border-white/10 pt-2 text-sm font-black">
                <dt>Total</dt><dd className="text-orange-400">{idr(order.total)}</dd>
              </div>
            </dl>

            {order.payments?.length ? (
              <div className="mt-3 border-t border-white/10 pt-3 text-[11px]">
                <div className="text-[10px] uppercase tracking-widest text-slate-500">Pembayaran</div>
                {order.payments.map((part, index) => (
                  <div key={`${part.method}-${index}`} className="mt-1 flex justify-between">
                    <span className="text-slate-300">{methodLabel[part.method] ?? part.method}</span>
                    <span>{idr(part.amount)}</span>
                  </div>
                ))}
                {order.cashReceived ? (
                  <div className="mt-1 flex justify-between text-slate-400">
                    <span>Uang diterima</span><span>{idr(order.cashReceived)}</span>
                  </div>
                ) : null}
                {order.change ? (
                  <div className="flex justify-between text-slate-400"><span>Kembalian</span><span>{idr(order.change)}</span></div>
                ) : null}
              </div>
            ) : null}

            {order.vaNumber ? (
              <div className="mt-3 border-t border-white/10 pt-3 text-[11px]">
                <div className="text-[10px] uppercase tracking-widest text-slate-500">Virtual account</div>
                <div className="mt-1 font-mono text-slate-200">{order.vaBank?.toUpperCase()} · {order.vaNumber}</div>
              </div>
            ) : null}
            {order.qrString ? (
              <div className="mt-3 border-t border-white/10 pt-3 text-[11px]">
                <div className="text-[10px] uppercase tracking-widest text-slate-500">QRIS</div>
                <div className="mt-1 break-all text-slate-300">{order.qrString}</div>
              </div>
            ) : null}
            {order.paymentRef ? <div className="mt-2 text-[10px] text-slate-500">Referensi pembayaran: {order.paymentRef}</div> : null}
          </section>

          <section className="panel p-5">
            <h2 className="flex items-center gap-2 text-sm font-black"><Clock3 size={15} className="text-orange-400" /> Riwayat status</h2>
            <ol className="mt-3 space-y-2 text-[11px]">
              {(order.statusHistory?.length ? order.statusHistory : [{ status: order.status, at: order.createdAt }]).map((event, index) => (
                <li key={`${event.at}-${index}`} className="flex gap-3">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-400" />
                  <div>
                    <div className="font-bold text-slate-200">{statusLabel(event.status)}</div>
                    <div className="text-[10px] text-slate-500">
                      {dateTimeId(event.at)}{event.by ? ` · ${event.by}` : ''}{event.note ? ` · ${event.note}` : ''}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="space-y-4">
          <section className="panel p-5">
            <h2 className="flex items-center gap-2 text-sm font-black"><User size={15} className="text-orange-400" /> Pelanggan</h2>
            <div className="mt-2 text-xs font-bold">{order.customer.name}</div>
            <div className="text-[11px] text-slate-400">{order.customer.phone}</div>
            <div className="text-[11px] text-slate-500">{order.customer.email ?? 'tanpa email'}</div>
            <div className="mt-2 flex gap-1.5 text-[11px] leading-snug text-slate-400">
              <MapPin size={12} className="mt-0.5 shrink-0" />
              <span>{order.customer.address || 'Alamat belum diisi'}</span>
            </div>
          </section>

          <section className="panel p-5">
            <h2 className="flex items-center gap-2 text-sm font-black"><Truck size={15} className="text-orange-400" /> Pengiriman</h2>
            <div className="mt-2 space-y-1 text-[11px]">
              <div className="flex justify-between"><span className="text-slate-500">Kurir</span><span>{order.courier || '—'}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Resi</span><span>{order.tracking || '—'}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Gudang</span><span>{warehouseName}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Kasir</span><span>{order.staffName || '—'}</span></div>
              {order.paidAt ? <div className="flex justify-between"><span className="text-slate-500">Dibayar</span><span>{dateTimeId(order.paidAt)}</span></div> : null}
            </div>
            {order.note ? <p className="mt-2 text-[10px] text-slate-500">Catatan: {order.note}</p> : null}
            {order.cancelReason ? <p className="mt-2 text-[10px] text-rose-300">Alasan batal: {order.cancelReason}</p> : null}
          </section>

          {order.refund ? (
            <section className="panel p-5">
              <h2 className="flex items-center gap-2 text-sm font-black"><Banknote size={15} className="text-rose-300" /> Refund</h2>
              <div className="mt-2 text-xs font-bold text-rose-300">{idr(order.refund.amount)}</div>
              <div className="text-[10px] text-slate-500">{dateTimeId(order.refund.at)} · {order.refund.by}</div>
              <p className="mt-1 text-[11px] text-slate-400">{order.refund.reason}</p>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}