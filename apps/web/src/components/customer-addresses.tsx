'use client';

import { useEffect, useState } from 'react';
import { MapPin, Plus, Trash2 } from 'lucide-react';

interface Address {
  id: string;
  label: string;
  address: string;
}

export function CustomerAddresses({ customerKey }: { customerKey: string }) {
  const [rows, setRows] = useState<Address[]>([]);
  const [label, setLabel] = useState('');
  const [address, setAddress] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    const res = await fetch(`/svc/customers/${encodeURIComponent(customerKey)}/addresses`);
    if (res.ok) setRows((await res.json()) as Address[]);
  }

  useEffect(() => {
    void load();
  }, [customerKey]);

  async function add() {
    if (!label.trim() || !address.trim()) return;
    setBusy(true);
    const res = await fetch(`/svc/customers/${encodeURIComponent(customerKey)}/addresses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label, address }),
    });
    if (res.ok) {
      setLabel('');
      setAddress('');
      await load();
    }
    setBusy(false);
  }

  async function remove(id: string) {
    await fetch(`/svc/customers/${encodeURIComponent(customerKey)}/addresses/${id}`, { method: 'DELETE' });
    await load();
  }

  return (
    <section className="panel p-5">
      <h2 className="flex items-center gap-2 text-sm font-black"><MapPin size={15} className="text-orange-400" /> Alamat tersimpan</h2>
      <div className="mt-3 space-y-2">
        {rows.map((row) => (
          <div key={row.id} className="flex items-start justify-between gap-2 rounded-lg border border-white/10 bg-black/20 p-3 text-[11px]">
            <div>
              <div className="font-bold text-slate-200">{row.label}</div>
              <div className="text-slate-400">{row.address}</div>
            </div>
            <button onClick={() => remove(row.id)} className="rounded-md border border-rose-500/25 px-2 py-1 text-[10px] font-bold text-rose-300 hover:bg-rose-500/10">
              <Trash2 size={11} />
            </button>
          </div>
        ))}
        {!rows.length ? <div className="text-[11px] text-slate-500">Belum ada alamat.</div> : null}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label (Rumah/Kantor)" className="field !py-2 !text-xs" />
        <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Alamat lengkap" className="field !py-2 !text-xs" />
        <button onClick={add} disabled={busy} className="btn btn-primary !py-2 !text-xs disabled:opacity-40"><Plus size={13} /> Tambah</button>
      </div>
    </section>
  );
}
