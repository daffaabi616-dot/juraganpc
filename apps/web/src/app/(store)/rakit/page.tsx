import type { Metadata } from 'next';
import { COMPONENTS, PRESETS, presetItems, type Category, type Component } from '@juraganpc/catalog';
import { Builder } from '@/components/builder';
import { getSession, serverApi } from '@/lib/api';

export const metadata: Metadata = {
  title: 'Simulasi Rakit PC 2026 — JuraganPC',
  description: 'Pilih komponen sendiri dan cek kompatibilitas, watt, serta total harga secara langsung.',
};

export default async function RakitPage({
  searchParams,
}: {
  searchParams: Promise<{ preset?: string; add?: string; ids?: string }>;
}) {
  const sp = await searchParams;
  const customPresets =
    (await serverApi<
      { slug: string; name: string; tier: string; items: { category: string; id: string }[]; total: number }[]
    >('/presets')) ?? [];
  const builtinPreset = PRESETS.find((p) => p.slug === sp.preset);
  const customPreset = customPresets.find((p) => p.slug === sp.preset);
  const shared = (sp.ids ?? '').split(',').map((id) => id.trim()).filter(Boolean);
  const initialIds = builtinPreset
    ? presetItems(builtinPreset).map((c) => c.id)
    : customPreset
      ? customPreset.items.map((item) => item.id)
      : sp.add
        ? [sp.add]
        : shared;
  const user = await getSession();
  const live = await serverApi<{
    components: Component[];
    presets: { slug: string; name: string; tier: string; total: number }[];
  }>('/catalog');
  const components = live?.components ?? COMPONENTS;

  return (
    <div className="container-x py-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="chip chip-brand">Simulator 2026</div>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Rakit PC Anda</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Pilih komponen satu per satu. Sistem langsung mengecek socket, tipe RAM, ukuran casing,
            soket pendingin, dan kebutuhan daya PSU.
          </p>
        </div>
        <div className="panel-soft px-4 py-3 text-xs text-slate-400">
          <div className="font-bold text-slate-200">{components.length} komponen tersedia</div>
          <div>Harga pasar Indonesia 2026</div>
        </div>
      </div>

      <Builder
        components={components}
        presets={[
          ...PRESETS.map((p) => ({ slug: p.slug, name: p.name, tier: p.tier, items: p.items })),
          ...customPresets.map((p) => ({
            slug: p.slug,
            name: p.name,
            tier: p.tier,
            items: p.items.map((item) => ({ category: item.category as Category, id: item.id })),
          })),
        ]}
        initialIds={initialIds}
        loggedIn={Boolean(user)}
        presetName={builtinPreset?.name ?? customPreset?.name}
        shared={shared.length > 0}
      />
    </div>
  );
}
