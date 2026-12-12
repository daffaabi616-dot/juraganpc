'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ClipboardCheck, Plus, Truck, UserPlus } from 'lucide-react';
import { dateTimeId, idr } from '@/lib/format';

interface Supplier {
  id: string;
  name: string;
  contact: string;
  phone: string;
  orders: number;
}
interface PurchaseOrder {
  id: string;
  code: string;
  supplierId: string;
  status: string;
  total: number;
  createdAt: string;
  items: { componentId: string; name: string; qty: number; cost: number }[];
}
interface ComponentRow {
  id: string;
  name: string;
  price: number;
}
interface Warehouse {
  id: string;
  name: string;
}
interface DraftItem {
  componentId: string;
  name: string;
  qty: number;
  cost: number;
}

export function PurchaseClient({
  suppliers,
  orders,
  components,
  warehouses,
}: {
  suppliers: Supplier[];
  orders: PurchaseOrder[];
  components: ComponentRow[];
  warehouses: Warehouse[];
}) {
  const router = useRouter();
  const [supplierRows, setSupplierRows] = useState(suppliers);
  const [poRows, setPoRows] = useState(orders);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [newSupplier, setNewSupplier] = useState({ name: '', contact: '', phone: '', address: '' });
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? '');
  const [componentId, setComponentId] = useState('');
  const [qty, setQty] = useState('5');
  const [cost, setCost] = useState('');
  const [draft, setDraft] = useState<DraftItem[]>([]);
  const [busy, setBusy] = useState(false);

  const [opnameWarehouse, setOpnameWarehouse] = useState(warehouses[0]?.id ?? '');
  const [opnameComponent, setOpnameComponent] = useState('');
  const [opnameCount, setOpnameCount] = useState('');

  const selected = components.find((c) => c.id === componentId);

  function addItem() {
    if (!selected) return;
    const amount = Math.max(1, Number(qty) || 1);
    const unitCost = Number(cost.replace(/\D/g, '')) || Math.round(selected.price * 0.8);
    setDraft((prev) => {
      const exists = prev.find((row) => row.componentId === selected.id);
      if (exists) {
        return prev.map((row) =>
          row.componentId === selected.id ? { ...row, qty: row.qty + amount, cost: unitCost } : row,
        );
      }
      return [...prev, { componentId: selected.id, name: selected.name, qty: amount, cost: unitCost }];
    });
    setComponentId('');
    setQty('5');
    setCost('');
  }

  async function addSupplier() {
    setError(null);
    const res = await fetch('/svc/suppliers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newSupplier),
    });
    const data = (await res.json()) as Supplier & { message?: string };
    if (!res.ok) {
      setError(data.message ?? 'Gagal menambah supplier.');
      return;
    }
    setSupplierRows((prev) => [...prev, { ...data, orders: 0 }]);
    setNewSupplier({ name: '', contact: '', phone: '', address: '' });
    setMessage('Supplier ditambahkan.');
    router.refresh();
  }

  async function createPo() {
    if (!supplierId || !draft.length) return;
    setBusy(true);
    setError(null);
    const res = await fetch('/svc/purchase-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        supplierId,
        items: draft.map((row) => ({ componentId: row.componentId, qty: row.qty, cost: row.cost })),
      }),
    });
    const data = (await res.json()) as PurchaseOrder & { message?: string };
    if (!res.ok) {
      setError(data.message ?? 'Gagal membuat purchase order.');
      setBusy(false);
      return;
    }
    setPoRows((prev) => [data, ...prev]);
    setDraft([]);
    setMessage(`Purchase order ${data.code} dibuat.`);
    setBusy(false);
    router.refresh();
  }

  async function receive(po: PurchaseOrder) {
    setError(null);
    const res = await fetch(`/svc/purchase-orders/${po.id}/receive`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ warehouseId: warehouses[0]?.id }),
    });
    const data = (await res.json()) as PurchaseOrder & { message?: string };
    if (!res.ok) {
      setError(data.message ?? 'Gagal menerima barang.');
      return;
    }
    setPoRows((prev) => prev.map((row) => (row.id === po.id ? data : row)));
    setMessage(`${po.code} diterima. Stok bertambah.`);
    router.refresh();
  }

  async function opname() {
    if (!opnameComponent) return;
    setError(null);
    const res = await fetch('/svc/inventory/opname', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        warehouseId: opnameWarehouse,
        items: [{ componentId: opnameComponent, counted: Number(opnameCount) || 0 }],
      }),
    });
    const data = (await res.json()) as { message?: string; changes?: number };
    if (!res.ok) {
      setError(data.message ?? 'Opname gagal.');
      return;
    }
    setMessage(`Opname selesai. ${data.changes ?? 0} stok disesuaikan.`);
    setOpnameComponent('');
    setOpnameCount('');
    router.refresh();
  }

  const supplierName = (id: string) => supplierRows.find((s) => s.id === id)?.name ?? id;
  const draftTotal = draft.reduce((sum, row) => sum + row.cost * row.qty, 0);

  return (
    <div className="space-y-4">
      {message ? <div className="rounded-xl border border-lime-500/25 bg-lime-500/10 px-4 py-2 text-xs text-lime-200"><Check size={12} className="mr-1 inline" /> {message}</div> : null}
      {error ? <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">{error}</div> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="panel p-4">
          <h2 className="flex items-center gap-2 text-sm font-black"><Plus size={15} className="text-orange-400" /> Purchase order baru</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="field !py-2 !text-xs" aria-label="Supplier">
              {supplierRows.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select value={componentId} onChange={(e) => setComponentId(e.target.value)} className="field !py-2 !text-xs" aria-label="Komponen">
              <option value="">Pilih komponen</option>
              {components.slice(0, 120).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ''))} placeholder="Qty" className="field !py-2 !text-xs" aria-label="Jumlah" />
            <input value={cost} onChange={(e) => setCost(e.target.value.replace(/\D/g, ''))} placeholder={`Harga beli (default ${idr(Math.round((selected?.price ?? 0) * 0.8))})`} className="field !py-2 !text-xs" aria-label="Harga beli" />
            <button onClick={addItem} disabled={!componentId} className="btn btn-ghost !py-2 !text-xs disabled:opacity-40 sm:col-span-2">Tambah ke PO</button>
          </div>

          {draft.length ? (
            <div className="mt-3 divide-y divide-white/5 rounded-lg border border-white/10">
              {draft.map((row) => (
                <div key={row.componentId} className="flex items-center justify-between gap-2 px-3 py-2 text-[11px]">
                  <span className="min-w-0 flex-1 truncate">{row.name}</span>
                  <span className="text-slate-500">{row.qty} × {idr(row.cost)}</span>
                  <span className="font-bold text-orange-400">{idr(row.qty * row.cost)}</span>
                  <button onClick={() => setDraft((prev) => prev.filter((x) => x.componentId !== row.componentId))} className="text-slate-500 hover:text-rose-300" aria-label="Hapus">×</button>
                </div>
              ))}
            </div>
          ) : null}

          <div className="mt-3 flex items-center justify-between">
            <span className="text-[11px] text-slate-500">Total PO: <span className="font-bold text-slate-200">{idr(draftTotal)}</span></span>
            <button onClick={createPo} disabled={busy || !draft.length} className="btn btn-primary !py-2 !text-xs disabled:opacity-40">Buat PO</button>
          </div>
        </section>

        <section className="panel p-4">
          <h2 className="flex items-center gap-2 text-sm font-black"><ClipboardCheck size={15} className="text-lime-300" /> Opname stok</h2>
          <p className="mt-1 text-[11px] text-slate-500">Masukkan jumlah hasil hitung fisik. Selisih langsung menyesuaikan stok.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <select value={opnameWarehouse} onChange={(e) => setOpnameWarehouse(e.target.value)} className="field !py-2 !text-xs" aria-label="Gudang opname">
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <select value={opnameComponent} onChange={(e) => setOpnameComponent(e.target.value)} className="field !py-2 !text-xs" aria-label="Komponen opname">
              <option value="">Pilih komponen</option>
              {components.slice(0, 120).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input value={opnameCount} onChange={(e) => setOpnameCount(e.target.value.replace(/\D/g, ''))} placeholder="Jumlah fisik" className="field !py-2 !text-xs" aria-label="Jumlah fisik" />
            <button onClick={opname} disabled={!opnameComponent} className="btn btn-ghost !py-2 !text-xs disabled:opacity-40">Simpan opname</button>
          </div>

          <h3 className="mt-6 flex items-center gap-2 text-sm font-black"><UserPlus size={15} className="text-orange-400" /> Supplier baru</h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <input value={newSupplier.name} onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })} placeholder="Nama supplier" className="field !py-2 !text-xs" />
            <input value={newSupplier.contact} onChange={(e) => setNewSupplier({ ...newSupplier, contact: e.target.value })} placeholder="Kontak" className="field !py-2 !text-xs" />
            <input value={newSupplier.phone} onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })} placeholder="Telepon" className="field !py-2 !text-xs" />
            <button onClick={addSupplier} disabled={!newSupplier.name} className="btn btn-ghost !py-2 !text-xs disabled:opacity-40">Tambah supplier</button>
          </div>

          <div className="mt-3 space-y-1 text-[11px] text-slate-400">
            {supplierRows.map((s) => (
              <div key={s.id} className="flex justify-between"><span>{s.name}</span><span className="text-slate-500">{s.orders} PO</span></div>
            ))}
          </div>
        </section>
      </div>

      <section className="panel overflow-hidden">
        <div className="flex items-center gap-2 border-b border-white/10 px-5 py-4 text-sm font-black">
          <Truck size={15} className="text-orange-400" /> Daftar purchase order
        </div>
        <div className="divide-y divide-white/5">
          {poRows.map((po) => (
            <div key={po.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-xs">
              <div className="min-w-0 flex-1">
                <div className="font-bold">{po.code} · {supplierName(po.supplierId)}</div>
                <div className="text-[10px] text-slate-500">{dateTimeId(po.createdAt)} · {po.items.length} item</div>
              </div>
              <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase ${po.status === 'diterima' ? 'border-lime-500/30 bg-lime-500/10 text-lime-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>{po.status}</span>
              <span className="font-bold text-orange-400">{idr(po.total)}</span>
              {po.status !== 'diterima' ? (
                <button onClick={() => receive(po)} className="btn btn-ghost !px-2 !py-1 !text-[10px]">Terima barang</button>
              ) : null}
            </div>
          ))}
          {!poRows.length ? <div className="px-5 py-10 text-center text-[11px] text-slate-500">Belum ada purchase order.</div> : null}
        </div>
      </section>
    </div>
  );
}
