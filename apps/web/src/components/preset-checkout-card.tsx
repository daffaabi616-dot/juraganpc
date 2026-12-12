'use client';

import Link from 'next/link';
import { ArrowRight, ShoppingCart } from 'lucide-react';
import { idr } from '@/lib/format';

function setCart(ids: string[]) {
  try {
    const qty: Record<string, number> = {};
    ids.forEach((id) => (qty[id] = 1));
    localStorage.setItem('jp_cart', JSON.stringify({ ids, qty }));
  } catch {
    // ignore
  }
}

export function PresetCheckoutCard({
  slug,
  name,
  tier,
  tagline,
  image,
  itemCount,
  total,
  itemIds,
}: {
  slug: string;
  name: string;
  tier: string;
  tagline: string;
  image: string;
  itemCount: number;
  total: number;
  itemIds: string[];
}) {
  const tierLabel = tier === 'sultan' ? 'Sultan' : `${tier} end`;
  return (
    <div className="card-hover group block overflow-hidden rounded-2xl border border-white/10 bg-[#0d1421]">
      <Link href={`/rakit?preset=${slug}`} className="block">
        <div
          className="relative h-40 bg-gradient-to-br from-slate-800 to-slate-950 bg-cover bg-center"
          style={{ backgroundImage: `url('${image}')` }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d1421] via-[#0d1421]/20 to-transparent" />
          <span className="absolute left-3 top-3 rounded-full bg-orange-500/90 px-2.5 py-1 text-[10px] font-black text-[#190c01]">
            {tierLabel}
          </span>
        </div>
        <div className="p-4">
          <h3 className="text-sm font-black">{name}</h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">{tagline}</p>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-slate-500">{itemCount} komponen</div>
              <div className="text-lg font-black text-orange-400">{idr(total)}</div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-300 group-hover:text-orange-300">
              Lihat detail <ArrowRight size={14} />
            </span>
          </div>
        </div>
      </Link>
      <div className="border-t border-white/5 px-4 py-2">
        <button
          type="button"
          onClick={() => {
            setCart(itemIds);
            window.location.href = '/checkout';
          }}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-lime-300 hover:text-lime-200"
        >
          <ShoppingCart size={12} /> Checkout langsung
        </button>
      </div>
    </div>
  );
}