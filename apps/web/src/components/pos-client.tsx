'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Minus,
  PauseCircle,
  PlayCircle,
  Plus,
  Printer,
  ScanBarcode,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORIES } from '@juraganpc/catalog';
import { barcodeFor } from '@/lib/barcode';
import { idr } from '@/lib/format';
import { CategoryIcon } from './category-icon';

interface Product {
  id: string;
  category: string;
  brand: string;
  model: string;
  price: number;
  stock: number;
}

interface CartLine extends Product {
  qty: number;
}

interface Receipt {
  code: string;
  total: number;
  subtotal?: number;
  discount?: number;
  tax?: number;
  cashReceived?: number;
  change?: number;
  payments?: { method: string; amount: number }[];
  createdAt: string;
  items: { id: string; name: string; price: number; qty: number }[];
  customer: { name: string };
}

interface Hold {
  id: string;
  at: string;
  items: CartLine[];
  discount: string;
  taxOn: boolean;
  label: string;
}

const HOLD_KEY = 'jp_pos_holds';

export function PosClient({
  products,
  staffName,
  warehouses,
  taxPercent,
  customers,
  favoriteIds,
}: {
  products: Product[];
  staffName: string;
  warehouses: { id: string; name: string }[];
  taxPercent: number;
  customers: { name: string; phone: string }[];
  favoriteIds?: string[];
}) {
  const router = useRouter();
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? 'wh-main');
  const [query, setQuery] = useState('');
  const [barcode, setBarcode] = useState('');
  const [category, setCategory] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [discount, setDiscount] = useState('');
  const [taxOn, setTaxOn] = useState(true);
  const [split, setSplit] = useState(false);
  const [method, setMethod] = useState<'cash' | 'midtrans'>('cash');
  const [cash, setCash] = useState('');
  const [transfer, setTransfer] = useState('');
  const [customerKey, setCustomerKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [holds, setHolds] = useState<Hold[]>([]);

  useEffect(() => {
    try {
      setHolds(JSON.parse(localStorage.getItem(HOLD_KEY) ?? '[]') as Hold[]);
    } catch {
      setHolds([]);
    }
  }, []);

  const filtered = useMemo(
    () =>
      products
        .filter((p) => (category ? p.category === category : true))
        .filter((p) => (query ? `${p.brand} ${p.model}`.toLowerCase().includes(query.toLowerCase()) : true))
        .slice(0, 30),
    [products, query, category],
  );

  const favorites = (favoriteIds?.length
    ? favoriteIds.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => Boolean(p))
    : products.slice(0, 8)
  ).slice(0, 8);

  const subtotal = cart.reduce((sum, line) => sum + line.price * line.qty, 0);
  const discountValue = Math.min(subtotal, Math.max(0, Number(discount.replace(/\D/g, '')) || 0));
  const taxable = subtotal - discountValue;
  const tax = taxOn ? Math.round((taxable * taxPercent) / 100) : 0;
  const total = taxable + tax;
  const received = Number(cash.replace(/\D/g, '')) || 0;
  const transferValue = split ? Number(transfer.replace(/\D/g, '')) || 0 : 0;
  const cashDue = Math.max(0, total - transferValue);
  const change = received - cashDue;
  const selectedCustomer = customers.find((c) => `${c.name}|${c.phone}` === customerKey);

  function add(product: Product) {
    setError(null);
    setInfo(null);
    setCart((prev) => {
      const existing = prev.find((l) => l.id === product.id);
      if (existing) {
        if (existing.qty >= product.stock) return prev;
        return prev.map((l) => (l.id === product.id ? { ...l, qty: l.qty + 1 } : l));
      }
      return [...prev, { ...product, qty: 1 }];
    });
  }

  function scan() {
    const code = barcode.trim().toLowerCase();
    if (!code) return;
    const found =
      products.find((p) => barcodeFor(p.id) === code) ??
      products.find((p) => p.id.toLowerCase() === code) ??
      products.find((p) => `${p.brand} ${p.model}`.toLowerCase() === code) ??
      products.find((p) => p.model.toLowerCase().includes(code) || p.id.toLowerCase().includes(code));
    if (!found) {
      setError(`Barcode "${barcode}" tidak ditemukan.`);
      return;
    }
    add(found);
    setInfo(`${found.brand} ${found.model} ditambahkan.`);
    setBarcode('');
  }

  function changeQty(id: string, delta: number) {
    setCart((prev) =>
      prev
        .map((line) => (line.id === id ? { ...line, qty: Math.min(line.stock, Math.max(0, line.qty + delta)) } : line))
        .filter((line) => line.qty > 0),
    );
  }

  function saveHolds(next: Hold[]) {
    setHolds(next);
    localStorage.setItem(HOLD_KEY, JSON.stringify(next));
  }

  function hold() {
    if (!cart.length) return;
    const entry: Hold = {
      id: `hold-${Date.now()}`,
      at: new Date().toISOString(),
      items: cart,
      discount,
      taxOn,
      label: selectedCustomer?.name ?? `Transaksi ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`,
    };
    saveHolds([entry, ...holds].slice(0, 20));
    setCart([]);
    setDiscount('');
    setCash('');
    setTransfer('');
    setInfo('Transaksi ditahan. Buka dari daftar tahanan.');
  }

  function resume(entry: Hold) {
    setCart(entry.items);
    setDiscount(entry.discount);
    setTaxOn(entry.taxOn);
    saveHolds(holds.filter((h) => h.id !== entry.id));
    setInfo(`Transaksi "${entry.label}" dibuka.`);
  }

  function printReceipt(order: Receipt) {
    const rows = order.items
      .map(
        (item) =>
          `<tr><td>${item.name}<br><small>${item.qty} x ${idr(item.price)}</small></td><td style="text-align:right">${idr(item.price * item.qty)}</td></tr>`,
      )
      .join('');
    const win = window.open('', '_blank', 'width=420,height=660');
    if (!win) return;
    win.document.write(`<!doctype html><html><head><title>Struk ${order.code}</title>
      <style>body{font-family:ui-monospace,monospace;font-size:12px;padding:16px;color:#111}h2{margin:0 0 2px;font-size:16px}small{color:#555}table{width:100%;border-collapse:collapse;margin-top:8px}td{padding:3px 0;vertical-align:top;border-bottom:1px dashed #ddd}.total{font-size:14px;font-weight:bold}.center{text-align:center}</style>
      </head><body>
      <h2>JuraganPC</h2>
      <div class="center">Struk pembayaran</div>
      <div>${order.code} · ${new Date(order.createdAt).toLocaleString('id-ID')}</div>
      <div>Kasir: ${staffName}</div>
      <table>${rows}</table>
      <p class="total">Subtotal: ${idr(order.subtotal ?? order.total)}<br>Diskon: ${idr(order.discount ?? 0)}<br>Pajak: ${idr(order.tax ?? 0)}<br>Total: ${idr(order.total)}<br>Tunai: ${idr(order.cashReceived ?? 0)}<br>Kembali: ${idr(order.change ?? 0)}</p>
      <p class="center">Terima kasih sudah berbelanja.</p>
      <script>window.print()</script>
      </body></html>`);
    win.document.close();
  }

  async function pay() {
    if (!cart.length) return;
    if (method === 'cash' && received < cashDue) {
      setError(`Uang tunai kurang ${idr(cashDue - received)}.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const payments =
        method === 'midtrans'
          ? undefined
          : split
            ? [
                { method: 'cash', amount: received },
                { method: 'transfer', amount: transferValue },
              ]
            : [{ method: 'cash', amount: received }];
      const res = await fetch('/svc/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((l) => ({ id: l.id, qty: l.qty })),
          customer: selectedCustomer
            ? { name: selectedCustomer.name, phone: selectedCustomer.phone }
            : { name: 'Walk-in customer', phone: '-' },
          method,
          channel: 'pos',
          warehouseId,
          discount: discountValue,
          taxPercent: taxOn ? taxPercent : 0,
          payments,
        }),
      });
      const data = (await res.json()) as Receipt & { id?: string; message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Transaksi gagal.');
      if (method === 'midtrans') {
        const payRes = await fetch(`/svc/payments/midtrans/${encodeURIComponent(data.code)}`, { method: 'POST' });
        const payData = (await payRes.json()) as { redirect_url?: string; message?: string };
        if (!payRes.ok || !payData.redirect_url) {
          throw new Error(payData.message ?? 'Gagal membuat pembayaran Midtrans.');
        }
        window.open(payData.redirect_url, '_blank');
        setInfo(`Pesanan ${data.code} dibuat. Pembayaran Midtrans dibuka di tab baru.`);
        setCart([]);
        setCash('');
        setTransfer('');
        setDiscount('');
        setCustomerKey('');
        router.refresh();
        return;
      }
      setReceipt(data);
      setCart([]);
      setCash('');
      setTransfer('');
      setDiscount('');
      setCustomerKey('');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Transaksi gagal.');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'F2') {
        event.preventDefault();
        void pay();
      }
      if (event.key === 'F4') {
        event.preventDefault();
        hold();
      }
      if (event.key === 'Escape') {
        setQuery('');
        setBarcode('');
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_400px]">
      <div className="panel p-4">
        <div className="flex flex-wrap items-center gap-2">
          <select value={warehouseId} onChange={(e) => { setWarehouseId(e.target.value); setCart([]); }} className="field !w-auto !py-2 !text-xs" aria-label="Gudang kasir">
            {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <select value={customerKey} onChange={(e) => setCustomerKey(e.target.value)} className="field !w-auto !py-2 !text-xs" aria-label="Pelanggan">
            <option value="">Walk-in customer</option>
            {customers.map((c) => <option key={`${c.name}|${c.phone}`} value={`${c.name}|${c.phone}`}>{c.name} · {c.phone}</option>)}
          </select>
          <div className="relative min-w-[200px] flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari produk..." className="field !py-2 !pl-9 !text-xs" aria-label="Cari produk POS" />
          </div>
        </div>
        <div className="mt-2 flex gap-2">
          <div className="relative flex-1">
            <ScanBarcode size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-orange-400" />
            <input
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') scan(); }}
              placeholder="Scan barcode / kode produk lalu Enter"
              className="field !py-2 !pl-9 !text-xs"
              aria-label="Barcode"
            />
          </div>
          <button onClick={scan} className="btn btn-ghost !py-2 !text-xs">Tambah</button>
        </div>

        {favorites.length ? (
          <div className="mt-4">
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">Favorit cepat</div>
            <div className="flex flex-wrap gap-1.5">
              {favorites.map((product) => (
                <button
                  key={product.id}
                  onClick={() => add(product)}
                  disabled={product.stock <= 0}
                  className="rounded-lg border border-white/10 bg-white/[0.02] px-2.5 py-1.5 text-left text-[10px] font-bold text-slate-300 hover:border-orange-500/40 hover:text-orange-300 disabled:opacity-40"
                >
                  {product.brand} {product.model}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-1.5">
          <button onClick={() => setCategory('')} className={`chip ${!category ? 'chip-brand' : ''}`}>Semua</button>
          {['cpu', 'gpu', 'motherboard', 'ram', 'ssd1', 'monitor', 'mouse', 'keyboard'].map((key) => (
            <button key={key} onClick={() => setCategory(key)} className={`chip ${category === key ? 'chip-brand' : ''}`}>
              {CATEGORIES.find((c) => c.key === key)?.short}
            </button>
          ))}
        </div>

        <div className="mt-4 grid max-h-[500px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
          {filtered.map((product) => (
            <button key={product.id} onClick={() => add(product)} disabled={product.stock <= 0} className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.02] p-2.5 text-left transition hover:border-orange-500/40 hover:bg-orange-500/5 disabled:opacity-40">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-white/5 text-orange-400"><CategoryIcon category={product.category} size={15} /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11px] font-bold">{product.brand} {product.model}</span>
                <span className="block text-[10px] text-slate-500">stok {product.stock}</span>
              </span>
              <span className="shrink-0 text-[11px] font-bold text-orange-400">{idr(product.price)}</span>
            </button>
          ))}
          {!filtered.length ? <div className="col-span-2 py-10 text-center text-xs text-slate-500">Produk tidak ditemukan.</div> : null}
        </div>
      </div>

      <aside className="panel flex h-fit flex-col p-4 xl:sticky xl:top-20">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-black"><ShoppingCart size={16} className="text-orange-400" /> Keranjang</h2>
          <div className="flex gap-2 text-[10px] font-bold">
            {holds.length ? <span className="text-amber-300">{holds.length} ditahan</span> : null}
            {cart.length ? <button onClick={() => setCart([])} className="text-slate-500 hover:text-rose-300">Kosongkan</button> : null}
          </div>
        </div>

        <div className="mt-3 max-h-[230px] space-y-2 overflow-y-auto pr-1">
          {cart.map((line) => (
            <div key={line.id} className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 text-[11px] font-bold">{line.brand} {line.model}</div>
                <button onClick={() => setCart((p) => p.filter((l) => l.id !== line.id))} className="text-slate-500 hover:text-rose-400" aria-label="Hapus item"><Trash2 size={12} /></button>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <button onClick={() => changeQty(line.id, -1)} className="grid h-6 w-6 place-items-center rounded border border-white/15 hover:bg-white/10" aria-label="Kurangi"><Minus size={11} /></button>
                  <span className="w-6 text-center text-xs font-bold">{line.qty}</span>
                  <button onClick={() => changeQty(line.id, 1)} className="grid h-6 w-6 place-items-center rounded border border-white/15 hover:bg-white/10" aria-label="Tambah"><Plus size={11} /></button>
                </div>
                <div className="text-[11px] font-bold text-orange-400">{idr(line.price * line.qty)}</div>
              </div>
            </div>
          ))}
          {!cart.length ? <div className="py-8 text-center text-xs text-slate-500">Pilih produk di sebelah kiri.</div> : null}
        </div>

        {holds.length ? (
          <details className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-2 text-[11px]">
            <summary className="cursor-pointer font-bold text-amber-200">Transaksi ditahan ({holds.length})</summary>
            <div className="mt-2 space-y-1.5">
              {holds.map((entry) => (
                <div key={entry.id} className="flex items-center gap-2">
                  <button onClick={() => resume(entry)} className="inline-flex items-center gap-1 text-amber-200 hover:text-amber-100"><PlayCircle size={12} /> {entry.label}</button>
                  <button onClick={() => saveHolds(holds.filter((h) => h.id !== entry.id))} className="ml-auto text-slate-500 hover:text-rose-300" aria-label="Hapus tahanan">×</button>
                </div>
              ))}
            </div>
          </details>
        ) : null}

        <div className="mt-3 space-y-1.5 border-t border-white/10 pt-3 text-[11px]">
          <div className="flex justify-between text-slate-400"><span>Subtotal</span><span>{idr(subtotal)}</span></div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Diskon (Rp)</span>
            <input value={discount} onChange={(e) => setDiscount(e.target.value.replace(/\D/g, ''))} placeholder="0" className="field !w-28 !py-1 !text-right !text-[11px]" aria-label="Diskon" />
          </div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-slate-400">
              <input type="checkbox" checked={taxOn} onChange={(e) => setTaxOn(e.target.checked)} className="accent-orange-500" />
              Pajak {taxPercent}%
            </label>
            <span>{idr(tax)}</span>
          </div>
          <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-black"><span>Total</span><span className="text-orange-400">{idr(total)}</span></div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {(['cash', 'midtrans'] as const).map((option) => (
            <button
              key={option}
              onClick={() => setMethod(option)}
              aria-pressed={method === option}
              className={`rounded-lg border px-2 py-2 text-[11px] font-bold ${
                method === option
                  ? 'border-orange-500/40 bg-orange-500/15 text-orange-300'
                  : 'border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {option === 'cash' ? 'Tunai' : 'Midtrans'}
            </button>
          ))}
        </div>

        {method === 'cash' ? (
          <>
        <label className="mt-3 flex items-center gap-2 text-[11px] text-slate-400">
          <input type="checkbox" checked={split} onChange={(e) => { setSplit(e.target.checked); setTransfer(''); }} className="accent-orange-500" />
          Split payment (tunai + transfer)
        </label>

        {split ? (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <div>
              <label className="label" htmlFor="transfer">Transfer</label>
              <input id="transfer" inputMode="numeric" value={transfer} onChange={(e) => setTransfer(e.target.value.replace(/\D/g, ''))} placeholder="0" className="field !py-2 !text-right !text-xs" />
            </div>
            <div>
              <label className="label" htmlFor="cash">Tunai</label>
              <input id="cash" inputMode="numeric" value={cash} onChange={(e) => setCash(e.target.value.replace(/\D/g, ''))} placeholder="0" className="field !py-2 !text-right !text-xs" />
            </div>
          </div>
        ) : (
          <>
            <label className="label mt-3" htmlFor="cash-single">Uang diterima</label>
            <input id="cash-single" inputMode="numeric" value={cash} onChange={(e) => setCash(e.target.value.replace(/\D/g, ''))} placeholder="0" className="field text-right !text-lg font-bold" />
          </>
        )}

        <div className="mt-2 flex gap-1.5">
          <button onClick={() => setCash(String(cashDue))} className="btn btn-ghost !flex-1 !px-2 !py-1.5 !text-[10px]">Uang pas</button>
          <button onClick={() => setCash(String(Math.ceil(cashDue / 500_000) * 500_000))} className="btn btn-ghost !flex-1 !px-2 !py-1.5 !text-[10px]">Bulatkan 500rb</button>
          <button onClick={() => setCash(String(Math.ceil(cashDue / 1_000_000) * 1_000_000))} className="btn btn-ghost !flex-1 !px-2 !py-1.5 !text-[10px]">Bulatkan 1jt</button>
        </div>

        <div className="mt-2 flex items-center justify-between rounded-lg bg-black/30 px-3 py-2 text-xs">
          <span className="text-slate-400">Kembalian</span>
          <span className={`font-black ${change < 0 ? 'text-rose-400' : 'text-lime-300'}`}>{idr(Math.max(0, change))}</span>
        </div>
          </>
        ) : (
          <div className="mt-3 rounded-lg border border-sky-500/20 bg-sky-500/5 p-2.5 text-[10px] leading-relaxed text-slate-400">
            Pesanan dibuat dengan status menunggu. Halaman pembayaran Midtrans terbuka di tab baru berisi QRIS, kartu, atau virtual account.
          </div>
        )}

        {info ? <div className="mt-2 text-[10px] text-lime-300">{info}</div> : null}
        {error ? <div className="mt-2 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2 py-1.5 text-[10px] text-rose-200">{error}</div> : null}

        <button
          onClick={pay}
          disabled={busy || !cart.length || (method === 'cash' && received < cashDue)}
          className="btn btn-primary mt-3 w-full disabled:opacity-40"
        >
          {busy ? 'Memproses...' : method === 'midtrans' ? `Midtrans ${idr(total)}` : `Bayar ${idr(total)}`}{' '}
          <span className="text-[9px] opacity-70">F2</span>
        </button>
        <button onClick={hold} disabled={!cart.length} className="btn btn-ghost mt-2 w-full !py-2 !text-xs disabled:opacity-40">
          <PauseCircle size={13} /> Tahan transaksi <span className="text-[9px] opacity-60">F4</span>
        </button>
        <p className="mt-2 text-center text-[10px] text-slate-500">Kasir: {staffName} · F2 bayar · F4 tahan</p>
      </aside>

      {receipt ? (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="receipt w-full max-w-sm rounded-2xl border border-white/15 bg-[#0d1421] p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-black text-lime-300"><CheckCircle2 size={16} /> Transaksi lunas</div>
              <button onClick={() => setReceipt(null)} aria-label="Tutup struk" className="text-slate-400 hover:text-white"><X size={16} /></button>
            </div>
            <div className="mt-3 font-mono text-[11px] leading-relaxed">
              <div className="text-center">
                <div className="text-sm font-bold">JuraganPC</div>
                <div className="text-slate-500">Struk pembayaran</div>
              </div>
              <div className="mt-2 border-y border-dashed border-white/20 py-2">
                {receipt.items.map((item) => (
                  <div key={item.id} className="flex justify-between gap-2">
                    <span className="truncate">{item.name} ×{item.qty}</span>
                    <span>{idr(item.price * item.qty)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-2 space-y-1">
                <div className="flex justify-between"><span>Subtotal</span><span>{idr(receipt.subtotal ?? receipt.total)}</span></div>
                <div className="flex justify-between"><span>Diskon</span><span>{idr(receipt.discount ?? 0)}</span></div>
                <div className="flex justify-between"><span>Pajak</span><span>{idr(receipt.tax ?? 0)}</span></div>
                <div className="flex justify-between font-bold"><span>Total</span><span>{idr(receipt.total)}</span></div>
                <div className="flex justify-between"><span>Tunai</span><span>{idr(receipt.cashReceived ?? 0)}</span></div>
                <div className="flex justify-between"><span>Kembali</span><span>{idr(receipt.change ?? 0)}</span></div>
              </div>
              <div className="mt-2 text-center text-slate-500">{receipt.code}</div>
            </div>
            <div className="mt-4 flex gap-2">
              <button onClick={() => printReceipt(receipt)} className="btn btn-primary flex-1 !py-2 !text-xs"><Printer size={13} /> Cetak</button>
              <button onClick={() => setReceipt(null)} className="btn btn-ghost flex-1 !py-2 !text-xs">Selesai</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
