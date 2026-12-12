'use client';

import { useEffect, useState } from 'react';

const SIZES = [
  { key: 'sm', label: 'A-', px: '14px' },
  { key: 'md', label: 'A', px: '16px' },
  { key: 'lg', label: 'A+', px: '18px' },
] as const;

export function FontSizeControl() {
  const [active, setActive] = useState<'sm' | 'md' | 'lg'>('md');

  useEffect(() => {
    const saved = localStorage.getItem('jp_font_size');
    const found = SIZES.find((s) => s.key === saved);
    if (found) {
      setActive(found.key);
      document.documentElement.style.fontSize = found.px;
    }
  }, []);

  function apply(key: 'sm' | 'md' | 'lg') {
    const found = SIZES.find((s) => s.key === key)!;
    setActive(key);
    localStorage.setItem('jp_font_size', key);
    document.documentElement.style.fontSize = found.px;
  }

  return (
    <div className="flex items-center gap-2 text-[11px] text-slate-500">
      <span>Ukuran teks</span>
      <div className="flex gap-1">
        {SIZES.map((size) => (
          <button
            key={size.key}
            onClick={() => apply(size.key)}
            className={`grid h-6 w-7 place-items-center rounded border text-[10px] font-bold ${
              active === size.key
                ? 'border-orange-500/50 bg-orange-500/10 text-orange-300'
                : 'border-white/10 text-slate-400 hover:text-white'
            }`}
            aria-label={`Ukuran teks ${size.label}`}
          >
            {size.label}
          </button>
        ))}
      </div>
    </div>
  );
}