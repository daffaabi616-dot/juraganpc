'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, Pencil } from 'lucide-react';

export function BuildActions({ buildId, name }: { buildId: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function rename() {
    const next = window.prompt('Nama rakitan baru', name);
    if (!next || next.trim() === name) return;
    setBusy(true);
    try {
      await fetch(`/svc/builds/${buildId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: next.trim() }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function duplicate() {
    setBusy(true);
    try {
      await fetch(`/svc/builds/${buildId}/duplicate`, { method: 'POST' });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-1 flex gap-2 text-[10px] text-slate-500">
      <button onClick={rename} disabled={busy} className="inline-flex items-center gap-1 hover:text-orange-300 disabled:opacity-40">
        <Pencil size={10} /> Ubah nama
      </button>
      <button onClick={duplicate} disabled={busy} className="inline-flex items-center gap-1 hover:text-orange-300 disabled:opacity-40">
        <Copy size={10} /> Duplikat
      </button>
    </div>
  );
}