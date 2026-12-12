import type { Metadata } from 'next';
import Link from 'next/link';
import { BarChart3 } from 'lucide-react';
import { COMPONENTS, type Component } from '@juraganpc/catalog';
import { idr } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Benchmark estimasi — JuraganPC',
  description: 'Perkiraan skor CPU dan GPU dari spesifikasi katalog JuraganPC.',
};

function cpuScore(item: Component) {
  const cores = Number(item.specs.cores ?? 0);
  const threads = Number(item.specs.threads ?? 0);
  const boost = parseFloat(String(item.specs.boost ?? '0'));
  const tdp = Number(item.specs.tdp ?? 0);
  return Math.round(cores * 900 + threads * 200 + (Number.isFinite(boost) ? boost * 1800 : 0) + (tdp <= 65 ? 500 : 0));
}

function gpuScore(item: Component) {
  const vram = Number(item.specs.vram ?? 0);
  const tdp = Number(item.specs.tdp ?? 0);
  const base = item.tier === 'sultan' ? 9000 : item.tier === 'high' ? 6500 : item.tier === 'mid' ? 4000 : 2000;
  return Math.round(vram * 900 + base + tdp * 10);
}

const GROUPS = [
  { key: 'cpu', title: 'Prosesor (CPU)', score: cpuScore, note: 'Core, thread, dan boost.' },
  { key: 'gpu', title: 'Kartu grafis (GPU)', score: gpuScore, note: 'VRAM, tier, dan TDP.' },
];

export default function BenchmarkPage() {
  return (
    <div className="container-x py-10">
      <div className="chip"><BarChart3 size={12} /> Estimasi</div>
      <h1 className="mt-3 text-3xl font-black tracking-tight">Benchmark estimasi</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-400">
        Skor dihitung dari spesifikasi katalog, bukan hasil pengujian. Pakai untuk membandingkan produk di toko ini, bukan sebagai angka review.
      </p>

      {GROUPS.map((group) => {
        const rows = COMPONENTS.filter((item) => item.category === group.key)
          .map((item) => ({ item, score: group.score(item) }))
          .sort((a, b) => b.score - a.score)
          .slice(0, 8);
        const max = Math.max(...rows.map((row) => row.score), 1);
        return (
          <section key={group.key} className="panel mt-5 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-4">
              <h2 className="text-sm font-black">{group.title}</h2>
              <span className="text-[10px] text-slate-500">{group.note} Data katalog, bukan hasil uji.</span>
            </div>
            <div className="divide-y divide-white/5">
              {rows.map((row, index) => (
                <div key={row.item.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="w-4 text-[10px] font-bold text-slate-500">{index + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <Link href={`/produk/${row.item.id}`} className="truncate text-xs font-bold hover:text-orange-300">
                        {row.item.brand} {row.item.model}
                      </Link>
                      <span className="shrink-0 text-[11px] font-black text-orange-400">{row.score.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                        <div className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-300" style={{ width: `${Math.round((row.score / max) * 100)}%` }} />
                      </div>
                      <span className="shrink-0 text-[10px] text-slate-500">{idr(row.item.price)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}

      <div className="panel mt-5 p-5 text-[11px] leading-relaxed text-slate-400">
        <p className="font-bold text-slate-200">Cara membaca</p>
        <p className="mt-1">
          Skor CPU memakai jumlah core, thread, dan clock boost. Skor GPU memakai VRAM, tier katalog, dan TDP.
          Angka ini hanya estimasi kasar. Hasil game dan aplikasi nyata bisa berbeda karena arsitektur, driver, dan pendinginan.
        </p>
        <p className="mt-2">
          Bandingkan produk dengan <Link href="/bandingkan" className="text-orange-300 hover:underline">komparasi komponen</Link>.
        </p>
      </div>
    </div>
  );
}