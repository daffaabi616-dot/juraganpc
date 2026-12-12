import type { Component } from '@juraganpc/catalog';
import { redirect } from 'next/navigation';
import { getSession, serverApi } from '@/lib/api';
import { PresetManager } from '@/components/preset-manager';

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

export default async function AdminPresetPage() {
  const user = await getSession();
  if (!user || user.role === 'customer') redirect('/panel/login');
  if (user.role !== 'owner') redirect('/admin?akses=ditolak');

  const [catalog, presets] = await Promise.all([
    serverApi<{ components: Component[] }>('/catalog'),
    serverApi<PresetRow[]>('/presets/all'),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-black tracking-tight">Preset rakitan</h1>
        <p className="text-xs text-slate-500">Buat preset, atur komponen, publikasikan ke simulator, dan lihat riwayat versi.</p>
      </div>
      <PresetManager
        components={(catalog?.components ?? []).map((c) => ({
          id: c.id,
          category: c.category,
          brand: c.brand,
          model: c.model,
          price: c.price,
        }))}
        presets={presets ?? []}
      />
    </div>
  );
}