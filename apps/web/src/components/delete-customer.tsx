'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';

export function DeleteCustomer({ customerKey, name }: { customerKey: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!window.confirm(`Hapus pelanggan ${name}? Nama dan kontak pada riwayat pesanan akan dianonimkan.`)) return;
    setBusy(true);
    try {
      await fetch(`/svc/customers/${encodeURIComponent(customerKey)}`, { method: 'DELETE' });
      router.push('/admin/pelanggan');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      onClick={remove}
      disabled={busy}
      className="inline-flex items-center gap-1 rounded-md border border-rose-500/25 px-2.5 py-1.5 text-[10px] font-bold text-rose-300 hover:bg-rose-500/10 disabled:opacity-40"
    >
      <Trash2 size={12} /> {busy ? 'Menghapus...' : 'Hapus pelanggan'}
    </button>
  );
}