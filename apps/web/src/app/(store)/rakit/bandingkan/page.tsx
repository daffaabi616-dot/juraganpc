import type { Metadata } from 'next';
import Link from 'next/link';
import { Scale } from 'lucide-react';
import { CATEGORIES, COMPONENTS, quote, type Category, type Component } from '@juraganpc/catalog';
import { serverApi } from '@/lib/api';
import { idr } from '@/lib/format';

export const metadata: Metadata = { title: 'Bandingkan dua build — JuraganPC' };

interface LivePreset {
  slug: string;
  name: string;
  tier: string;
  total: number;
  items: { category: Category; id: string }[];
}

export default async function CompareBuildsPage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const sp = await searchParams;
  const [live, custom] = await Promise.all([
    serverApi<{ components: Component[]; presets: LivePreset[] }>('/catalog'),
    serverApi<{ slug: string; name: string; total: number; items: { id: string }[] }[]>('/presets'),
  ]);
  const components = live?.components ?? COMPONENTS;
  const byId = new Map(components.map((item) => [item.id, item]));

  const options = [
    ...(live?.presets ?? []).map((preset) => ({
      slug: preset.slug,
      name: preset.name,
      total: preset.total,
      items: preset.items.map((item) => byId.get(item.id)).filter((item): item is Component => Boolean(item)),
    })),
    ...(custom ?? []).map((preset) => {
      const items = (preset.items ?? []).map((item) => byId.get(item.id)).filter((item): item is Component => Boolean(item));
      return { slug: preset.slug, name: preset.name, total: quote(items).total, items };
    }),
  ];

  const a = options.find((option) => option.slug === sp.a) ?? options[0];
  const b = options.find((option) => option.slug === sp.b) ?? options[1] ?? options[0];
  const categories = CATEGORIES.map((category) => category.key).filter(
    (key) => a?.items.some((item) => item.category === key) || b?.items.some((item) => item.category === key),
  );
  const aWatt = a ? quote(a.items).estimatedWatt : 0;
  const bWatt = b ? quote(b.items).estimatedWatt : 0;

  return (
    <div className="container-x py-10">
      <div className="chip"><Scale size={12} /> Pembanding build</div>
      <h1 className="mt-3 text-3xl font-black tracking-tight">Bandingkan dua build</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-400">
        Pilih dua build, lalu bandingkan komponen, harga, dan perkiraan daya. Harga dihitung dari katalog saat ini.
      </p>

      <form action="/rakit/bandingkan" className="panel mt-5 flex flex-wrap items-end gap-3 p-4">
        <div>
          <label className="label" htmlFor="build-a">Build A</label>
          <select id="build-a" name="a" defaultValue={a?.slug} className="field !w-auto !py-2 !text-xs">
            {options.map((option) => <option key={option.slug} value={option.slug}>{option.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="build-b">Build B</label>
          <select id="build-b" name="b" defaultValue={b?.slug} className="field !w-auto !py-2 !text-xs">
            {options.map((option) => <option key={option.slug} value={option.slug}>{option.name}</option>)}
          </select>
        </div>
        <button className="btn btn-primary !py-2 !text-xs">Bandingkan</button>
        <Link href="/rakit" className="text-[11px] text-slate-400 hover:text-orange-300">Kembali ke simulator</Link>
      </form>

      {a && b ? (
        <div className="panel mt-4 overflow-x-auto">
          <table className="table min-w-[720px]">
            <thead>
              <tr>
                <th className="w-36">Komponen</th>
                <th>{a.name}</th>
                <th>{b.name}</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((key) => {
                const itemA = a.items.find((item) => item.category === key);
                const itemB = b.items.find((item) => item.category === key);
                const label = CATEGORIES.find((category) => category.key === key)?.label ?? key;
                return (
                  <tr key={key}>
                    <td className="text-[11px] text-slate-400">{label}</td>
                    <td className={`text-[11px] ${itemA ? '' : 'text-slate-600'}`}>
                      {itemA ? `${itemA.brand} ${itemA.model}` : '—'}
                      {itemA ? <span className="ml-2 text-slate-500">{idr(itemA.price)}</span> : null}
                    </td>
                    <td className={`text-[11px] ${itemB ? '' : 'text-slate-600'}`}>
                      {itemB ? `${itemB.brand} ${itemB.model}` : '—'}
                      {itemB ? <span className="ml-2 text-slate-500">{idr(itemB.price)}</span> : null}
                    </td>
                  </tr>
                );
              })}
              <tr>
                <td className="text-[11px] text-slate-400">Perkiraan daya</td>
                <td className="text-[11px]">{aWatt} W</td>
                <td className="text-[11px]">{bWatt} W</td>
              </tr>
              <tr>
                <td className="text-[11px] text-slate-400">Total</td>
                <td className={`text-sm font-black ${a.total <= b.total ? 'text-lime-300' : 'text-orange-400'}`}>{idr(a.total)}</td>
                <td className={`text-sm font-black ${b.total <= a.total ? 'text-lime-300' : 'text-orange-400'}`}>{idr(b.total)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <p className="panel mt-4 p-6 text-xs text-slate-500">Belum ada preset untuk dibandingkan.</p>
      )}
    </div>
  );
}