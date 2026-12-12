'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ORDER_STATUS, statusLabel, statusStyle } from '@/lib/format';

export function OrderStatusSelect({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [busy, setBusy] = useState(false);

  async function update(next: string) {
    let reason: string | undefined;
    if (next === 'batal') {
      const answer = window.prompt('Alasan pembatalan pesanan:');
      if (!answer?.trim()) {
        setValue(status);
        return;
      }
      reason = answer.trim();
    }
    setBusy(true);
    setValue(next);
    try {
      const res = await fetch(`/svc/orders/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next, reason }),
      });
      if (!res.ok) throw new Error();
      router.refresh();
    } catch {
      setValue(status);
    } finally {
      setBusy(false);
    }
  }

  return (
    <select
      value={value}
      disabled={busy}
      onChange={(e) => update(e.target.value)}
      className={`rounded-full border px-2 py-1 text-[10px] font-bold uppercase outline-none disabled:opacity-50 ${statusStyle(value)}`}
      aria-label="Ubah status pesanan"
    >
      {ORDER_STATUS.map((s) => (
        <option key={s} value={s} className="bg-[#0d1421] text-slate-200">
          {statusLabel(s)}
        </option>
      ))}
    </select>
  );
}
