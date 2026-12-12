'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Tag } from 'lucide-react';

export function CustomerNotes({
  customerKey,
  notes,
  tags,
}: {
  customerKey: string;
  notes: string;
  tags: string[];
}) {
  const router = useRouter();
  const [note, setNote] = useState(notes);
  const [tagText, setTagText] = useState(tags.join(', '));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/svc/customers/${encodeURIComponent(customerKey)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: note, tags: tagText.split(',').map((t) => t.trim()).filter(Boolean) }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Gagal menyimpan.');
      setMessage('Catatan pelanggan tersimpan.');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel p-5">
      <h2 className="flex items-center gap-2 text-sm font-black"><Tag size={15} className="text-orange-400" /> Catatan & tag</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1.6fr_1fr]">
        <div>
          <label className="label" htmlFor="customer-note">Catatan internal</label>
          <textarea id="customer-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="field !py-2 !text-xs" placeholder="Preferensi, riwayat servis, janji follow-up..." />
        </div>
        <div>
          <label className="label" htmlFor="customer-tags">Tag (pisahkan koma)</label>
          <input id="customer-tags" value={tagText} onChange={(e) => setTagText(e.target.value)} className="field !py-2 !text-xs" placeholder="VIP, langganan, butuh follow-up" />
          <button onClick={save} disabled={busy} className="btn btn-primary mt-2 !py-2 !text-xs disabled:opacity-40">Simpan catatan</button>
        </div>
      </div>
      {message ? <div className="mt-2 text-[11px] text-lime-300"><Check size={11} className="mr-1 inline" /> {message}</div> : null}
      {error ? <div className="mt-2 text-[11px] text-rose-300">{error}</div> : null}
    </section>
  );
}
