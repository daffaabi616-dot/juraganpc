/**
 * Sinkronkan katalog ke tabel `catalog_items` di Supabase.
 * Butuh SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY.
 * Jalankan: bun run supabase:sync
 */
import { COMPONENTS } from '../packages/catalog/src/index.ts';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di .env terlebih dahulu.');
  process.exit(1);
}

const rows = COMPONENTS.map((component) => ({
  id: component.id,
  category: component.category,
  brand: component.brand,
  model: component.model,
  price: component.price,
  tier: component.tier,
  stock: component.stock,
  specs: component.specs,
  updated_at: new Date().toISOString(),
}));

const res = await fetch(`${url}/rest/v1/catalog_items`, {
  method: 'POST',
  headers: {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates,return=minimal',
  },
  body: JSON.stringify(rows),
});

if (!res.ok) {
  console.error('Gagal sinkron katalog:', res.status, await res.text());
  process.exit(1);
}
console.log(`${rows.length} komponen dikirim ke Supabase.`);
