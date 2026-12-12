'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart, Trash2 } from 'lucide-react';
import { idr } from '@/lib/format';
import { productImage } from '@/lib/product-image';

interface Item {
  id: string;
  category: string;
  brand: string;
  model: string;
  price: number;
  stock: number;
  image?: string;
}

export default function WishlistPage() {
  const [items, setItems] = useState<Item[] | null>(null);

  useEffect(() => {
    const ids = (() => {
      try {
        return JSON.parse(localStorage.getItem('jp_wishlist') ?? '[]') as string[];
      } catch {
        return [];
      }
    })();
    fetch('/svc/catalog')
      .then((res) => res.json())
      .then((data: { components: Item[] }) => setItems(data.components.filter((c) => ids.includes(c.id))))
      .catch(() => setItems([]));
  }, []);

  function remove(id: string) {
    const next = (items ?? []).filter((item) => item.id !== id);
    setItems(next);
    localStorage.setItem('jp_wishlist', JSON.stringify(next.map((item) => item.id)));
  }

  return (
    <div className="container-x py-10">
      <div className="mb-6">
        <div className="chip"><Heart size={12} /> Wishlist</div>
        <h1 className="mt-3 text-3xl font-black tracking-tight">Produk favorit</h1>
        <p className="mt-2 text-sm text-slate-400">Disimpan di browser ini. Tanpa akun.</p>
      </div>

      {items === null ? (
        <div className="panel p-16 text-center text-sm text-slate-500">Memuat wishlist...</div>
      ) : items.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => (
            <article key={item.id} className="panel overflow-hidden">
              <Link href={`/produk/${item.id}`}>
                <img src={productImage(item.category, item.image)} alt={`Foto ${item.brand} ${item.model}`} className="h-32 w-full object-cover" />
              </Link>
              <div className="p-3.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-500">{item.brand}</div>
                <Link href={`/produk/${item.id}`} className="text-sm font-bold hover:text-orange-300">{item.model}</Link>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-sm font-black text-orange-400">{idr(item.price)}</span>
                  <button onClick={() => remove(item.id)} aria-label="Hapus dari wishlist" className="text-slate-500 hover:text-rose-400">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="panel grid place-items-center py-16 text-center">
          <Heart size={26} className="text-slate-600" />
          <p className="mt-3 text-sm text-slate-400">Belum ada produk disimpan.</p>
          <Link href="/katalog" className="btn btn-primary mt-4 !py-2 !text-xs">Lihat katalog</Link>
        </div>
      )}
    </div>
  );
}
