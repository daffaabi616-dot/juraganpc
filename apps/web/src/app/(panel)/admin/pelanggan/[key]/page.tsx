import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Package, Wrench } from 'lucide-react';
import { serverApi } from '@/lib/api';
import { dateTimeId, idr, statusLabel, statusStyle } from '@/lib/format';
import { CustomerNotes } from '@/components/customer-notes';
import { CustomerAddresses } from '@/components/customer-addresses';
import { DeleteCustomer } from '@/components/delete-customer';

interface Detail {
  key: string;
  name: string;
  phone: string;
  email?: string;
  total: number;
  points: number;
  segment: string;
  notes: string;
  tags: string[];
  firstOrder: string;
  lastOrder: string;
  orders: {
    id: string;
    code: string;
    total: number;
    status: string;
    method: string;
    channel: string;
    createdAt: string;
    items: { id: string; name: string; qty: number; price: number }[];
  }[];
  builds: { id: string; name: string; total: number; createdAt: string; itemIds: string[] }[];
  favorites: [string, number][];
}

export default async function CustomerDetailPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const customer = await serverApi<Detail>(`/customers/${encodeURIComponent(decodeURIComponent(key))}`);
  if (!customer) notFound();

  return (
    <div className="space-y-4">
      <Link href="/admin/pelanggan" className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-white">
        <ArrowLeft size={12} /> Semua pelanggan
      </Link>

      <div className="panel flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-400 text-lg font-black text-[#190c01]">
            {customer.name.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black">{customer.name}</h1>
              <span className={`chip !py-0.5 !text-[9px] ${customer.segment === 'VIP' ? 'chip-brand' : ''}`}>{customer.segment}</span>
            </div>
            <p className="text-[11px] text-slate-500">{customer.phone} · {customer.email ?? 'tanpa email'}</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-right text-xs">
          <DeleteCustomer customerKey={customer.key} name={customer.name} />
          <div><div className="text-[10px] uppercase text-slate-500">Belanja</div><div className="font-black text-orange-400">{idr(customer.total)}</div></div>
          <div><div className="text-[10px] uppercase text-slate-500">Poin</div><div className="font-black text-lime-300">{customer.points.toLocaleString('id-ID')}</div></div>
          <div><div className="text-[10px] uppercase text-slate-500">Pesanan</div><div className="font-black">{customer.orders.length}</div></div>
        </div>
      </div>

      <CustomerNotes customerKey={customer.key} notes={customer.notes} tags={customer.tags} />
      <CustomerAddresses customerKey={customer.key} />

      <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <section className="panel overflow-hidden">
          <div className="flex items-center gap-2 border-b border-white/10 px-5 py-4 text-sm font-black"><Package size={15} className="text-orange-400" /> Riwayat pesanan</div>
          <div className="divide-y divide-white/5">
            {customer.orders.map((order) => (
              <div key={order.id} className="px-5 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold">{order.code}</span>
                    <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase ${statusStyle(order.status)}`}>{statusLabel(order.status)}</span>
                  </div>
                  <span className="font-black text-orange-400">{idr(order.total)}</span>
                </div>
                <div className="mt-1 text-[10px] text-slate-500">{dateTimeId(order.createdAt)} · {order.method === 'cash' ? 'Tunai' : 'Midtrans'} · {order.channel} · {order.items.length} item</div>
              </div>
            ))}
            {!customer.orders.length ? <div className="px-5 py-8 text-center text-[11px] text-slate-500">Belum ada pesanan.</div> : null}
          </div>
        </section>

        <div className="space-y-4">
          <section className="panel p-5">
            <h2 className="text-sm font-black">Produk favorit</h2>
            <div className="mt-2 space-y-1.5 text-[11px]">
              {customer.favorites.map(([name, qty]) => (
                <div key={name} className="flex justify-between gap-2"><span className="truncate text-slate-300">{name}</span><span className="font-bold text-slate-400">{qty}×</span></div>
              ))}
              {!customer.favorites.length ? <div className="text-slate-500">Belum ada.</div> : null}
            </div>
          </section>

          <section className="panel p-5">
            <h2 className="flex items-center gap-2 text-sm font-black"><Wrench size={15} className="text-orange-400" /> Rakitan tersimpan</h2>
            <div className="mt-2 space-y-2 text-[11px]">
              {customer.builds.map((build) => (
                <div key={build.id} className="flex justify-between gap-2">
                  <span className="truncate text-slate-300">{build.name}</span>
                  <span className="font-bold text-slate-400">{idr(build.total)}</span>
                </div>
              ))}
              {!customer.builds.length ? <div className="text-slate-500">Belum ada.</div> : null}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
