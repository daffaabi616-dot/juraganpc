import Link from 'next/link';
import { Download, Search, Users } from 'lucide-react';
import { serverApi } from '@/lib/api';
import { dateId, idr } from '@/lib/format';

interface Customer {
  key: string;
  name: string;
  phone: string;
  email?: string;
  orders: number;
  total: number;
  points: number;
  segment: string;
  tags: string[];
  lastOrder: string;
}

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const all = (await serverApi<Customer[]>('/customers')) ?? [];
  const customers = sp.q
    ? all.filter((c) => `${c.name} ${c.phone} ${c.email ?? ''}`.toLowerCase().includes(sp.q!.toLowerCase()))
    : all;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Pelanggan</h1>
          <p className="text-xs text-slate-500">
            {all.length} pelanggan dari riwayat pesanan. Poin 1 per Rp 10.000 belanja.
          </p>
        </div>
        <a href="/svc/customers/export.csv" className="btn btn-ghost !py-2 !text-xs"><Download size={13} /> Ekspor</a>
      </div>

      <form action="/admin/pelanggan" className="flex gap-2">
        <div className="relative flex-1 sm:max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input name="q" defaultValue={sp.q ?? ''} placeholder="Cari nama, telepon, email" className="field !py-2 !pl-9 !text-xs" />
        </div>
        <button className="btn btn-ghost !py-2 !text-xs">Cari</button>
      </form>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="panel p-4">
          <div className="text-[10px] uppercase tracking-widest text-slate-500">Total pelanggan</div>
          <div className="mt-1 text-lg font-black">{all.length}</div>
        </div>
        <div className="panel p-4">
          <div className="text-[10px] uppercase tracking-widest text-slate-500">Total belanja</div>
          <div className="mt-1 text-lg font-black text-orange-400">{idr(all.reduce((s, c) => s + c.total, 0))}</div>
        </div>
        <div className="panel p-4">
          <div className="text-[10px] uppercase tracking-widest text-slate-500">Pelanggan setia</div>
          <div className="mt-1 text-lg font-black text-lime-300">{all.filter((c) => c.orders > 1).length}</div>
        </div>
      </div>

      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Pelanggan</th>
                <th>Kontak</th>
                <th>Segmen</th>
                <th>Pesanan</th>
                <th>Poin</th>
                <th>Total belanja</th>
                <th>Terakhir</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.key}>
                  <td>
                    <Link href={`/admin/pelanggan/${encodeURIComponent(customer.key)}`} className="flex items-center gap-2 hover:text-orange-300">
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-orange-500/15 text-[10px] font-black text-orange-300">
                        {customer.name.charAt(0)}
                      </span>
                      <span className="text-xs font-bold">{customer.name}</span>
                    </Link>
                  </td>
                  <td>
                    <div className="text-[11px] text-slate-300">{customer.phone}</div>
                    <div className="text-[10px] text-slate-500">{customer.email ?? 'tanpa email'}</div>
                  </td>
                  <td>
                    <span className={`chip !py-0.5 !text-[9px] ${customer.segment === 'VIP' ? 'chip-brand' : ''}`}>{customer.segment}</span>
                  </td>
                  <td className="text-xs font-semibold">{customer.orders}</td>
                  <td className="text-xs font-bold text-lime-300">{customer.points.toLocaleString('id-ID')}</td>
                  <td className="font-semibold text-orange-400">{idr(customer.total)}</td>
                  <td className="text-[10px] text-slate-500">{dateId(customer.lastOrder)}</td>
                </tr>
              ))}
              {!customers.length ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-slate-500">
                    <Users size={20} className="mx-auto mb-2 text-slate-600" />
                    Belum ada pelanggan.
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
