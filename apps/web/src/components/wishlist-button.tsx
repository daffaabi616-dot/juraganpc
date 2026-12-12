'use client';

import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';

const KEY = 'jp_wishlist';

export function WishlistButton({ id }: { id: string }) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const ids = JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[];
      setSaved(ids.includes(id));
    } catch {
      setSaved(false);
    }
  }, [id]);

  function toggle() {
    try {
      const ids = JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[];
      const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
      localStorage.setItem(KEY, JSON.stringify(next));
      setSaved(next.includes(id));
    } catch {
      // localStorage tidak tersedia.
    }
  }

  return (
    <button onClick={toggle} className={`btn ${saved ? 'btn-primary' : 'btn-ghost'}`} aria-pressed={saved}>
      <Heart size={15} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Tersimpan di wishlist' : 'Simpan ke wishlist'}
    </button>
  );
}
