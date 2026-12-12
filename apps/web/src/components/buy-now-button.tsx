'use client';

import { useRouter } from 'next/navigation';
import { Zap } from 'lucide-react';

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

export function BuyNowButton({ id }: { id: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        addToCart(id);
        router.push('/checkout');
      }}
      className="inline-flex items-center gap-1 rounded-md border border-lime-500/40 bg-lime-500/10 px-2 py-1 text-[11px] font-bold text-lime-300 transition hover:bg-lime-500/20"
    >
      <Zap size={11} /> Checkout
    </button>
  );
}