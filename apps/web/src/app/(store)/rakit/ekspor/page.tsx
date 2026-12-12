import Link from 'next/link';
import { quote, type Component } from '@juraganpc/catalog';
import { serverApi } from '@/lib/api';
import { idr } from '@/lib/format';
import { PrintButton } from '@/components/print-button';

export default async function EksporRakitPage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string; name?: string }>;
}) {
  const { ids, name } = await searchParams;
  const wanted = (ids ?? '').split(',').filter(Boolean);
  const catalog = await serverApi<{ components: Component[] }>('/catalog');
  const picked = (catalog?.components ?? []).filter((item) => wanted.includes(item.id));
  const result = quote(picked);

  return (
    <div className="container-x py-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href="/rakit" className="text-xs text-slate-400 hover:text-orange-300">← Kembali ke simulator</Link>
        <PrintButton label="Cetak / simpan PDF" />
      </div>

      <div className="mx-auto max-w-2xl rounded-xl bg-white p-8 text-slate-900">
        <div className="flex items-start justify-between border-b border-slate-300 pb-4">
          <div>
            <div className="text-xl font-black">JuraganPC</div>
            <div className="text-xs text-slate-500">Daftar rakitan {name ? `· ${name}` : ''}</div>
          </div>
          <div className="text-right text-xs text-slate-500">{new Date().toLocaleDateString('id-ID')}</div>
        </div>

        {picked.length ? (
          <table className="mt-4 w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-300 text-[10px] uppercase tracking-widest text-slate-500">
                <th className="py-2">Komponen</th>
                <th className="py-2">Model</th>
                <th className="py-2 text-right">Harga</th>
              </tr>
            </thead>
            <tbody>
              {picked.map((item) => (
                <tr key={item.id} className="border-b border-slate-200">
                  <td className="py-2">{item.category}</td>
                  <td className="py-2 font-semibold">{item.brand} {item.model}</td>
                  <td className="py-2 text-right">{idr(item.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="mt-4 text-xs text-slate-500">Belum ada komponen yang dipilih.</p>
        )}

        {picked.length ? (
          <div className="mt-4 flex justify-between border-t border-slate-300 pt-3 text-sm font-black">
            <span>Total</span>
            <span>{idr(result.total)}</span>
          </div>
        ) : null}
        <p className="mt-3 text-[10px] leading-relaxed text-slate-500">
          Harga katalog JuraganPC 2026, sudah termasuk PPN. Belum termasuk ongkir. Periksa kompatibilitas sebelum membeli.
        </p>
      </div>
    </div>
  );
}