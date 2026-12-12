'use client';

import { useState } from 'react';
import { ShoppingCart } from 'lucide-react';

function addToCart(id: string) {
  try {
    const raw = localStorage.getItem('jp_cart');
    const cart = raw ? (JSON.parse(raw) as { ids: string[]; qty: Record<string, number> }) : { ids: [], qty: {} };
    if (!cart.ids.includes(id)) cart.ids.push(id);
    cart.qty = cart.qty || {};
    cart.qty[id] = (cart.qty[id] ?? 0) + 1;
    localStorage.setItem('jp_cart', JSON.stringify(cart));
  } catch {
    localStorage.setItem('jp_cart', JSON.stringify({ ids: [id], qty: { [id]: 1 } }));
  }
}

export function AddToCartButton({ id, label = 'Tambah ke keranjang', compact = false }: { id: string; label?: string; compact?: boolean }) {
  const [added, setAdded] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        addToCart(id);
        setAdded(true);
        setTimeout(() => setAdded(false), 1200);
      }}
      className={
        compact
          ? 'inline-flex items-center gap-1 rounded-md border border-orange-500/40 bg-orange-500/10 px-2 py-1 text-[11px] font-bold text-orange-300 transition hover:bg-orange-500/20'
          : 'btn btn-primary !py-2 !text-xs'
      }
    >
      <ShoppingCart size={compact ? 11 : 14} />
      {added ? 'Ditambahkan' : label}
    </button>
  );
}