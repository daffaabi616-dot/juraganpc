'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { idr } from '@/lib/format';

interface Option {
  id: string;
  name: string;
  category: string;
  price: number;
}

export function ComparePicker({ selected, all }: { selected: string[]; all: Option[] }) {
  const router = useRouter();
  const [category, setCategory] = useState('');
  const [value, setValue] = useState('');

  const selectedItems = selected.map((id) => all.find((c) => c.id === id)).filter(Boolean) as Option[];
  const optionCategory = selectedItems[0]?.category ?? category;
  const options = all
    .filter((c) => c.category === optionCategory)
    .filter((c) => !selected.includes(c.id))
    .sort((a, b) => a.price - b.price);

  function add() {
    if (!value || selected.length >= 3) return;
    router.push(`/bandingkan?ids=${[...selected, value].join(',')}`);
    setValue('');
  }

  return (
    <div className="panel flex flex-wrap items-end gap-3 p-4">
      <div>
        <label className="label" htmlFor="compare-category">Kategori</label>
        <select
          id="compare-category"
          className="field !w-auto !py-2 !text-xs"
          value={optionCategory}
          onChange={(e) => {
            setCategory(e.target.value);
            setValue('');
          }}
          disabled={selected.length > 0}
        >
          <option value="">Pilih kategori</option>
          {[...new Set(all.map((c) => c.category))].map((key) => (
            <option key={key} value={key}>{key}</option>
          ))}
        </select>
      </div>
      <div className="min-w-[240px] flex-1">
        <label className="label" htmlFor="compare-product">Produk</label>
        <select
          id="compare-product"
          className="field !py-2 !text-xs"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={!optionCategory || selected.length >= 3}
        >
          <option value="">{selected.length >= 3 ? 'Maksimal 3 produk' : 'Pilih produk'}</option>
          {options.map((option) => (
            <option key={option.id} value={option.id}>{option.name} — {idr(option.price)}</option>
          ))}
        </select>
      </div>
      <button onClick={add} disabled={!value || selected.length >= 3} className="btn btn-primary !py-2 !text-xs disabled:opacity-40">
        <Plus size={13} /> Tambah
      </button>
      <span className="ml-auto text-[10px] text-slate-500">{selected.length}/3 dipilih</span>
    </div>
  );
}
