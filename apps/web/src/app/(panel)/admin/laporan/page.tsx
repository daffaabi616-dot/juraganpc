import { redirect } from 'next/navigation';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { getSession, serverApi } from '@/lib/api';
import { dateId, idr } from '@/lib/format';
import { ReportView } from '@/components/report-view';

interface SalesReport {
  from: string;
  to: string;
  revenue: number;
  orderCount: number;
  paidCount: number;
  averageOrder: number;
  itemRevenue: number;
  cogs: number;
  grossProfit: number;
  grossMarginPercent: number;
  itemsSold: number;
  refundCount: number;
  refundTotal: number;
  topProducts: { id: string; name: string; qty: number; revenue: number; cost: number; profit: number }[];
  byCategory: { category: string; label: string; revenue: number }[];
  byStaff: { name: string; revenue: number; orders: number }[];
  paymentMix: { method: string; total: number }[];
  daily: { date: string; label: string; total: number; orders: number }[];
}

export default async function AdminReportPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const user = await getSession();
  if (user?.role !== 'owner') redirect('/admin?akses=ditolak');
  const sp = await searchParams;
  const query = new URLSearchParams();
  if (sp.from) query.set('from', sp.from);
  if (sp.to) query.set('to', sp.to);
  const suffix = query.toString() ? `?${query.toString()}` : '';
  const sales = await serverApi<SalesReport>(`/reports/summary${suffix}`);
  const maxDay = sales ? Math.max(...sales.daily.map((d) => d.total), 1) : 1;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Laporan</h1>
          <p className="text-xs text-slate-500">Penjualan per periode, produk, kategori, dan staff. Angka dari pesanan lunas.</p>
        </div>
      </div>

      <form action="/admin/laporan" className="panel flex flex-wrap items-end gap-3 p-4">
        <div>
          <label className="label" htmlFor="from">Dari</label>
          <input id="from" type="date" name="from" defaultValue={sp.from ?? sales?.from ?? ''} className="field !w-auto !py-2 !text-xs" />
        </div>
        <div>
          <label className="label" htmlFor="to">Sampai</label>
          <input id="to" type="date" name="to" defaultValue={sp.to ?? sales?.to ?? ''} className="field !w-auto !py-2 !text-xs" />
        </div>
        <button className="btn btn-primary !py-2 !text-xs">Terapkan</button>
        <div className="ml-auto flex gap-2">
          <a href={`/svc/reports/export.pdf${suffix}`} className="btn btn-ghost !py-2 !text-xs"><FileText size={13} /> PDF</a>
          <a href={`/svc/reports/export.xls${suffix}`} className="btn btn-ghost !py-2 !text-xs"><FileSpreadsheet size={13} /> Excel</a>
        </div>
      </form>

      {sales ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Omzet lunas', value: idr(sales.revenue), note: `${sales.from} – ${sales.to}` },
              { label: 'Pesanan', value: String(sales.orderCount), note: `${sales.paidCount} lunas` },
              { label: 'Rata-rata', value: idr(sales.averageOrder), note: `${sales.itemsSold} item terjual` },
              { label: 'Laba kotor', value: idr(sales.grossProfit), note: `HPP ${idr(sales.cogs)} · margin ${sales.grossMarginPercent}%` },
            ].map((card) => (
              <div key={card.label} className="panel p-4">
                <div className="text-[10px] uppercase tracking-widest text-slate-500">{card.label}</div>
                <div className="mt-1 text-xl font-black">{card.value}</div>
                <div className="text-[10px] text-slate-500">{card.note}</div>
              </div>
            ))}
          </div>

          <div className="panel p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black">Tren harian</h2>
              <span className="text-[10px] text-slate-500">Refund {sales.refundCount} · {idr(sales.refundTotal)}</span>
            </div>
            <div className="mt-5 flex h-32 items-end gap-1 overflow-x-auto">
              {sales.daily.map((day) => (
                <div key={day.date} className="flex min-w-[10px] flex-1 flex-col items-center gap-1">
                  <div className="flex h-full w-full items-end">
                    <div className="w-full rounded-t bg-gradient-to-t from-orange-600/40 to-orange-400" style={{ height: `${Math.max(3, (day.total / maxDay) * 100)}%` }} title={`${day.label}: ${idr(day.total)}`} />
                  </div>
                  <span className="text-[8px] text-slate-600">{day.label.split(' ')[0]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="panel overflow-hidden">
              <div className="flex items-center gap-2 border-b border-white/10 px-5 py-4 text-sm font-black"><Download size={15} className="text-orange-400" /> Produk terlaris</div>
              <div className="divide-y divide-white/5">
                {sales.topProducts.map((row) => (
                  <div key={row.id} className="flex items-center justify-between gap-2 px-5 py-2.5 text-[11px]">
                    <span className="min-w-0 flex-1 truncate">{row.name}</span>
                    <span className="text-slate-500">{row.qty}×</span>
                    <span className="text-[10px] text-slate-500">laba {idr(row.profit)}</span>
                    <span className="font-bold text-orange-400">{idr(row.revenue)}</span>
                  </div>
                ))}
                {!sales.topProducts.length ? <div className="px-5 py-8 text-center text-[11px] text-slate-500">Belum ada penjualan.</div> : null}
              </div>
            </section>

            <section className="panel overflow-hidden">
              <div className="border-b border-white/10 px-5 py-4 text-sm font-black">Per kategori</div>
              <div className="divide-y divide-white/5">
                {sales.byCategory.map((row) => (
                  <div key={row.category} className="flex items-center justify-between px-5 py-2.5 text-[11px]">
                    <span>{row.label}</span>
                    <span className="font-bold text-orange-400">{idr(row.revenue)}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel overflow-hidden">
              <div className="border-b border-white/10 px-5 py-4 text-sm font-black">Per staff</div>
              <div className="divide-y divide-white/5">
                {sales.byStaff.map((row) => (
                  <div key={row.name} className="flex items-center justify-between px-5 py-2.5 text-[11px]">
                    <span>{row.name}</span>
                    <span className="text-slate-500">{row.orders} pesanan</span>
                    <span className="font-bold text-orange-400">{idr(row.revenue)}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel overflow-hidden">
              <div className="border-b border-white/10 px-5 py-4 text-sm font-black">Metode bayar</div>
              <div className="divide-y divide-white/5">
                {sales.paymentMix.map((row) => (
                  <div key={row.method} className="flex items-center justify-between px-5 py-2.5 text-[11px]">
                    <span>{row.method}</span>
                    <span className="font-bold text-orange-400">{idr(row.total)}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between px-5 py-2.5 text-[10px] text-slate-500">
                  <span>Periode</span>
                  <span>{dateId(`${sales.from}T00:00:00`)} – {dateId(`${sales.to}T00:00:00`)}</span>
                </div>
              </div>
            </section>
          </div>
        </>
      ) : (
        <div className="panel p-10 text-center text-xs text-slate-500">Laporan belum bisa dimuat. Pastikan API berjalan.</div>
      )}

      <div className="border-t border-white/10 pt-4">
        <h2 className="mb-3 text-lg font-black">Status 250 fitur</h2>
        <ReportView />
      </div>
    </div>
  );
}
