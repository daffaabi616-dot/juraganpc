'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  FileDown,
  RotateCcw,
  Save,
  Search,
  Share2,
  ShoppingCart,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  CATEGORIES,
  compatibleWith,
  quote,
  type Category,
  type Component,
  type Preset,
} from '@juraganpc/catalog';
import { idr, tierLabel } from '@/lib/format';
import { CategoryIcon } from './category-icon';

interface Props {
  components: Component[];
  presets: { slug: string; name: string; tier: string; items: { category: Category; id: string }[] }[];
  initialIds: string[];
  loggedIn: boolean;
  presetName?: string;
  shared?: boolean;
}

function specSummary(item: Component): string {
  const s = item.specs;
  switch (item.category) {
    case 'cpu':
      return `${s.socket} · ${s.cores} core · ${s.tdp}W`;
    case 'gpu':
      return `${s.vram}GB VRAM · ${s.tdp}W`;
    case 'motherboard':
      return `${s.socket} · ${s.ramType} · ${s.formFactor}`;
    case 'ram':
      return `${s.ramType} · ${s.capacity}GB · ${s.speed}MHz`;
    case 'ssd1':
    case 'ssd2':
      return `${s.interface} · ${Number(s.capacity) >= 1000 ? `${Number(s.capacity) / 1000}TB` : `${s.capacity}GB`} · ${s.read}`;
    case 'psu':
      return `${s.wattage}W · ${s.efficiency}`;
    case 'case':
      return `${s.formFactor} · ${s.material}`;
    case 'watercooling':
    case 'aircooling':
      return `${s.size ? `${s.size}mm` : ''} ${s.height ? `${s.height}mm` : ''} · ${s.tdpRating}W`;
    case 'monitor':
      return `${s.size}" · ${s.refresh}Hz · ${s.panel}`;
    case 'mouse':
    case 'keyboard':
    case 'headset':
      return `${s.connection} · ${s.type ?? s.layout ?? ''}`;
    default:
      return String(s.surface ?? s.connection ?? s.size ?? '');
  }
}

export function Builder({ components, presets, initialIds, loggedIn, presetName, shared }: Props) {
  const router = useRouter();
  const byId = useMemo(() => new Map(components.map((c) => [c.id, c])), [components]);
  const [selected, setSelected] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const id of initialIds) {
      const item = components.find((c) => c.id === id);
      if (item) map[item.category] = id;
    }
    return map;
  });
  const [qty, setQty] = useState<Record<string, number>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [note, setNote] = useState<string | null>(shared ? 'Tautan rakitan dimuat. Semua komponen bisa diubah.' : null);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(presetName ?? 'Rakitan Saya');

  const items = useMemo(
    () =>
      Object.values(selected)
        .map((id) => byId.get(id))
        .filter((c): c is Component => Boolean(c)),
    [selected, byId],
  );
  const result = useMemo(() => quote(items, qty), [items, qty]);

  const upgrades = useMemo(() => {
    const picks: { category: Category; from?: Component; to: Component }[] = [];
    const board = selected.motherboard ? byId.get(selected.motherboard) : null;
    for (const category of ['gpu', 'cpu', 'ram', 'ssd1', 'psu', 'monitor'] as Category[]) {
      const current = selected[category] ? byId.get(selected[category]) : undefined;
      const candidates = components
        .filter((item) => item.category === category && item.id !== current?.id)
        .filter((item) => !current || (item.price > current.price && item.price <= current.price * 1.5))
        .sort((a, b) => a.price - b.price);
      const next = candidates[0];
      if (!next) continue;
      if (category === 'cpu' && board && next.specs.socket !== board.specs.socket) continue;
      if (category === 'psu' && Number(next.specs.wattage) < result.estimatedWatt + 100) continue;
      picks.push({ category, from: current, to: next });
    }
    return picks.slice(0, 3);
  }, [components, selected, byId, result.estimatedWatt]);

  function choose(category: string, id: string) {
    setSelected((prev) => {
      const next = { ...prev, [category]: id };
      if (category === 'aircooling') delete next.watercooling;
      if (category === 'watercooling') delete next.aircooling;
      return next;
    });
    setOpen(null);
    setSearch('');
    setNote(null);
  }

  function remove(category: string) {
    setSelected((prev) => {
      const next = { ...prev };
      delete next[category];
      return next;
    });
  }

  function loadPreset(slug: string) {
    const preset = presets.find((p) => p.slug === slug);
    if (!preset) return;
    const map: Record<string, string> = {};
    for (const item of preset.items) map[item.category] = item.id;
    setSelected(map);
    setName(preset.name);
    setNote(`Preset ${preset.name} dimuat. Semua komponen bisa diganti.`);
  }

  async function saveBuild() {
    if (!items.length) return;
    if (!loggedIn) {
      router.push('/login?next=/rakit');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/svc/builds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, ids: items.map((i) => i.id) }),
      });
      const data = (await res.json()) as { name?: string; message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Gagal menyimpan.');
      setNote(`Rakitan "${data.name}" tersimpan di akun Anda.`);
    } catch (error) {
      setNote(error instanceof Error ? error.message : 'Gagal menyimpan rakitan.');
    } finally {
      setSaving(false);
    }
  }

  async function shareBuild() {
    if (!items.length) return;
    const url = `${window.location.origin}/rakit?ids=${items.map((i) => i.id).join(',')}`;
    try {
      await navigator.clipboard.writeText(url);
      setNote('Tautan rakitan disalin. Kirim ke teman atau buka di perangkat lain.');
    } catch {
      setNote(url);
    }
  }

  function checkout() {
    if (!items.length) return;
    localStorage.setItem(
      'jp_cart',
      JSON.stringify({ ids: items.map((i) => i.id), qty, total: result.total }),
    );
    router.push(loggedIn ? '/checkout' : '/login?next=/checkout');
  }

  const errors = result.issues.filter((i) => i.level === 'error');
  const warnings = result.issues.filter((i) => i.level === 'warning');

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div>
        <div className="panel mb-4 flex flex-wrap items-center gap-3 p-4">
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Muat preset</span>
          {presets.map((p) => (
            <button
              key={p.slug}
              onClick={() => loadPreset(p.slug)}
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-300 transition hover:border-orange-500/40 hover:text-orange-300"
            >
              {p.name}
            </button>
          ))}
          <button
            onClick={() => {
              setSelected({});
              setQty({});
              setNote(null);
            }}
            className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-slate-400 hover:text-white"
          >
            <RotateCcw size={13} /> Reset
          </button>
        </div>

        {note ? (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-lime-500/25 bg-lime-500/10 px-4 py-3 text-sm text-lime-200">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" /> {note}
          </div>
        ) : null}

        <div className="space-y-2.5">
          {CATEGORIES.map((cat) => {
            const chosen = selected[cat.key] ? byId.get(selected[cat.key]) : undefined;
            const list = components
              .filter((c) => c.category === cat.key)
              .filter((c) =>
                search && open === cat.key
                  ? `${c.brand} ${c.model}`.toLowerCase().includes(search.toLowerCase())
                  : true,
              )
              .sort((a, b) => {
                const ca = compatibleWith(cat.key, a, items) ? 0 : 1;
                const cb = compatibleWith(cat.key, b, items) ? 0 : 1;
                return ca - cb || a.price - b.price;
              });

            return (
              <div
                key={cat.key}
                className={`overflow-hidden rounded-xl border bg-[#0d1421]/70 transition ${
                  chosen ? 'border-white/15' : 'border-white/8'
                }`}
              >
                <div className="flex items-center gap-3 p-3.5">
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                      chosen ? 'bg-orange-500/15 text-orange-400' : 'bg-white/5 text-slate-500'
                    }`}
                  >
                    <CategoryIcon category={cat.key} size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {cat.label}
                    </div>
                    {chosen ? (
                      <div className="truncate text-sm font-bold">
                        {chosen.brand} {chosen.model}
                      </div>
                    ) : (
                      <div className="text-sm text-slate-500">Belum dipilih</div>
                    )}
                    {chosen ? (
                      <div className="truncate text-[11px] text-slate-400">{specSummary(chosen)}</div>
                    ) : null}
                  </div>
                  <div className="text-right">
                    {chosen ? <div className="text-sm font-black text-orange-400">{idr(chosen.price)}</div> : null}
                    <div className="mt-1 flex justify-end gap-1">
                      <button
                        onClick={() => {
                          setOpen(open === cat.key ? null : cat.key);
                          setSearch('');
                        }}
                        className="rounded-md border border-white/10 px-2 py-1 text-[11px] font-bold text-slate-300 hover:border-orange-500/40 hover:text-orange-300"
                      >
                        {chosen ? 'Ganti' : 'Pilih'}
                      </button>
                      {chosen ? (
                        <button
                          onClick={() => remove(cat.key)}
                          aria-label={`Hapus ${cat.short}`}
                          className="rounded-md border border-white/10 px-2 py-1 text-slate-400 hover:text-rose-400"
                        >
                          <Trash2 size={12} />
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>

                {open === cat.key ? (
                  <div className="border-t border-white/10 bg-[#080d16] p-3">
                    <div className="relative mb-2">
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input
                        autoFocus
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={`Cari ${cat.short.toLowerCase()}...`}
                        className="field !py-2 !pl-9 !text-xs"
                        aria-label={`Cari ${cat.label}`}
                      />
                      <button
                        onClick={() => setOpen(null)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                        aria-label="Tutup pilihan"
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <div className="max-h-64 space-y-1 overflow-y-auto pr-1">
                      {list.map((candidate) => {
                        const compatible = compatibleWith(cat.key, candidate, items);
                        const isChosen = selected[cat.key] === candidate.id;
                        const out = candidate.stock <= 0;
                        return (
                          <button
                            key={candidate.id}
                            disabled={!compatible || out}
                            onClick={() => choose(cat.key, candidate.id)}
                            className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition ${
                              isChosen
                                ? 'border-orange-500/50 bg-orange-500/10'
                                : compatible && !out
                                  ? 'border-transparent hover:border-white/15 hover:bg-white/5'
                                  : 'cursor-not-allowed border-transparent opacity-40'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-xs font-bold">
                                {candidate.brand} {candidate.model}
                              </div>
                              <div className="truncate text-[10px] text-slate-500">
                                {specSummary(candidate)} {!compatible ? '· tidak cocok' : ''} {out ? '· stok habis' : ''}
                              </div>
                            </div>
                            <div className="shrink-0 text-right">
                              <div className="text-xs font-bold text-orange-400">{idr(candidate.price)}</div>
                              <div className="text-[10px] text-slate-500">stok {candidate.stock}</div>
                            </div>
                            {isChosen ? <Check size={14} className="text-orange-400" /> : null}
                          </button>
                        );
                      })}
                      {!list.length ? (
                        <div className="py-6 text-center text-xs text-slate-500">Tidak ada komponen yang cocok.</div>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <aside className="lg:sticky lg:top-20 lg:self-start">
        <div className="panel overflow-hidden">
          <div className="border-b border-white/10 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black">Ringkasan Rakitan</h2>
              <span className="chip">{items.length} item</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {items.map((item) => (
                <span
                  key={item.id}
                  className="inline-flex items-center gap-1 rounded-md bg-white/5 px-2 py-1 text-[10px] text-slate-300"
                >
                  {item.brand} {item.model.length > 18 ? item.model.slice(0, 18) + '…' : item.model}
                  <button
                    onClick={() => remove(item.category)}
                    aria-label={`Hapus ${item.model}`}
                    className="text-slate-500 hover:text-rose-400"
                  >
                    <X size={10} />
                  </button>
                </span>
              ))}
              {!items.length ? <span className="text-xs text-slate-500">Belum ada komponen dipilih.</span> : null}
            </div>
          </div>

          <div className="space-y-3 p-5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Estimasi daya</span>
              <span className="inline-flex items-center gap-1 font-bold text-sky-300">
                <Zap size={12} /> {result.estimatedWatt}W
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Status kompatibilitas</span>
              {errors.length ? (
                <span className="font-bold text-rose-400">{errors.length} masalah</span>
              ) : (
                <span className="inline-flex items-center gap-1 font-bold text-lime-300">
                  <CheckCircle2 size={12} /> Siap
                </span>
              )}
            </div>

            {errors.length || warnings.length ? (
              <div className="space-y-1.5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                {errors.map((issue, i) => (
                  <div key={`e-${i}`} className="flex gap-2 text-[11px] leading-snug text-rose-300">
                    <CircleAlert size={12} className="mt-0.5 shrink-0" /> {issue.message}
                  </div>
                ))}
                {warnings.map((issue, i) => (
                  <div key={`w-${i}`} className="flex gap-2 text-[11px] leading-snug text-amber-200/90">
                    <AlertTriangle size={12} className="mt-0.5 shrink-0" /> {issue.message}
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-lime-500/20 bg-lime-500/5 p-3 text-[11px] leading-snug text-lime-200">
                Semua komponen yang dipilih cocok. Periksa kembali jumlah dan stok sebelum checkout.
              </div>
            )}

            {items.length && upgrades.length ? (
              <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3">
                <div className="text-[10px] font-bold uppercase tracking-widest text-sky-300">Rekomendasi upgrade</div>
                <div className="mt-2 space-y-2">
                  {upgrades.map((upgrade) => (
                    <div key={upgrade.category} className="text-[10px] leading-snug">
                      <div className="font-bold text-slate-200">{upgrade.to.brand} {upgrade.to.model}</div>
                      <div className="flex items-center justify-between gap-2 text-slate-500">
                        <span>
                          {upgrade.from ? `Naik dari ${idr(upgrade.from.price)}` : 'Belum dipilih'} · +{idr(upgrade.to.price - (upgrade.from?.price ?? 0))}
                        </span>
                        <button onClick={() => choose(upgrade.category, upgrade.to.id)} className="shrink-0 font-bold text-sky-300 hover:text-sky-200">
                          Pakai
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="border-t border-white/10 pt-3">
              <div className="flex items-end justify-between">
                <span className="text-xs text-slate-400">Total 2026</span>
                <span className="text-2xl font-black text-orange-400">{idr(result.total)}</span>
              </div>
              <p className="mt-1 text-[10px] text-slate-500">Harga sudah termasuk PPN. Belum termasuk ongkir.</p>
            </div>

            <div>
              <label className="label" htmlFor="build-name">Nama rakitan</label>
              <input
                id="build-name"
                className="field !py-2 !text-xs"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <button onClick={checkout} disabled={!items.length} className="btn btn-primary disabled:opacity-40">
                <ShoppingCart size={15} /> Checkout rakitan
              </button>
              <button onClick={saveBuild} disabled={saving || !items.length} className="btn btn-ghost disabled:opacity-40">
                <Save size={15} /> {saving ? 'Menyimpan...' : 'Simpan ke akun'}
              </button>
              <button onClick={shareBuild} disabled={!items.length} className="btn btn-ghost disabled:opacity-40">
                <Share2 size={15} /> Bagikan tautan build
              </button>
              <button
                onClick={() =>
                  window.open(
                    `/rakit/ekspor?ids=${items.map((item) => item.id).join(',')}&name=${encodeURIComponent(name)}`,
                    '_blank',
                  )
                }
                disabled={!items.length}
                className="btn btn-ghost disabled:opacity-40"
              >
                <FileDown size={15} /> Ekspor PDF
              </button>
            </div>
            <p className="text-[10px] leading-relaxed text-slate-500">
              Data harga katalog JuraganPC 2026. Kompatibilitas dihitung dari socket, tipe RAM, ukuran casing, dan daya PSU.
            </p>
          </div>
        </div>

        <div className="panel-soft mt-3 p-4">
          <div className="flex items-center gap-2 text-xs font-bold">
            <ChevronDown size={14} className="text-orange-400" /> Tier komponen
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[...new Set(items.map((i) => i.tier))].map((t) => (
              <span key={t} className="chip">{tierLabel(t)}</span>
            ))}
            {!items.length ? <span className="text-[11px] text-slate-500">Belum ada.</span> : null}
          </div>
        </div>
      </aside>
    </div>
  );
}
