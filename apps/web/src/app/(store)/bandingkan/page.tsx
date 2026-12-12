import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Scale, X } from 'lucide-react';
import { COMPONENTS, categoryLabel } from '@juraganpc/catalog';
import { idr, tierLabel } from '@/lib/format';
import { productImage } from '@/lib/product-image';
import { ComparePicker } from '@/components/compare-picker';
import { serverApi } from '@/lib/api';

export const metadata: Metadata = {
  title: 'Bandingkan Komponen — JuraganPC',
  description: 'Bandingkan harga dan spesifikasi hingga tiga komponen sekaligus.',
};

const LABELS: Record<string, string> = {
  socket: 'Socket',
  ramType: 'Tipe RAM',
  formFactor: 'Form factor',
  tdp: 'TDP',
  cores: 'Core',
  threads: 'Thread',
  boost: 'Boost',
  vram: 'VRAM',
  wattage: 'Daya',
  efficiency: 'Efisiensi',
  capacity: 'Kapasitas',
  speed: 'Kecepatan',
  interface: 'Antarmuka',
  read: 'Baca',
  size: 'Ukuran',
  refresh: 'Refresh',
  panel: 'Panel',
  connection: 'Koneksi',
  switch: 'Switch',
  layout: 'Layout',
  weight: 'Berat',
  dpi: 'DPI',
  tdpRating: 'Pendinginan',
  height: 'Tinggi',
  released: 'Rilis',
};

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const sp = await searchParams;
  const ids = (sp.ids ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, 3);
  const items = ids
    .map((id) => COMPONENTS.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  if (ids.length && !items.length) notFound();

  const live = await serverApi<{ components: { id: string; image?: string }[] }>('/catalog');
  const imageOf = (id: string, category: string) =>
    live?.components.find((row) => row.id === id)?.image ?? productImage(category);
  const keys = [...new Set(items.flatMap((item) => Object.keys(item.specs)))];
  const cheapest = items.length > 1 ? Math.min(...items.map((i) => i.price)) : null;

  return (
    <div className="container-x py-10">
      <div className="mb-6">
        <div className="chip"><Scale size={12} /> Pembanding</div>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Bandingkan komponen</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Pilih sampai tiga produk dari kategori yang sama. Harga termurah ditandai hijau.
        </p>
      </div>

      <ComparePicker selected={ids} all={COMPONENTS.map((c) => ({ id: c.id, name: `${c.brand} ${c.model}`, category: c.category, price: c.price }))} />

      {items.length ? (
        <div className="panel mt-5 overflow-x-auto">
          <table className="table min-w-[720px]">
            <thead>
              <tr>
                <th className="w-40">Produk</th>
                {items.map((item) => (
                  <th key={item.id} className="min-w-[200px]">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-500">{item.brand}</div>
                        <Link href={`/produk/${item.id}`} className="text-xs font-bold normal-case tracking-normal text-slate-100 hover:text-orange-300">
                          {item.model}
                        </Link>
                      </div>
                      <Link href={`/bandingkan?ids=${ids.filter((id) => id !== item.id).join(',')}`} aria-label="Hapus dari pembanding" className="text-slate-500 hover:text-rose-400">
                        <X size={13} />
                      </Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="text-[11px] text-slate-400">Foto</td>
                {items.map((item) => (
                  <td key={item.id}>
                    <img src={imageOf(item.id, item.category)} alt="" className="h-20 w-28 rounded-lg object-cover" />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="text-[11px] text-slate-400">Harga</td>
                {items.map((item) => (
                  <td key={item.id} className={`text-sm font-black ${item.price === cheapest ? 'text-lime-300' : 'text-orange-400'}`}>
                    {idr(item.price)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="text-[11px] text-slate-400">Kategori</td>
                {items.map((item) => (
                  <td key={item.id} className="text-[11px]">{categoryLabel(item.category)}</td>
                ))}
              </tr>
              <tr>
                <td className="text-[11px] text-slate-400">Tier</td>
                {items.map((item) => (
                  <td key={item.id} className="text-[11px]">{tierLabel(item.tier)}</td>
                ))}
              </tr>
              <tr>
                <td className="text-[11px] text-slate-400">Stok</td>
                {items.map((item) => (
                  <td key={item.id} className="text-[11px]">{item.stock}</td>
                ))}
              </tr>
              {keys.map((key) => (
                <tr key={key}>
                  <td className="text-[11px] text-slate-400">{LABELS[key] ?? key}</td>
                  {items.map((item) => {
                    const value = item.specs[key];
                    return (
                      <td key={item.id} className="text-[11px]">
                        {value === undefined ? '—' : Array.isArray(value) ? value.join(', ') : String(value)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="panel mt-5 grid place-items-center py-16 text-center">
          <Scale size={26} className="text-slate-600" />
          <p className="mt-3 text-sm text-slate-400">Belum ada produk dipilih.</p>
          <Link href="/katalog" className="btn btn-primary mt-4 !py-2 !text-xs">Pilih dari katalog</Link>
        </div>
      )}
    </div>
  );
}
