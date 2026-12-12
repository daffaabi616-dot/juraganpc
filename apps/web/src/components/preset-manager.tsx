'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Layers, Plus, Trash2 } from 'lucide-react';
import { idr } from '@/lib/format';

interface ComponentRow {
  id: string;
  category: string;
  brand: string;
  model: string;
  price: number;
}

interface PresetRow {
  slug: string;
  name: string;
  tagline: string;
  tier: string;
  published: boolean;
  items: { category: string; id: string }[];
  total?: number;
  versions: { at: string; total: number; itemCount: number; by: string }[];
}

const SLOTS = [
  { key: 'cpu', label: 'CPU' },
  { key: 'gpu', label: 'GPU' },
  { key: 'motherboard', label: 'Motherboard' },
  { key: 'ram', label: 'RAM' },
  { key: 'ssd1', label: 'SSD' },
  { key: 'psu', label: 'PSU' },
  { key: 'case', label: 'Casing' },
  { key: 'aircooling', label: 'Pendingin' },
];

export function PresetManager({ components, presets }: { components: ComponentRow[]; presets: PresetRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', tagline: '', tier: 'mid', published: true });
  const [picks, setPicks] = useState<Record<string, string>>({});

  const chosen = SLOTS.map((slot) => ({ category: slot.key, id: picks[slot.key] })).filter((item) => item.id);

  async function save() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/svc/presets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, items: chosen }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Gagal menyimpan preset.');
      setMessage('Preset disimpan.');
      setForm({ name: '', tagline: '', tier: 'mid', published: true });
      setPicks({});
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Gagal menyimpan preset.');
    } finally {
      setBusy(false);
    }
  }

  async function togglePublish(preset: PresetRow) {
    setBusy(true);
    try {
      await fetch(`/svc/presets/${preset.slug}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ published: !preset.published }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function remove(slug: string) {
    if (!window.confirm('Hapus preset ini?')) return;
    setBusy(true);
    try {
      await fetch(`/svc/presets/${slug}`, { method: 'DELETE' });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <section className="panel p-5">
        <div className="flex items-center gap-2">
          <Layers size={15} className="text-orange-400" />
          <h2 className="text-sm font-black">Editor preset</h2>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="preset-name">Nama preset</label>
            <input id="preset-name" className="field !py-2 !text-xs" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="preset-tagline">Tagline</label>
            <input id="preset-tagline" className="field !py-2 !text-xs" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="preset-tier">Tier</label>
            <select id="preset-tier" className="field !py-2 !text-xs" value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
              {['low', 'mid', 'high', 'sultan'].map((tier) => <option key={tier} value={tier}>{tier}</option>)}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
              Publikasikan ke toko
            </label>
          </div>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {SLOTS.map((slot) => (
            <div key={slot.key}>
              <label className="label" htmlFor={`pick-${slot.key}`}>{slot.label}</label>
              <select
                id={`pick-${slot.key}`}
                className="field !py-2 !text-xs"
                value={picks[slot.key] ?? ''}
                onChange={(e) => setPicks({ ...picks, [slot.key]: e.target.value })}
              >
                <option value="">-</option>
                {components.filter((c) => c.category === slot.key).map((c) => (
                  <option key={c.id} value={c.id}>{c.brand} {c.model}</option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-center gap-2">
          <button onClick={save} disabled={busy || !form.name.trim() || chosen.length < 3} className="btn btn-primary !py-2 !text-xs disabled:opacity-40">
            <Plus size={13} /> {busy ? 'Menyimpan...' : 'Simpan preset baru'}
          </button>
          <span className="text-[10px] text-slate-500">{chosen.length} komponen dipilih · harga dihitung otomatis dari katalog</span>
        </div>
        {message ? <div className="mt-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">{message}</div> : null}
      </section>

      <section className="panel p-5">
        <h2 className="text-sm font-black">Preset tersimpan</h2>
        {presets.length ? (
          <div className="mt-3 divide-y divide-white/5">
            {presets.map((preset) => (
              <div key={preset.slug} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <div className="min-w-0">
                  <div className="font-bold">
                    {preset.name} <span className="ml-1 text-[10px] font-normal text-slate-500">{preset.slug} · {preset.tier}</span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {preset.items.length} komponen · {preset.versions.length} versi
                    {preset.versions[0] ? ` · terakhir ${new Date(preset.versions[0].at).toLocaleDateString('id-ID')}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-orange-400">{idr(preset.total ?? 0)}</span>
                  <button onClick={() => togglePublish(preset)} disabled={busy} className={`chip ${preset.published ? 'chip-brand' : ''}`}>
                    {preset.published ? 'Publik' : 'Draf'}
                  </button>
                  <button onClick={() => remove(preset.slug)} disabled={busy} className="text-slate-500 hover:text-rose-300" aria-label="Hapus preset">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-[11px] text-slate-500">Belum ada preset tambahan. Buat dari editor di atas.</p>
        )}
      </section>
    </div>
  );
}