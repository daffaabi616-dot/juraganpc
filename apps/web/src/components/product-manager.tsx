'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { CATEGORIES } from '@juraganpc/catalog';
import { idr } from '@/lib/format';

interface Product {
  id: string;
  category: string;
  brand: string;
  model: string;
  price: number;
  tier: string;
}

export function ProductManager({ products }: { products: Product[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [form, setForm] = useState({ category: 'cpu', brand: '', model: '', price: '', stock: '', tier: 'mid' });

  async function submit() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/svc/inventory/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          price: Number(form.price.replace(/\D/g, '')) || 0,
          stock: Number(form.stock.replace(/\D/g, '')) || 0,
        }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Gagal menambah produk.');
      setMessage('Produk ditambahkan.');
      setForm({ category: 'cpu', brand: '', model: '', price: '', stock: '', tier: 'mid' });
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Gagal menambah produk.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm('Hapus produk ini?')) return;
    setBusy(true);
    try {
      await fetch(`/svc/inventory/products/${id}`, { method: 'DELETE' });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-black">Produk khusus</h2>
          <p className="text-[11px] text-slate-500">{products.length} produk tambahan di luar katalog bawaan.</p>
        </div>
        <button onClick={() => setOpen((v) => !v)} className="btn btn-ghost !py-2 !text-xs">
          <Plus size={13} /> Tambah produk
        </button>
      </div>

      {message ? <div className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">{message}</div> : null}

      {open ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="label" htmlFor="p-category">Kategori</label>
            <select id="p-category" className="field !py-2 !text-xs" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="p-tier">Tier</label>
            <select id="p-tier" className="field !py-2 !text-xs" value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
              {['low', 'mid', 'high', 'sultan', 'sparepart'].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="p-brand">Merek</label>
            <input id="p-brand" className="field !py-2 !text-xs" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="p-model">Model</label>
            <input id="p-model" className="field !py-2 !text-xs" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="p-price">Harga</label>
            <input id="p-price" className="field !py-2 !text-xs" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="1500000" />
          </div>
          <div>
            <label className="label" htmlFor="p-stock">Stok awal</label>
            <input id="p-stock" className="field !py-2 !text-xs" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} placeholder="10" />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <button onClick={submit} disabled={busy || !form.brand.trim() || !form.model.trim()} className="btn btn-primary !py-2 !text-xs disabled:opacity-40">
              {busy ? 'Menyimpan...' : 'Simpan produk'}
            </button>
          </div>
        </div>
      ) : null}

      {products.length ? (
        <div className="mt-4 divide-y divide-white/5">
          {products.map((product) => (
            <div key={product.id} className="flex items-center justify-between gap-3 py-2 text-xs">
              <div className="min-w-0">
                <div className="truncate font-bold">{product.brand} {product.model}</div>
                <div className="text-[10px] text-slate-500">{product.category} · {product.tier}</div>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="font-semibold text-orange-400">{idr(product.price)}</span>
                <button onClick={() => remove(product.id)} disabled={busy} className="text-slate-500 hover:text-rose-300 disabled:opacity-40" aria-label="Hapus produk">
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}