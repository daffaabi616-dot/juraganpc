'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Banknote, CheckCircle2, CreditCard, Loader2, Minus, Plus, ShoppingBag } from 'lucide-react';
import { idr } from '@/lib/format';

interface CartItem {
  id: string;
  category: string;
  brand: string;
  model: string;
  price: number;
  qty: number;
}

export function CheckoutClient({ defaults }: { defaults?: { name?: string; email?: string } }) {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[] | null>(null);
  const [form, setForm] = useState({
    name: defaults?.name ?? '',
    phone: '',
    email: defaults?.email ?? '',
    address: '',
  });
  const [method, setMethod] = useState<'cash' | 'midtrans'>('cash');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ code: string; total: number; method: string } | null>(null);
  const [store, setStore] = useState<{ shippingFlat: number; bankAccount: string; location: string; openHours: string } | null>(null);
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<{ code: string; percent: number } | null>(null);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch('/svc/settings')
      .then((res) => res.json())
      .then((data: { shippingFlat: number; bankAccount: string; location: string; openHours: string }) => setStore(data))
      .catch(() => setStore(null));
  }, []);

  useEffect(() => {
    const raw = localStorage.getItem('jp_cart');
    if (!raw) {
      setItems([]);
      return;
    }
    try {
      const cart = JSON.parse(raw) as { ids: string[]; qty: Record<string, number> };
      fetch('/svc/catalog')
        .then((res) => res.json())
        .then((data: { components: Omit<CartItem, 'qty'>[] }) => {
          const mapped = cart.ids
            .map((id) => {
              const c = data.components.find((x) => x.id === id);
              return c ? { ...c, qty: cart.qty?.[id] ?? 1 } : null;
            })
            .filter((x): x is CartItem => Boolean(x));
          setItems(mapped);
        })
        .catch(() => setItems([]));
    } catch {
      setItems([]);
    }
  }, []);

  const subtotal = (items ?? []).reduce((sum, item) => sum + item.price * item.qty, 0);
  const shipping = store?.shippingFlat ?? 0;
  const discount = coupon ? Math.round((subtotal * coupon.percent) / 100) : 0;
  const total = subtotal - discount + shipping;

  async function applyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponMessage(null);
    try {
      const res = await fetch(`/svc/coupons/${encodeURIComponent(code)}`);
      const data = (await res.json()) as { code?: string; percent?: number; message?: string };
      if (!res.ok || !data.code) throw new Error(data.message ?? 'Kupon tidak valid.');
      setCoupon({ code: data.code, percent: data.percent ?? 0 });
      setCouponMessage(`Kupon ${data.code} dipakai: potongan ${data.percent}%.`);
    } catch (e) {
      setCoupon(null);
      setCouponMessage(e instanceof Error ? e.message : 'Kupon tidak valid.');
    }
  }

  function setQty(id: string, qty: number) {
    setItems((prev) => {
      if (!prev) return prev;
      let next: CartItem[];
      if (qty <= 0) {
        next = prev.filter((i) => i.id !== id);
      } else {
        next = prev.map((i) => (i.id === id ? { ...i, qty } : i));
      }
      try {
        const raw = localStorage.getItem('jp_cart');
        if (raw) {
          const cart = JSON.parse(raw) as { ids: string[]; qty: Record<string, number> };
          cart.ids = cart.ids ?? [];
          cart.qty = cart.qty ?? {};
          if (qty <= 0) {
            cart.ids = cart.ids.filter((x) => x !== id);
            delete cart.qty[id];
          } else {
            if (!cart.ids.includes(id)) cart.ids.push(id);
            cart.qty[id] = qty;
          }
          localStorage.setItem('jp_cart', JSON.stringify(cart));
        }
      } catch {
        // ignore
      }
      return next;
    });
  }

  async function submit() {
    if (!items?.length) return;
    if (!form.name.trim() || !form.phone.trim()) {
      setError('Nama dan nomor telepon wajib diisi.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/svc/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((i) => ({ id: i.id, qty: i.qty })),
          customer: form,
          method,
          channel: 'online',
          couponCode: coupon?.code,
        }),
      });
      const order = (await res.json()) as { code: string; total: number; message?: string };
      if (!res.ok) throw new Error(order.message ?? 'Checkout gagal.');

      if (method === 'midtrans') {
        const pay = await fetch(`/svc/payments/midtrans/${order.code}`, { method: 'POST' });
        const data = (await pay.json()) as { redirect_url?: string; message?: string };
        if (!pay.ok || !data.redirect_url) throw new Error(data.message ?? 'Gagal membuat pembayaran.');
        localStorage.removeItem('jp_cart');
        if (data.redirect_url.startsWith('http')) window.location.assign(data.redirect_url);
        else router.push(data.redirect_url);
        return;
      }

      localStorage.removeItem('jp_cart');
      setDone({ code: order.code, total: order.total, method: 'Tunai' });
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Checkout gagal.');
    } finally {
      setBusy(false);
    }
  }

  if (items === null) {
    return (
      <div className="panel grid place-items-center py-20 text-slate-400">
        <Loader2 className="animate-spin" size={22} />
      </div>
    );
  }

  if (done) {
    return (
      <div className="panel mx-auto max-w-lg p-8 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-lime-500/15 text-lime-300">
          <CheckCircle2 size={28} />
        </div>
        <h1 className="mt-4 text-2xl font-black">Pesanan dibuat</h1>
        <p className="mt-2 text-sm text-slate-400">
          Kode pesanan <span className="font-bold text-slate-200">{done.code}</span> dengan metode {done.method}.
        </p>
        <div className="mt-4 text-2xl font-black text-orange-400">{idr(done.total)}</div>
        <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.02] p-3 text-left text-[11px] leading-relaxed text-slate-400">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Instruksi pembayaran</div>
          {done.method === 'Tunai' ? (
            <p className="mt-1.5">
              Bayar tunai di toko: {store?.location ?? 'toko JuraganPC'}. Jam buka {store?.openHours ?? '09.00-20.00 WIB'}.
              Tunjukkan kode pesanan saat membayar.
            </p>
          ) : (
            <p className="mt-1.5">
              Transfer ke {store?.bankAccount ?? 'rekening toko'}. Cantumkan kode <span className="font-bold text-slate-200">{done.code}</span> pada berita transfer.
            </p>
          )}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Staff akan memproses pesanan. Pantau status di halaman akun.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/akun" className="btn btn-primary">Lihat pesanan</Link>
          <Link href="/katalog" className="btn btn-ghost">Belanja lagi</Link>
        </div>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="panel mx-auto max-w-lg p-10 text-center">
        <ShoppingBag size={32} className="mx-auto text-slate-500" />
        <h1 className="mt-3 text-xl font-black">Keranjang kosong</h1>
        <p className="mt-2 text-sm text-slate-400">Rakit PC dulu, lalu checkout dari halaman simulator.</p>
        <Link href="/rakit" className="btn btn-primary mt-5">Buka simulator</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="panel p-6">
        <h2 className="text-sm font-black">Data pembeli</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="name">Nama lengkap</label>
            <input id="name" className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="phone">Nomor WhatsApp</label>
            <input id="phone" className="field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="08xx" />
          </div>
          <div>
            <label className="label" htmlFor="email">Email (opsional)</label>
            <input id="email" type="email" className="field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="address">Alamat (opsional)</label>
            <input id="address" className="field" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
        </div>

        <h2 className="mt-7 text-sm font-black">Metode pembayaran</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <button
            onClick={() => setMethod('cash')}
            className={`rounded-xl border p-4 text-left transition ${method === 'cash' ? 'border-orange-500/60 bg-orange-500/10' : 'border-white/10 bg-white/[0.02]'}`}
          >
            <Banknote size={19} className="text-orange-400" />
            <div className="mt-2 text-sm font-bold">Tunai</div>
            <div className="text-[11px] text-slate-500">Bayar di toko saat ambil atau kirim.</div>
          </button>
          <button
            onClick={() => setMethod('midtrans')}
            className={`rounded-xl border p-4 text-left transition ${method === 'midtrans' ? 'border-orange-500/60 bg-orange-500/10' : 'border-white/10 bg-white/[0.02]'}`}
          >
            <CreditCard size={19} className="text-orange-400" />
            <div className="mt-2 text-sm font-bold">Transfer</div>
            <div className="text-[11px] text-slate-500">QRIS, VA, Kartu Debit.</div>
          </button>
        </div>

        {method === 'midtrans' ? (
          <div className="mt-3 rounded-lg border border-sky-500/20 bg-sky-500/5 px-3 py-2 text-[11px] text-sky-200">
            Tanpa MIDTRANS_SERVER_KEY, pembayaran memakai halaman simulasi. Isi kunci untuk memakai Snap asli.
          </div>
        ) : null}

        {error ? (
          <div className="mt-4 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</div>
        ) : null}

        <button onClick={submit} disabled={busy} className="btn btn-primary mt-6 w-full disabled:opacity-50">
          {busy ? <Loader2 size={15} className="animate-spin" /> : null}
          {busy ? 'Memproses...' : `Bayar ${idr(total)}`}
        </button>
      </div>

      <aside className="panel h-fit p-5">
        <h2 className="text-sm font-black">Ringkasan</h2>
        <div className="mt-4 space-y-3">
          {items.map((item) => (
            <div key={item.id} className="flex items-start justify-between gap-3 text-xs">
              <div className="min-w-0">
                <div className="font-bold">{item.brand} {item.model}</div>
                <div className="text-[10px] text-slate-500">{item.category}</div>
                <div className="mt-1.5 inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] p-0.5">
                  <button
                    type="button"
                    onClick={() => setQty(item.id, item.qty - 1)}
                    className="grid h-6 w-6 place-items-center rounded-md text-slate-300 hover:bg-white/10"
                    aria-label="Kurangi unit"
                  >
                    <Minus size={12} />
                  </button>
                  <span className="min-w-[1.5rem] text-center text-xs font-bold">{item.qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty(item.id, item.qty + 1)}
                    className="grid h-6 w-6 place-items-center rounded-md text-slate-300 hover:bg-white/10"
                    aria-label="Tambah unit"
                  >
                    <Plus size={12} />
                  </button>
                </div>
              </div>
              <div className="shrink-0 font-semibold">{idr(item.price * item.qty)}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-xs">
          <div className="flex justify-between text-slate-400"><span>Subtotal</span><span>{idr(subtotal)}</span></div>
          {coupon ? (
            <div className="flex justify-between text-lime-300"><span>Kupon {coupon.code}</span><span>-{idr(discount)}</span></div>
          ) : null}
          <div className="flex justify-between text-slate-400"><span>Ongkir</span><span>{idr(shipping)}</span></div>
          <div className="flex justify-between pt-2 text-sm font-black"><span>Total</span><span className="text-orange-400">{idr(total)}</span></div>
          <div className="mt-3">
            <label className="label" htmlFor="coupon">Kode kupon</label>
            <div className="flex gap-2">
              <input
                id="coupon"
                className="field !py-2 !text-xs uppercase"
                placeholder="HEMAT10"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
              />
              <button type="button" onClick={applyCoupon} className="btn btn-ghost !py-2 !text-xs">Pakai</button>
            </div>
            {couponMessage ? <div className="mt-1 text-[10px] text-slate-400">{couponMessage}</div> : null}
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-[10px] leading-relaxed text-slate-500">
            Cicilan 0% estimasi: 3× {idr(Math.ceil(total / 3))} · 6× {idr(Math.ceil(total / 6))} · 12× {idr(Math.ceil(total / 12))}
          </div>
        </div>
      </aside>
    </div>
  );
}
