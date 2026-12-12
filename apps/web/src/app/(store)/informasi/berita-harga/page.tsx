import type { Metadata } from 'next';
import Link from 'next/link';
import { LineChart } from 'lucide-react';
import { CATEGORIES, COMPONENTS, categoryLabel, type Component } from '@juraganpc/catalog';
import { serverApi } from '@/lib/api';
import { dateTimeId, idr } from '@/lib/format';

interface PriceHistory {
  summary: { tracked: number; up: number; down: number; flat: number };
  changes: { id: string; name: string; current: number; previous: number; change: number; percent: number; previousAt: string }[];
}

export const metadata: Metadata = { title: 'Berita harga — JuraganPC' };

function median(values: number[]) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

export default async function PriceNewsPage() {
  const history = await serverApi<PriceHistory>('/price-history');
  const rows = CATEGORIES.map((category) => {
    const items = COMPONENTS.filter((item) => item.category === category.key);
    const prices = items.map((item) => item.price);
    const cheapest = items.reduce<Component | null>(
      (best, item) => (!best || item.price < best.price ? item : best),
      null,
    );
    return {
      key: category.key,
      label: categoryLabel(category.key),
      count: items.length,
      min: prices.length ? Math.min(...prices) : 0,
      max: prices.length ? Math.max(...prices) : 0,
      mid: median(prices),
      cheapest,
    };
  }).filter((row) => row.count > 0);

  return (
    <div className="container-x py-10">
      <div className="chip"><LineChart size={12} /> Harga</div>
      <h1 className="mt-3 text-3xl font-black tracking-tight">Berita harga</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-400">
        Harga dicatat otomatis sekali sehari dan setiap kali harga diubah. Angka dalam Rupiah dan sudah termasuk PPN.
        Riwayat singkat, bukan data pasar.
      </p>

      {history ? (
        <>
          <div className="mt-5 grid gap-3 sm:grid-cols-4">
            {[
              { label: 'Dipantau', value: history.summary.tracked, className: 'text-slate-200' },
              { label: 'Naik', value: history.summary.up, className: 'text-rose-300' },
              { label: 'Turun', value: history.summary.down, className: 'text-lime-300' },
              { label: 'Tetap', value: history.summary.flat, className: 'text-slate-400' },
            ].map((card) => (
              <div key={card.label} className="panel p-4">
                <div className="text-[10px] uppercase tracking-widest text-slate-500">{card.label}</div>
                <div className={`mt-1 text-lg font-black ${card.className}`}>{card.value}</div>
              </div>
            ))}
          </div>

          <section className="panel mt-4 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-4">
              <h2 className="text-sm font-black">Perubahan harga terbaru</h2>
              <span className="text-[10px] text-slate-500">Dibanding catatan harga sebelumnya</span>
            </div>
            {history.changes.length ? (
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr><th>Produk</th><th>Sebelumnya</th><th>Sekarang</th><th>Perubahan</th><th>Sejak</th></tr>
                  </thead>
                  <tbody>
                    {history.changes.map((row) => (
                      <tr key={row.id}>
                        <td className="text-xs font-semibold">
                          <Link href={`/produk/${row.id}`} className="hover:text-orange-300">{row.name}</Link>
                        </td>
                        <td className="text-[11px] text-slate-400">{idr(row.previous)}</td>
                        <td className="text-[11px] font-bold">{idr(row.current)}</td>
                        <td className={`whitespace-nowrap text-[11px] font-bold ${row.change > 0 ? 'text-rose-300' : 'text-lime-300'}`}>
                          {row.change > 0 ? '+' : ''}{row.percent}% ({row.change > 0 ? '+' : ''}{idr(row.change)})
                        </td>
                        <td className="whitespace-nowrap text-[10px] text-slate-500">{dateTimeId(row.previousAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-5 py-6 text-[11px] text-slate-500">
                Belum ada perubahan harga. Riwayat mulai tercatat hari ini dan akan bertambah setiap hari atau saat harga diubah.
              </p>
            )}
          </section>
        </>
      ) : null}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((row) => (
          <section key={row.key} className="panel p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-black">{row.label}</h2>
              <span className="text-[10px] text-slate-500">{row.count} produk</span>
            </div>
            <dl className="mt-3 space-y-1 text-[11px]">
              <div className="flex justify-between"><dt className="text-slate-500">Termurah</dt><dd className="font-bold text-lime-300">{idr(row.min)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Median</dt><dd className="font-bold text-slate-200">{idr(row.mid)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Tertinggi</dt><dd className="font-bold text-orange-400">{idr(row.max)}</dd></div>
            </dl>
            {row.cheapest ? (
              <Link href={`/produk/${row.cheapest.id}`} className="mt-3 block truncate text-[10px] text-slate-400 hover:text-orange-300">
                Termurah: {row.cheapest.brand} {row.cheapest.model}
              </Link>
            ) : null}
          </section>
        ))}
      </div>

      <div className="panel mt-5 p-5 text-[11px] leading-relaxed text-slate-400">
        Harga berasal dari data katalog JuraganPC dan dapat berubah tanpa pemberitahuan. Riwayat disimpan terpisah per produk
        dan dipangkas otomatis agar tetap ringkas. Untuk perbandingan produk, buka <Link href="/bandingkan" className="text-orange-300 hover:underline">komparasi komponen</Link>.
      </div>
    </div>
  );
}