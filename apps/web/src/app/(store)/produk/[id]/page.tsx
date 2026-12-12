import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Box, CheckCircle2, Scale, ShieldCheck } from 'lucide-react';
import { CATEGORIES, COMPONENTS, categoryLabel, type Component } from '@juraganpc/catalog';
import { CategoryIcon } from '@/components/category-icon';
import { idr, tierLabel } from '@/lib/format';
import { productImage } from '@/lib/product-image';
import { WishlistButton } from '@/components/wishlist-button';
import { AddToCartButton } from '@/components/add-to-cart-button';
import { serverApi } from '@/lib/api';

const SPEC_LABELS: Record<string, string> = {
  socket: 'Socket',
  ramType: 'Tipe memori',
  formFactor: 'Form factor',
  m2: 'Slot M.2',
  tdp: 'TDP',
  tdpRating: 'Daya pendinginan',
  cores: 'Core',
  threads: 'Thread',
  boost: 'Boost clock',
  vram: 'VRAM',
  wattage: 'Daya',
  efficiency: 'Efisiensi',
  modular: 'Kabel',
  capacity: 'Kapasitas',
  speed: 'Kecepatan',
  modules: 'Jumlah modul',
  interface: 'Antarmuka',
  read: 'Baca',
  size: 'Ukuran',
  material: 'Material',
  sockets: 'Socket didukung',
  height: 'Tinggi',
  count: 'Jumlah fan',
  airflow: 'Aliran udara',
  connection: 'Koneksi',
  weight: 'Berat',
  dpi: 'DPI',
  type: 'Tipe',
  layout: 'Layout',
  switch: 'Switch',
  resolution: 'Resolusi',
  refresh: 'Refresh rate',
  panel: 'Panel',
  released: 'Rilis',
};

function specText(value: string | number | string[]): string {
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'number') return value.toLocaleString('id-ID');
  return value;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const item = COMPONENTS.find((c) => c.id === id);
  if (!item) return { title: 'Produk — JuraganPC' };
  return {
    title: `${item.brand} ${item.model} — JuraganPC`,
    description: `${item.brand} ${item.model}: ${idr(item.price)}. Cek spesifikasi, stok, dan kompatibilitas.`,
  };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = COMPONENTS.find((c) => c.id === id);
  if (!item) notFound();
  const live = await serverApi<{ components: { id: string; image?: string }[] }>('/catalog');
  const image = live?.components.find((row) => row.id === item.id)?.image ?? productImage(item.category);

  const related = COMPONENTS.filter((c) => c.category === item.category && c.id !== item.id)
    .sort((a, b) => Math.abs(a.price - item.price) - Math.abs(b.price - item.price))
    .slice(0, 4);
  const isNew = Boolean(item.specs.released);
  const compatibility: string[] = [];
  if (item.category === 'cpu') {
    compatibility.push(`Butuh motherboard socket ${item.specs.socket}.`);
    if (Number(item.specs.tdp) > 65) compatibility.push(`TDP ${item.specs.tdp}W, pakai cooler yang memadai.`);
  }
  if (item.category === 'motherboard') {
    compatibility.push(`Socket ${item.specs.socket}, RAM ${item.specs.ramType}.`);
  }
  if (item.category === 'ram') compatibility.push(`Hanya untuk motherboard ${item.specs.ramType}.`);
  if (item.category === 'gpu') compatibility.push(`Perkiraan daya ${item.specs.tdp}W. Cek watt PSU.`);
  if (item.category === 'psu') compatibility.push(`Daya ${item.specs.wattage}W, ${item.specs.efficiency}.`);

  return (
    <div className="container-x py-10">
      <nav className="mb-5 text-[11px] text-slate-500" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-white">Beranda</Link>
        <span className="mx-2">/</span>
        <Link href={`/katalog?kategori=${item.category}`} className="hover:text-white">{categoryLabel(item.category)}</Link>
        <span className="mx-2">/</span>
        <span className="text-slate-300">{item.model}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1fr_450px]">
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b111c]">
          <div className="relative aspect-[4/3]">
            {/* Foto asli berlisensi, lihat IMAGE-CREDITS.md */}
            <img
              src={image}
              alt={`Foto ${item.brand} ${item.model}`}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070b12]/60 to-transparent" />
            <span className="absolute left-3 top-3 chip chip-brand">{tierLabel(item.tier)}</span>
            {isNew ? (
              <span className="absolute right-3 top-3 rounded-full bg-lime-400 px-2.5 py-1 text-[10px] font-black text-[#0b111c]">
                Baru {String(item.specs.released)}
              </span>
            ) : null}
          </div>
          <p className="border-t border-white/5 px-4 py-2 text-[10px] text-slate-500">
            Foto asli berlisensi dari Wikimedia Commons. Lihat <code>IMAGE-CREDITS.md</code>. Foto per SKU bisa diganti dari panel admin.
          </p>
        </div>

        <div className="panel h-fit p-6">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-slate-500">
            <CategoryIcon category={item.category} size={14} className="text-orange-400" />
            {categoryLabel(item.category)} · {item.brand}
          </div>
          <h1 className="mt-2 text-2xl font-black tracking-tight">{item.brand} {item.model}</h1>
          <div className="mt-3 flex items-end justify-between gap-3">
            <div className="text-3xl font-black text-orange-400">{idr(item.price)}</div>
            <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${item.stock > 0 ? 'bg-lime-500/15 text-lime-300' : 'bg-rose-500/15 text-rose-300'}`}>
              {item.stock > 0 ? `Stok ${item.stock}` : 'Stok habis'}
            </span>
          </div>

          {compatibility.length ? (
            <div className="mt-4 rounded-xl border border-sky-500/20 bg-sky-500/5 p-3 text-[11px] leading-relaxed text-sky-100/90">
              {compatibility.map((line) => (
                <div key={line} className="flex gap-2">
                  <CheckCircle2 size={12} className="mt-0.5 shrink-0 text-sky-300" />
                  {line}
                </div>
              ))}
            </div>
          ) : null}

          <div className="mt-5 grid gap-2">
            <AddToCartButton id={item.id} />
            <WishlistButton id={item.id} />
            <Link href={`/bandingkan?ids=${item.id}`} className="btn btn-ghost">
              <Scale size={15} /> Bandingkan produk
            </Link>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-xs">
            <div>
              <dt className="text-[10px] uppercase tracking-widest text-slate-500">Tier</dt>
              <dd className="mt-0.5 font-bold">{tierLabel(item.tier)}</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-widest text-slate-500">Kode</dt>
              <dd className="mt-0.5 font-mono text-[11px]">{item.id.slice(-6)}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_450px]">
        <section className="panel overflow-hidden">
          <div className="flex items-center gap-2 border-b border-white/10 px-5 py-4 text-sm font-black">
            <Box size={16} className="text-orange-400" /> Spesifikasi lengkap
          </div>
          <div className="divide-y divide-white/5">
            {Object.entries(item.specs).map(([key, value]) => (
              <div key={key} className="grid grid-cols-[180px_1fr] gap-3 px-5 py-3 text-xs">
                <span className="text-slate-500">{SPEC_LABELS[key] ?? key}</span>
                <span className="font-semibold text-slate-200">{specText(value)}</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-lg font-black">Produk serupa</h2>
          <div className="mt-3 space-y-2">
            {related.map((candidate) => (
              <Link
                key={candidate.id}
                href={`/produk/${candidate.id}`}
                className="panel-soft card-hover flex items-center gap-3 p-3"
              >
                <img src={productImage(candidate.category)} alt="" className="h-14 w-14 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold">{candidate.brand} {candidate.model}</div>
                  <div className="text-[10px] text-slate-500">stok {candidate.stock}</div>
                </div>
                <div className="shrink-0 text-xs font-black text-orange-400">{idr(candidate.price)}</div>
              </Link>
            ))}
          </div>
          <div className="panel-soft mt-4 flex items-start gap-2 p-4 text-[11px] leading-relaxed text-slate-400">
            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-lime-300" />
            Semua komponen dicek kompatibel di simulator. Garansi dan RMA mengikuti ketentuan distributor resmi.
          </div>
          <Link href="/rakit" className="btn btn-ghost mt-3 w-full !py-2 !text-xs">
            Buka simulator <ArrowRight size={13} />
          </Link>
        </section>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        {CATEGORIES.filter((c) => c.key !== item.category).slice(0, 8).map((cat) => (
          <Link key={cat.key} href={`/katalog?kategori=${cat.key}`} className="chip hover:border-orange-500/40">
            {cat.short}
          </Link>
        ))}
      </div>
    </div>
  );
}
