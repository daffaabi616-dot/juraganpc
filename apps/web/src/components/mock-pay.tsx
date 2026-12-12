'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Copy, Loader2, QrCode, Building2 } from 'lucide-react';

type Payment = { qrString?: string; vaNumber?: string; bank?: string; mock?: boolean; message?: string };

export function MockPay({ code }: { code: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [payment, setPayment] = useState<Payment | null>(null);
  const [bank, setBank] = useState('bca');

  async function pay() {
    setState('busy');
    try {
      const res = await fetch(`/svc/payments/mock/${code}`, { method: 'POST' });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Gagal.');
      setState('done');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Gagal.');
      setState('error');
    }
  }

  async function request(path: string) {
    setState('busy');
    setMessage('');
    try {
      const res = await fetch(`/svc/payments/${path}/${code}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bank }),
      });
      const data = (await res.json()) as Payment & { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Gagal membuat pembayaran.');
      setPayment(data);
      setMessage(data.message ?? '');
      setState('idle');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Gagal membuat pembayaran.');
      setState('error');
    }
  }

  if (state === 'done') {
    return (
      <div className="panel mx-auto max-w-md p-8 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-lime-500/15 text-lime-300">
          <CheckCircle2 size={28} />
        </div>
        <h1 className="mt-4 text-2xl font-black">Pembayaran berhasil</h1>
        <p className="mt-2 text-sm text-slate-400">Pesanan {code} sudah dibayar.</p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/akun" className="btn btn-primary">Lihat pesanan</Link>
          <Link href="/katalog" className="btn btn-ghost">Katalog</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="panel mx-auto max-w-md p-8">
      <div className="chip chip-brand">Pembayaran</div>
      <h1 className="mt-3 text-2xl font-black">Selesaikan pembayaran</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-400">
        Pesanan <span className="font-bold text-slate-200">{code}</span>. Pilih QRIS atau virtual account.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button onClick={() => request('qris')} disabled={state === 'busy'} className="btn btn-ghost !text-xs disabled:opacity-50">
          <QrCode size={14} /> QRIS
        </button>
        <button onClick={() => request('va')} disabled={state === 'busy'} className="btn btn-ghost !text-xs disabled:opacity-50">
          <Building2 size={14} /> Virtual account
        </button>
      </div>
      <div className="mt-2">
        <label className="label" htmlFor="va-bank">Bank virtual account</label>
        <select id="va-bank" value={bank} onChange={(e) => setBank(e.target.value)} className="field !py-2 !text-xs">
          {['bca', 'bni', 'bri', 'permata'].map((item) => <option key={item} value={item}>{item.toUpperCase()}</option>)}
        </select>
      </div>

      {message ? (
        <div className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">{message}</div>
      ) : null}

      {payment?.qrString ? (
        <div className="mt-4 rounded-xl border border-white/10 bg-white p-4 text-center">
          {payment.qrString.startsWith('http') ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={payment.qrString} alt="Kode QRIS" className="mx-auto h-56 w-56" />
          ) : (
            <div className="break-all font-mono text-xs text-slate-900">{payment.qrString}</div>
          )}
          <div className="mt-2 text-[10px] text-slate-500">Pindai dengan aplikasi pembayaran.</div>
        </div>
      ) : null}

      {payment?.vaNumber ? (
        <div className="mt-4 rounded-xl border border-white/10 bg-black/25 p-4">
          <div className="text-[10px] uppercase tracking-widest text-slate-500">Virtual account {payment.bank?.toUpperCase()}</div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="font-mono text-lg font-black text-orange-300">{payment.vaNumber}</span>
            <button
              onClick={() => navigator.clipboard.writeText(payment.vaNumber ?? '')}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 hover:text-white"
            >
              <Copy size={11} /> Salin
            </button>
          </div>
        </div>
      ) : null}

      {state === 'error' ? (
        <div className="mt-4 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{message}</div>
      ) : null}

      <button onClick={pay} disabled={state === 'busy'} className="btn btn-primary mt-5 w-full disabled:opacity-50">
        {state === 'busy' ? <Loader2 size={15} className="animate-spin" /> : null}
        {state === 'busy' ? 'Memproses...' : 'Simulasikan pembayaran lunas'}
      </button>
      <p className="mt-3 text-center text-[10px] text-slate-500">
        Tombol simulasi hanya untuk demo. QRIS dan VA asli dibuat lewat Midtrans bila kunci terisi.
      </p>
    </div>
  );
}