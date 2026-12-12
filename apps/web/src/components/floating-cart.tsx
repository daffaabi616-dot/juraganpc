'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShoppingCart } from 'lucide-react';

export function FloatingCart() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    function read() {
      try {
        const raw = localStorage.getItem('jp_cart');
        if (!raw) { setCount(0); return; }
        const cart = JSON.parse(raw) as { ids?: string[]; qty?: Record<string, number> };
        const ids = cart.ids ?? [];
        const total = ids.reduce((sum, id) => sum + (cart.qty?.[id] ?? 1), 0);
        setCount(total);
      } catch {
        setCount(0);
      }
    }
    read();
    window.addEventListener('storage', read);
    const interval = setInterval(read, 1500);
    return () => {
      window.removeEventListener('storage', read);
      clearInterval(interval);
    };
  }, []);

  return (
    <Link
      href="/checkout"
      aria-label="Keranjang"
      className="fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-orange-500 to-amber-400 text-[#190c01] shadow-lg shadow-orange-500/30 transition hover:scale-105"
    >
      <ShoppingCart size={22} strokeWidth={2.5} />
      {count > 0 ? (
        <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[#070b12] px-1 text-[10px] font-black text-orange-300">
          {count}
        </span>
      ) : null}
    </Link>
  );
}