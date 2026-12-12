import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Scale, Search, SlidersHorizontal } from 'lucide-react';
import {
  ALL_BRANDS,
  CATEGORIES,
  COMPONENTS,
  brandsFor,
  type Category,
} from '@juraganpc/catalog';
import { CategoryIcon } from '@/components/category-icon';
import { Reveal } from '@/components/reveal';
import { AddToCartButton } from '@/components/add-to-cart-button';
import { BuyNowButton } from '@/components/buy-now-button';
import { idr, tierLabel } from '@/lib/format';
import { productImage } from '@/lib/product-image';
import { serverApi } from '@/lib/api';

export const metadata: Metadata = {
  title: 'Katalog Komponen PC 2026 — JuraganPC',
  description: 'Cari CPU, VGA, motherboard, RAM, SSD, PSU, casing, cooling, monitor, dan aksesori.',
};

const BUCKETS = [
  { key: '', label: 'Semua harga', min: 0, max: Infinity },
  { key: 'low', label: 'Di bawah Rp 2 juta', min: 0, max: 2_000_000 },
  { key: 'mid', label: 'Rp 2 - 5 juta', min: 2_000_000, max: 5_000_000 },
  { key: 'high', label: 'Rp 5 - 10 juta', min: 5_000_000, max: 10_000_000 },
  { key: 'top', label: 'Di atas Rp 10 juta', min: 10_000_000, max: Infinity },
];

const PER_PAGE = 24;

function pageHref(sp: Record<string, string | undefined>, page: number): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(sp)) {
    if (value && key !== 'page') params.set(key, value);
  }
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return `/katalog${query ? `?${query}` : ''}`;
}

export default async function KatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string; brand?: string; harga?: string; q?: string; sort?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const category = CATEGORIES.find((c) => c.key === sp.kategori)?.key;
  const bucket = BUCKETS.find((b) => b.key === sp.harga) ?? BUCKETS[0];
  const sort = sp.sort ?? 'populer';
  const page = Math.max(1, Number(sp.page ?? 1) || 1);

  let rows = COMPONENTS.filter((c) => {
    if (category && c.category !== category) return false;
    if (sp.brand && c.brand !== sp.brand) return false;
    if (c.price < bucket.min || c.price > bucket.max) return false;
    if (sp.q) {
      const q = sp.q.toLowerCase();
      if (!`${c.brand} ${c.model} ${tierLabel(c.tier)}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  if (sort === 'murah') rows = [...rows].sort((a, b) => a.price - b.price);
  else if (sort === 'mahal') rows = [...rows].sort((a, b) => b.price - a.price);
  else if (sort === 'nama') rows = [...rows].sort((a, b) => a.model.localeCompare(b.model));
  else if (sort === 'baru') rows = [...rows].sort((a, b) => String(b.specs.released ?? '').localeCompare(String(a.specs.released ?? '')));
  else rows = [...rows].sort((a, b) => b.stock - a.stock);

  const live = await serverApi<{ components: { id: string; image?: string }[] }>('/catalog');
  const images = new Map((live?.components ?? []).map((row) => [row.id, row.image]));
  const brandOptions = category ? brandsFor(category as Category) : ALL_BRANDS;
  const totalPages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const current = Math.min(page, totalPages);
  const shown = rows.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  return (
    <div className="container-x py-10">
      <div className="mb-6">
        <div className="chip"><SlidersHorizontal size={12} /> Katalog 2026</div>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Semua komponen</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          {COMPONENTS.length} komponen dari {ALL_BRANDS.length} merek, termasuk model yang rilis sampai November 2026.
          Foto memakai gambar asli berlisensi.
        </p>
      </div>

      <form className="panel mb-6 grid gap-3 p-4 md:grid-cols-[1.4fr_1fr_1fr_1fr_auto]" action="/katalog">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            name="q"
            defaultValue={sp.q ?? ''}
            placeholder="Cari model atau merek..."
            className="field !pl-9"
            aria-label="Cari komponen"
          />
        </div>
        <select name="kategori" defaultValue={sp.kategori ?? ''} className="field" aria-label="Filter kategori">
          <option value="">Semua kategori</option>
          {CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>{c.label}</option>
          ))}
        </select>
        <select name="brand" defaultValue={sp.brand ?? ''} className="field" aria-label="Filter merek">
          <option value="">Semua merek</option>
          {brandOptions.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
        <select name="harga" defaultValue={sp.harga ?? ''} className="field" aria-label="Filter harga">
          {BUCKETS.map((b) => (
            <option key={b.key} value={b.key}>{b.label}</option>
          ))}
        </select>
        <div className="flex gap-2">
          <select name="sort" defaultValue={sort} className="field !w-auto" aria-label="Urutkan">
            <option value="populer">Stok</option>
            <option value="baru">Terbaru</option>
            <option value="murah">Termurah</option>
            <option value="mahal">Termahal</option>
            <option value="nama">Nama</option>
          </select>
          <button type="submit" className="btn btn-primary !px-4">Cari</button>
        </div>
      </form>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href="/katalog" className={`chip ${!category ? 'chip-brand' : ''}`}>Semua</Link>
        {CATEGORIES.map((c) => (
          <Link
            key={c.key}
            href={`/katalog?kategori=${c.key}`}
            className={`chip ${category === c.key ? 'chip-brand' : ''}`}
          >
            {c.short}
          </Link>
        ))}
      </div>

      <div className="mb-4 text-xs text-slate-500">
        Menampilkan {shown.length} dari {rows.length} komponen
        {sp.brand ? ` · merek ${sp.brand}` : ''}
      </div>

      {shown.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((item, i) => (
            <Reveal key={item.id} delay={Math.min(i * 20, 160)}>
              <article className="card-hover flex h-full flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0d1421]">
                <Link href={`/produk/${item.id}`} className="relative block h-36 overflow-hidden bg-[#0b111c]">
                  <img
                    src={productImage(item.category, images.get(item.id))}
                    alt={`Foto ${item.brand} ${item.model}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0d1421] via-transparent to-transparent" />
                  <span className="absolute left-2.5 top-2.5 chip !py-0.5 !text-[9px]">{tierLabel(item.tier)}</span>
                  {item.specs.released ? (
                    <span className="absolute right-2.5 top-2.5 rounded bg-lime-400 px-1.5 py-0.5 text-[9px] font-black text-[#0b111c]">
                      Baru {String(item.specs.released)}
                    </span>
                  ) : (
                    <span className="absolute right-2.5 top-2.5 rounded bg-black/50 px-1.5 py-0.5 text-[9px] font-bold text-slate-300">
                      stok {item.stock}
                    </span>
                  )}
                </Link>
                <div className="flex flex-1 flex-col p-3.5">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <CategoryIcon category={item.category} size={11} className="text-orange-400/70" />
                    {item.brand}
                  </div>
                  <h3 className="mt-0.5 text-sm font-bold leading-snug">
                    <Link href={`/produk/${item.id}`} className="hover:text-orange-300">{item.model}</Link>
                  </h3>
                  <div className="mt-1 flex flex-wrap gap-1 text-[10px] text-slate-400">
                    {Object.entries(item.specs)
                      .filter(([key]) => ['socket', 'ramType', 'vram', 'wattage', 'capacity', 'refresh', 'size'].includes(key))
                      .slice(0, 2)
                      .map(([key, value]) => (
                        <span key={key} className="rounded bg-white/5 px-1.5 py-0.5">
                          {Array.isArray(value) ? value.join('/') : String(value)}
                          {key === 'wattage' ? 'W' : key === 'vram' || key === 'capacity' ? 'GB' : ''}
                        </span>
                      ))}
                  </div>
                  <div className="mt-auto pt-3">
                    <div className="text-base font-black text-orange-400">{idr(item.price)}</div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                      <Link href={`/produk/${item.id}`} className="inline-flex items-center gap-1 text-slate-300 hover:text-orange-300">
                        Detail <ArrowRight size={11} />
                      </Link>
                      <Link href={`/bandingkan?ids=${item.id}`} className="inline-flex items-center gap-1 text-slate-500 hover:text-orange-300">
                        <Scale size={11} /> Banding
                      </Link>
                      <AddToCartButton id={item.id} compact />
                      <BuyNowButton id={item.id} />
                    </div>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      ) : (
        <div className="panel grid place-items-center py-20 text-center">
          <p className="text-sm text-slate-400">Tidak ada komponen dengan filter ini.</p>
          <Link href="/katalog" className="btn btn-ghost mt-4 !py-2 !text-xs">Hapus filter</Link>
        </div>
      )}

      {totalPages > 1 ? (
        <nav className="mt-8 flex flex-wrap items-center justify-center gap-1.5" aria-label="Halaman katalog">
          {current > 1 ? (
            <Link href={pageHref(sp, current - 1)} className="btn btn-ghost !px-3 !py-1.5 !text-xs">Sebelumnya</Link>
          ) : null}
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
            <Link
              key={n}
              href={pageHref(sp, n)}
              aria-current={n === current ? 'page' : undefined}
              className={`grid h-8 w-8 place-items-center rounded-lg text-xs font-bold ${
                n === current ? 'bg-orange-500 text-[#190c01]' : 'border border-white/10 text-slate-400 hover:bg-white/5'
              }`}
            >
              {n}
            </Link>
          ))}
          {current < totalPages ? (
            <Link href={pageHref(sp, current + 1)} className="btn btn-ghost !px-3 !py-1.5 !text-xs">Berikutnya</Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
