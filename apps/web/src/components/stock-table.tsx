'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ImagePlus, PackageSearch, Save, ScanBarcode, Search } from 'lucide-react';
import { CATEGORIES } from '@juraganpc/catalog';
import { barcodeFor } from '@/lib/barcode';
import { idr } from '@/lib/format';
import { productImage } from '@/lib/product-image';
import { CategoryIcon } from './category-icon';

interface Row {
  id: string;
  category: string;
  categoryLabel: string;
  brand: string;
  model: string;
  price: number;
  cost?: number;
  stock: number;
  totalStock?: number;
  tier: string;
  image?: string;
}

interface WarehouseOption {
  id: string;
  name: string;
}

export function StockTable({
  rows,
  warehouses = [],
  warehouseId,
}: {
  rows: Row[];
  warehouses?: WarehouseOption[];
  warehouseId?: string;
}) {
  const router = useRouter();
  const [data, setData] = useState(rows);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [edits, setEdits] = useState<Record<string, { stock?: number; price?: number; cost?: number }>>({});
  const [savedId, setSavedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [scan, setScan] = useState('');
  const [scanMessage, setScanMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      data
        .filter((r) => (category ? r.category === category : true))
        .filter((r) => (lowOnly ? r.stock <= 5 : true))
        .filter((r) => (query ? `${r.brand} ${r.model}`.toLowerCase().includes(query.toLowerCase()) : true)),
    [data, category, lowOnly, query],
  );

  const totalValue = data.reduce((sum, r) => sum + r.price * r.stock, 0);
  const lowCount = data.filter((r) => r.stock <= 5).length;

  function runScan() {
    const code = scan.trim().toLowerCase();
    if (!code) return;
    const found = data.find(
      (r) =>
        barcodeFor(r.id) === code ||
        r.id.toLowerCase() === code ||
        `${r.brand} ${r.model}`.toLowerCase() === code,
    );
    if (!found) {
      setHighlightId(null);
      setScanMessage({ text: `Barcode "${scan.trim()}" tidak ada di gudang ini.`, ok: false });
      return;
    }
    setQuery(`${found.brand} ${found.model}`);
    setCategory('');
    setLowOnly(false);
    setHighlightId(found.id);
    setScanMessage({ text: `${found.brand} ${found.model} · stok ${found.stock}`, ok: true });
    setScan('');
  }

  async function uploadImage(row: Row, file: File) {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result ?? '');
      const res = await fetch(`/svc/inventory/${row.id}/image`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      const data = (await res.json()) as { image?: string; message?: string };
      if (!res.ok) {
        alert(data.message ?? 'Gagal mengunggah foto.');
        return;
      }
      setData((prev) => prev.map((r) => (r.id === row.id ? { ...r, image: data.image } : r)));
    };
    reader.readAsDataURL(file);
  }

  async function save(row: Row) {
    const edit = edits[row.id];
    if (!edit) return;
    setBusyId(row.id);
    try {
      const res = await fetch(`/svc/inventory/${row.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...edit, warehouseId }),
      });
      if (!res.ok) throw new Error();
      const updated = (await res.json()) as { stock: number; price: number };
      setData((prev) => prev.map((r) => (r.id === row.id ? { ...r, ...updated } : r)));
      setEdits((prev) => {
        const next = { ...prev };
        delete next[row.id];
        return next;
      });
      setSavedId(row.id);
      setTimeout(() => setSavedId(null), 1500);
      router.refresh();
    } catch {
      alert('Gagal menyimpan. Coba lagi.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="panel p-4">
          <div className="text-[10px] uppercase tracking-widest text-slate-500">Nilai stok</div>
          <div className="mt-1 text-lg font-black text-orange-400">{idr(totalValue)}</div>
        </div>
        <div className="panel p-4">
          <div className="text-[10px] uppercase tracking-widest text-slate-500">Total SKU</div>
          <div className="mt-1 text-lg font-black">{data.length}</div>
        </div>
        <div className="panel p-4">
          <div className="text-[10px] uppercase tracking-widest text-slate-500">Stok menipis</div>
          <div className="mt-1 text-lg font-black text-amber-300">{lowCount}</div>
        </div>
      </div>

      {warehouses.length ? (
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
          <span className="font-bold">Gudang aktif:</span>
          {warehouses.map((w) => (
            <span key={w.id} className={`chip ${w.id === warehouseId ? 'chip-brand' : ''}`}>{w.name}</span>
          ))}
        </div>
      ) : null}

      <div className="panel flex flex-wrap items-center gap-2 p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari komponen..." className="field !py-2 !pl-9 !text-xs" />
        </div>
        <div className="relative min-w-[210px] flex-1">
          <ScanBarcode size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-orange-400" />
          <input
            value={scan}
            onChange={(e) => { setScan(e.target.value); setScanMessage(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); runScan(); } }}
            placeholder="Scan barcode / SKU lalu Enter"
            className="field !py-2 !pl-9 !text-xs"
            aria-label="Scan barcode inventaris"
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="field !w-auto !py-2 !text-xs" aria-label="Filter kategori stok">
          <option value="">Semua kategori</option>
          {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.short}</option>)}
        </select>
        <button onClick={() => setLowOnly((v) => !v)} className={`chip ${lowOnly ? 'chip-brand' : ''}`}>
          Stok ≤ 5
        </button>
        <span className="ml-auto text-[10px] text-slate-500">{filtered.length} baris</span>
      </div>
      {scanMessage ? (
        <p className={`text-[11px] font-bold ${scanMessage.ok ? 'text-lime-300' : 'text-rose-400'}`} role="status">
          {scanMessage.text}
        </p>
      ) : null}

      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Foto</th>
                <th>Komponen</th>
                <th>Kategori</th>
                <th>Barcode</th>
                <th>Harga</th>
                <th>HPP</th>
                <th>Stok</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => {
                const edit = edits[row.id] ?? {};
                const stock = edit.stock ?? row.stock;
                const price = edit.price ?? row.price;
                const cost = edit.cost ?? row.cost ?? 0;
                const margin = price ? Math.round(((price - cost) / price) * 1000) / 10 : 0;
                const dirty =
                  edit.stock !== undefined || edit.price !== undefined || edit.cost !== undefined;
                return (
                  <tr key={row.id} className={highlightId === row.id ? 'bg-orange-500/10' : undefined}>
                    <td>
                      <label className="group relative block h-10 w-14 cursor-pointer overflow-hidden rounded-md border border-white/10" title="Unggah foto asli produk">
                        <img src={productImage(row.category, row.image)} alt="" className="h-full w-full object-cover" />
                        <span className="absolute inset-0 grid place-items-center bg-black/50 opacity-0 transition group-hover:opacity-100">
                          <ImagePlus size={13} className="text-white" />
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void uploadImage(row, file);
                          }}
                          aria-label={`Unggah foto ${row.model}`}
                        />
                      </label>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <CategoryIcon category={row.category} size={14} className="shrink-0 text-orange-400" />
                        <div>
                          <div className="text-xs font-bold">{row.brand} {row.model}</div>
                          <div className="text-[10px] text-slate-500">
                            stok gudang {row.totalStock !== undefined ? `${row.stock} / total ${row.totalStock}` : row.stock}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="text-[10px] text-slate-400">{row.categoryLabel}</td>
                    <td>
                      <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] tracking-wider text-slate-400" title="Barcode SKU (EAN-13)">
                        {barcodeFor(row.id)}
                      </code>
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        value={price}
                        onChange={(e) => setEdits((p) => ({ ...p, [row.id]: { ...p[row.id], price: Number(e.target.value) } }))}
                        className="field !w-32 !py-1.5 !text-xs"
                        aria-label={`Harga ${row.model}`}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        value={cost}
                        onChange={(e) => setEdits((p) => ({ ...p, [row.id]: { ...p[row.id], cost: Number(e.target.value) } }))}
                        className="field !w-28 !py-1.5 !text-xs"
                        aria-label={`HPP ${row.model}`}
                      />
                      <div className={`text-[9px] ${margin < 0 ? 'text-rose-400' : 'text-slate-500'}`}>margin {margin}%</div>
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        value={stock}
                        onChange={(e) => setEdits((p) => ({ ...p, [row.id]: { ...p[row.id], stock: Number(e.target.value) } }))}
                        className={`field !w-20 !py-1.5 !text-xs ${stock <= 5 ? '!border-amber-500/50 !text-amber-300' : ''}`}
                        aria-label={`Stok ${row.model}`}
                      />
                    </td>
                    <td>
                      {savedId === row.id ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-lime-300"><Check size={12} /> Tersimpan</span>
                      ) : (
                        <button
                          onClick={() => save(row)}
                          disabled={!dirty || busyId === row.id}
                          className="btn btn-ghost !px-2 !py-1.5 !text-[10px] disabled:opacity-30"
                        >
                          <Save size={11} /> {busyId === row.id ? '...' : 'Simpan'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!filtered.length ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-slate-500">
                    <PackageSearch size={20} className="mx-auto mb-2 text-slate-600" />
                    Tidak ada komponen.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
