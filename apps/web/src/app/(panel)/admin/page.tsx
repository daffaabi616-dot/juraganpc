import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  Package,
  ScanBarcode,
  ShoppingCart,
  TrendingUp,
  Users,
} from 'lucide-react';
import { getSession, serverApi } from '@/lib/api';
import { dateTimeId, idr, statusLabel, statusStyle } from '@/lib/format';

interface Stats {
  revenue: number;
  todayRevenue: number;
  orderCount: number;
  todayOrderCount: number;
  averageOrder: number;
  paidCount: number;
  customerCount: number;
  posCount: number;
  lowStock: { id: string; name: string; stock: number }[];
  last7: { date: string; label: string; total: number }[];
  previous7Revenue: number;
  stockInToday: number;
  monthlyRevenue: number;
  monthlyTarget: number;
  statusSummary: { status: string; count: number }[];
  staffPerformance: { name: string; revenue: number }[];
  categoryRevenue: { category: string; revenue: number }[];
  refundCount: number;
  refundTotal: number;
  grossProfit: number;
  recent: {
    id: string;
    code: string;
    customer: { name: string };
    total: number;
    status: string;
    method: string;
    channel: string;
    createdAt: string;
  }[];
}

interface TopProducts {
  top: { id: string; name: string; qty: number; revenue: number; category: string }[];
  byCategory: { category: string; revenue: number }[];
}

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{ akses?: string }>;
}) {
  const user = await getSession();
  if (user?.role === 'staff') {
    const sp = await searchParams;
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Panel Staff</h1>
          <p className="text-xs text-slate-500">Akses terbatas: POS, pesanan, dan inventaris.</p>
        </div>
        {sp.akses === 'ditolak' ? (
          <div className="panel flex items-start gap-3 border-amber-500/30 p-4 text-xs text-amber-200">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-400" />
            <span>Akses ditolak. Halaman itu hanya untuk owner.</span>
          </div>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { href: '/admin/pos', label: 'POS Kasir', desc: 'Transaksi cepat di toko' },
            { href: '/admin/pesanan', label: 'Pesanan', desc: 'Kelola pesanan online' },
            { href: '/admin/inventaris', label: 'Inventaris', desc: 'Cek dan ubah stok' },
          ].map((c) => (
            <Link key={c.href} href={c.href} className="panel card-hover block p-5">
              <div className="text-sm font-black">{c.label}</div>
              <div className="mt-1 text-xs text-slate-500">{c.desc}</div>
            </Link>
          ))}
        </div>
      </div>
    );
  }
  const [stats, products] = await Promise.all([
    serverApi<Stats>('/stats'),
    serverApi<TopProducts>('/stats/products'),
  ]);

  if (!stats) {
    return (
      <div className="panel grid place-items-center p-16 text-center">
        <AlertTriangle size={28} className="text-amber-400" />
        <h1 className="mt-3 text-lg font-black">API belum berjalan</h1>
        <p className="mt-1 text-xs text-slate-400">Jalankan <code className="rounded bg-white/10 px-1">bun run dev</code> untuk menyalakan API NestJS di port 4000.</p>
      </div>
    );
  }

  const maxDay = Math.max(...stats.last7.map((d) => d.total), 1);
  const cards = [
    { label: 'Total omzet', value: idr(stats.revenue), hint: `${stats.orderCount} pesanan · 7 hari lalu ${idr(stats.previous7Revenue)}`, icon: Banknote, accent: 'text-orange-400' },
    { label: 'Omzet hari ini', value: idr(stats.todayRevenue), hint: `${stats.todayOrderCount} transaksi · ${stats.stockInToday ?? 0} unit stok masuk`, icon: TrendingUp, accent: 'text-lime-300' },
    { label: 'Rata-rata transaksi', value: idr(stats.averageOrder), hint: `${stats.paidCount} pembayaran lunas`, icon: ShoppingCart, accent: 'text-sky-300' },
    { label: 'Pelanggan', value: String(stats.customerCount), hint: `${stats.posCount} transaksi POS`, icon: Users, accent: 'text-violet-300' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Ringkasan toko</h1>
          <p className="text-xs text-slate-500">Data langsung dari API NestJS · JSON store demo</p>
        </div>
        <Link href="/admin/pos" className="btn btn-primary !py-2 !text-xs">
          <ScanBarcode size={14} /> Buka POS
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="panel p-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-widest text-slate-500">{card.label}</span>
              <card.icon size={16} className={card.accent} />
            </div>
            <div className="mt-2 text-xl font-black">{card.value}</div>
            <div className="mt-1 text-[10px] text-slate-500">{card.hint}</div>
          </div>
        ))}
      </div>

      <div className="panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-black">Target omzet bulan ini</h2>
          <span className="text-[11px] text-slate-500">
            {idr(stats.monthlyRevenue)} / {idr(stats.monthlyTarget)}
          </span>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-300"
            style={{ width: `${Math.min(100, Math.round((stats.monthlyRevenue / Math.max(1, stats.monthlyTarget)) * 100))}%` }}
          />
        </div>
        <div className="mt-1 text-[10px] text-slate-500">
          {Math.min(100, Math.round((stats.monthlyRevenue / Math.max(1, stats.monthlyTarget)) * 100))}% dari target
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="panel p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black">Omzet 7 hari</h2>
            <span className="chip">Rupiah</span>
          </div>
          <div className="mt-6 flex h-40 items-end gap-2">
            {stats.last7.map((day) => (
              <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex h-full w-full items-end">
                  <div
                    className="w-full rounded-t-md bg-gradient-to-t from-orange-600/40 to-orange-400 transition-all hover:from-orange-500/60 hover:to-amber-300"
                    style={{ height: `${Math.max(4, (day.total / maxDay) * 100)}%` }}
                    title={`${day.label}: ${idr(day.total)}`}
                  />
                </div>
                <div className="text-[10px] text-slate-500">{day.label}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-between border-t border-white/5 pt-3 text-[10px] text-slate-500">
            <span>Transaksi POS: {stats.posCount}</span>
            <span>Puncak: {idr(maxDay)}</span>
          </div>
        </div>

        <div className="panel p-5">
          <h2 className="text-sm font-black">Status pesanan</h2>
          <div className="mt-4 space-y-2">
            {stats.statusSummary.map((row) => (
              <div key={row.status} className="flex items-center justify-between text-xs">
                <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase ${statusStyle(row.status)}`}>
                  {statusLabel(row.status)}
                </span>
                <span className="font-black">{row.count}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 border-t border-white/5 pt-3">
            <h3 className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
              <AlertTriangle size={12} /> Stok menipis
            </h3>
            <div className="mt-2 space-y-1.5">
              {stats.lowStock.map((item) => (
                <div key={item.id} className="flex justify-between gap-2 text-[10px]">
                  <span className="truncate text-slate-400">{item.name}</span>
                  <span className="shrink-0 font-bold text-amber-300">{item.stock}</span>
                </div>
              ))}
              {!stats.lowStock.length ? <div className="text-[10px] text-slate-500">Semua stok aman.</div> : null}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-black"><TrendingUp size={16} className="text-lime-300" /> Produk terlaris</h2>
            <span className="text-[10px] text-slate-500">Laba kotor {idr(stats.grossProfit)}</span>
          </div>
          <div className="divide-y divide-white/5">
            {(products?.top ?? []).slice(0, 6).map((row, index) => (
              <div key={row.id} className="flex items-center gap-3 px-5 py-2.5 text-xs">
                <span className="w-4 text-[10px] font-black text-slate-600">{index + 1}</span>
                <span className="min-w-0 flex-1 truncate">{row.name}</span>
                <span className="text-[10px] text-slate-500">{row.qty} unit</span>
                <span className="font-bold text-orange-400">{idr(row.revenue)}</span>
              </div>
            ))}
            {!products?.top.length ? <div className="px-5 py-8 text-center text-[11px] text-slate-500">Belum ada penjualan.</div> : null}
          </div>
        </div>

        <div className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-black"><Users size={16} className="text-violet-300" /> Kinerja staff</h2>
            <span className="text-[10px] text-slate-500">Refund {stats.refundCount} · {idr(stats.refundTotal)}</span>
          </div>
          <div className="divide-y divide-white/5">
            {stats.staffPerformance.map((row) => (
              <div key={row.name} className="flex items-center justify-between px-5 py-3 text-xs">
                <span className="font-semibold">{row.name}</span>
                <span className="font-bold text-orange-400">{idr(row.revenue)}</span>
              </div>
            ))}
            {!stats.staffPerformance.length ? <div className="px-5 py-8 text-center text-[11px] text-slate-500">Belum ada transaksi staff.</div> : null}
          </div>
        </div>
      </div>

      <div className="panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="flex items-center gap-2 text-sm font-black"><Package size={16} className="text-orange-400" /> Pesanan terbaru</h2>
          <Link href="/admin/pesanan" className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-400">
            Semua pesanan <ArrowUpRight size={12} />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Pelanggan</th>
                <th>Channel</th>
                <th>Metode</th>
                <th>Total</th>
                <th>Status</th>
                <th>Waktu</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent.map((order) => (
                <tr key={order.id}>
                  <td className="font-bold">{order.code}</td>
                  <td>{order.customer.name}</td>
                  <td className="uppercase text-[10px] text-slate-400">{order.channel}</td>
                  <td className="text-[11px] text-slate-400">{order.method === 'cash' ? 'Tunai' : 'Midtrans'}</td>
                  <td className="font-semibold text-orange-400">{idr(order.total)}</td>
                  <td>
                    <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase ${statusStyle(order.status)}`}>
                      {statusLabel(order.status)}
                    </span>
                  </td>
                  <td className="text-[10px] text-slate-500">{dateTimeId(order.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
