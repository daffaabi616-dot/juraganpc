'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Archive, ArchiveRestore, Banknote, FileText, MessageCircle, PackageX, Printer, RotateCcw, Truck } from 'lucide-react';

export function OrderActions({
  id,
  code,
  total,
  status,
  canRefund,
  archived,
  phone,
}: {
  id: string;
  code: string;
  total: number;
  status: string;
  canRefund: boolean;
  archived?: boolean;
  phone?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refund() {
    const reason = window.prompt('Alasan refund untuk ' + code + ':');
    if (!reason?.trim()) return;
    const amountRaw = window.prompt('Nominal refund (kosongkan untuk penuh):', String(total));
    if (amountRaw === null) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/svc/orders/${id}/refund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason, amount: amountRaw ? Number(amountRaw.replace(/\D/g, '')) : total }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Refund gagal.');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Refund gagal.');
    } finally {
      setBusy(false);
    }
  }

  async function retur() {
    const reason = window.prompt('Alasan retur untuk ' + code + ':');
    if (!reason?.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/svc/orders/${id}/return`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Retur gagal.');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Retur gagal.');
    } finally {
      setBusy(false);
    }
  }

  async function payCash() {
    const raw = window.prompt('Uang diterima (kosongkan untuk nominal pas):', String(total));
    if (raw === null) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/svc/orders/${id}/pay-cash`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ received: raw ? Number(raw.replace(/\D/g, '')) : total }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Pembayaran tunai gagal.');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Pembayaran tunai gagal.');
    } finally {
      setBusy(false);
    }
  }

  async function toggleArchive() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/svc/orders/${id}/archive`, { method: 'PATCH' });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Gagal mengarsipkan.');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengarsipkan.');
    } finally {
      setBusy(false);
    }
  }

  const refundable = canRefund && ['dibayar', 'diproses', 'dikirim', 'selesai'].includes(status);
  const returnable = canRefund && ['dikirim', 'selesai'].includes(status);
  const shippable = ['dibayar', 'diproses'].includes(status);
  const payable = ['menunggu', 'dibayar'].includes(status);
  const waDigits = (phone ?? '').replace(/\D/g, '').replace(/^0/, '62');
  const waText = encodeURIComponent(
    `Halo, pesanan ${code} di JuraganPC berstatus ${status}. Total ${total.toLocaleString('id-ID')}.`,
  );

  async function ship() {
    const courier = window.prompt('Nama kurir (contoh: JNE REG):');
    if (!courier?.trim()) return;
    const tracking = window.prompt('Nomor resi:');
    if (!tracking?.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/svc/orders/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'dikirim', courier: courier.trim(), tracking: tracking.trim() }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Gagal menyimpan resi.');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan resi.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <a
        href={`/svc/orders/${code}/invoice`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-[10px] font-bold text-slate-300 hover:border-orange-500/40 hover:text-orange-300"
      >
        <FileText size={11} /> Invoice
      </a>
      {waDigits.length >= 9 ? (
        <a
          href={`https://wa.me/${waDigits}?text=${waText}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 px-2 py-1 text-[10px] font-bold text-emerald-300 hover:bg-emerald-500/10"
        >
          <MessageCircle size={11} /> WhatsApp
        </a>
      ) : null}
      <a
        href={`/label/${encodeURIComponent(code)}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-[10px] font-bold text-slate-300 hover:border-orange-500/40 hover:text-orange-300"
      >
        <Printer size={11} /> Label
      </a>
      {payable ? (
        <button
          onClick={payCash}
          disabled={busy}
          className="inline-flex items-center gap-1 rounded-md border border-lime-500/25 px-2 py-1 text-[10px] font-bold text-lime-300 hover:bg-lime-500/10 disabled:opacity-40"
        >
          <Banknote size={11} /> Tunai
        </button>
      ) : null}
      {shippable ? (
        <button
          onClick={ship}
          disabled={busy}
          className="inline-flex items-center gap-1 rounded-md border border-sky-500/25 px-2 py-1 text-[10px] font-bold text-sky-300 hover:bg-sky-500/10 disabled:opacity-40"
        >
          <Truck size={11} /> Kirim
        </button>
      ) : null}
      {returnable ? (
        <button
          onClick={retur}
          disabled={busy}
          className="inline-flex items-center gap-1 rounded-md border border-orange-500/25 px-2 py-1 text-[10px] font-bold text-orange-300 hover:bg-orange-500/10 disabled:opacity-40"
        >
          <PackageX size={11} /> Retur
        </button>
      ) : null}
      {refundable ? (
        <button
          onClick={refund}
          disabled={busy}
          className="inline-flex items-center gap-1 rounded-md border border-rose-500/25 px-2 py-1 text-[10px] font-bold text-rose-300 hover:bg-rose-500/10 disabled:opacity-40"
        >
          <RotateCcw size={11} /> {busy ? '...' : 'Refund'}
        </button>
      ) : null}
      <button
        onClick={toggleArchive}
        disabled={busy}
        className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-[10px] font-bold text-slate-300 hover:border-orange-500/40 hover:text-orange-300 disabled:opacity-40"
      >
        {archived ? <ArchiveRestore size={11} /> : <Archive size={11} />} {archived ? 'Buka' : 'Arsip'}
      </button>
      {error ? <span className="text-[9px] text-rose-300">{error}</span> : null}
    </div>
  );
}
