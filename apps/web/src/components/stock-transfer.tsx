'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRightLeft, Check } from 'lucide-react';

interface Warehouse {
  id: string;
  name: string;
}
interface Item {
  id: string;
  name: string;
  stock: number;
}

export function StockTransfer({ warehouses, components }: { warehouses: Warehouse[]; components: Item[] }) {
  const router = useRouter();
  const [from, setFrom] = useState(warehouses[0]?.id ?? '');
  const [to, setTo] = useState(warehouses[1]?.id ?? '');
  const [componentId, setComponentId] = useState('');
  const [qty, setQty] = useState('1');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const source = components.find((c) => c.id === componentId);

  async function submit() {
    if (!componentId || !from || !to || from === to) {
      setError('Pilih gudang asal, tujuan, dan komponen.');
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/svc/warehouses/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to, componentId, qty: Number(qty) }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Transfer gagal.');
      setMessage(`Transfer ${qty} unit berhasil.`);
      setQty('1');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Transfer gagal.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel p-4">
      <div className="flex items-center gap-2 text-sm font-black">
        <ArrowRightLeft size={15} className="text-orange-400" /> Transfer stok antar gudang
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-[1fr_1fr_1.6fr_90px_auto]">
        <select value={from} onChange={(e) => setFrom(e.target.value)} className="field !py-2 !text-xs" aria-label="Gudang asal">
          {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select value={to} onChange={(e) => setTo(e.target.value)} className="field !py-2 !text-xs" aria-label="Gudang tujuan">
          {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select value={componentId} onChange={(e) => setComponentId(e.target.value)} className="field !py-2 !text-xs" aria-label="Komponen">
          <option value="">Pilih komponen</option>
          {components.map((c) => (
            <option key={c.id} value={c.id}>{c.name} (stok {c.stock})</option>
          ))}
        </select>
        <input
          type="number"
          min={1}
          max={source?.stock ?? 1}
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          className="field !py-2 !text-xs"
          aria-label="Jumlah transfer"
        />
        <button onClick={submit} disabled={busy} className="btn btn-primary !py-2 !text-xs disabled:opacity-40">
          {busy ? '...' : 'Transfer'}
        </button>
      </div>
      {message ? <div className="mt-2 inline-flex items-center gap-1 text-[11px] text-lime-300"><Check size={12} /> {message}</div> : null}
      {error ? <div className="mt-2 text-[11px] text-rose-300">{error}</div> : null}
    </section>
  );
}
