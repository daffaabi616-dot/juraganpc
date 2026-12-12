/**
 * Unduh foto komponen asli dari Wikimedia Commons (lisensi bebas).
 * Hasil: apps/web/public/img/products/<kategori>.jpg + IMAGE-CREDITS.md
 * Jalankan: bun scripts/fetch-product-photos.ts
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const outDir = join(root, 'apps/web/public/img/products');
mkdirSync(outDir, { recursive: true });

const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'JuraganPC-demo/0.1 (local development; owner@demo.juraganpc.id)';

// Foto produk nyata, bukan hasil generate. Nama berkas diverifikasi di Commons.
const CURATED: Record<string, string> = {
  cpu: 'AMD Ryzen 5 1600 processor with Wraith Spire cooler - detail view of processor.jpg',
  motherboard: 'Asus-ROG-Strix-Z390-F-Gaming-Motherboard 20201120 DSC6025.jpg',
  ram: 'SK hynix 16GB DDR5-5600 UDIMM HMCG78AGBUA084N BA.jpg',
  gpu: 'Asus Strix RTX 4090.jpg',
  ssd: 'SAMSUNG M.2 NVMe SSD 990 PRO 4TB.jpg',
  psu: 'Cooler Master MPE-6501-AFAAG 650W power supply - front view.jpg',
  case: 'Lian Li PC-O11 Dynamic 20190601.jpg',
  watercooling: 'Corsair H100i, MSI Z590, Gigabyte 1660Ti (51987301051).jpg',
  aircooling: 'NH-D15 with black fans.jpg',
  fan: 'Corsair Logo 120mm desktop computer case fan (52504601012).jpg',
  mouse: 'Logitech-g502 (13971851940).jpg',
  keyboard: 'Keychron K1 v2 TKL blue switches.jpg',
  monitor: 'Monitor - Flickr - davispuh.jpg',
  pc: 'Astaroth- RGB Lighting Update.jpg',
  mousepad: 'Logitech Red mouse on a mouse pad.jpg',
  headset: 'Sennheiser HD 555.jpg',
};

const FALLBACK_SEARCH: Record<string, string> = {
  mousepad: 'mousepad gaming desk',
  headset: 'gaming headset headphones',
};

interface Info {
  url: string;
  thumburl?: string;
  descriptionurl: string;
  mime: string;
  width: number;
  height: number;
  extmetadata?: Record<string, { value: string }>;
}
interface Page {
  title: string;
  imageinfo?: Info[];
}

function stripHtml(text: string): string {
  return text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

async function imageInfo(titles: string[]): Promise<Record<string, Info>> {
  const out: Record<string, Info> = {};
  for (let i = 0; i < titles.length; i += 20) {
    const batch = titles.slice(i, i + 20);
    const url = new URL(API);
    url.searchParams.set('action', 'query');
    url.searchParams.set('format', 'json');
    url.searchParams.set('titles', batch.map((t) => `File:${t}`).join('|'));
    url.searchParams.set('prop', 'imageinfo');
    url.searchParams.set('iiprop', 'url|size|mime|extmetadata');
    url.searchParams.set('iiurlwidth', '1200');
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!res.ok) continue;
    const data = (await res.json()) as { query?: { pages?: Record<string, Page> } };
    for (const page of Object.values(data.query?.pages ?? {})) {
      if (page.imageinfo?.[0]) out[page.title] = page.imageinfo[0];
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  return out;
}

async function searchOne(term: string): Promise<string | null> {
  const url = new URL(API);
  url.searchParams.set('action', 'query');
  url.searchParams.set('format', 'json');
  url.searchParams.set('generator', 'search');
  url.searchParams.set('gsrsearch', `filetype:bitmap ${term}`);
  url.searchParams.set('gsrnamespace', '6');
  url.searchParams.set('gsrlimit', '10');
  url.searchParams.set('prop', 'imageinfo');
  url.searchParams.set('iiprop', 'url|size|mime');
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) return null;
  const text = await res.text();
  try {
    const data = JSON.parse(text) as { query?: { pages?: Record<string, Page> } };
    const pages = Object.values(data.query?.pages ?? {}).filter((p) => {
      const info = p.imageinfo?.[0];
      return info && info.width >= 800 && info.height >= 500 && info.mime === 'image/jpeg';
    });
    return pages[0]?.title.replace(/^File:/, '') ?? null;
  } catch {
    return null;
  }
}

for (const [key, term] of Object.entries(FALLBACK_SEARCH)) {
  const found = await searchOne(term);
  if (found && !CURATED[key]) CURATED[key] = found;
  else if (found) CURATED[key] = found;
  await new Promise((r) => setTimeout(r, 500));
}

const titles = Object.values(CURATED);
const infoMap = await imageInfo(titles);

const credits: string[] = [
  '# Kredit Foto Produk',
  '',
  'Foto di `apps/web/public/img/products/` adalah foto asli dari Wikimedia Commons, bukan gambar hasil AI.',
  'Lisensi mengikuti berkas asal. Foto dipakai sebagai ilustrasi jenis komponen; foto per SKU dapat diganti lewat panel admin.',
  '',
  '| Kategori | Berkas | Lisensi | Pemilik | Sumber |',
  '|---|---|---|---|---|',
];

for (const [key, title] of Object.entries(CURATED)) {
  const info = infoMap[`File:${title}`];
  if (!info) {
    console.log(`- ${key}: tidak ditemukan (${title})`);
    continue;
  }
  const imageUrl = info.thumburl ?? info.url;
  const res = await fetch(imageUrl, { headers: { 'User-Agent': UA } });
  if (!res.ok) {
    console.log(`- ${key}: unduh gagal ${res.status}`);
    continue;
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  writeFileSync(join(outDir, `${key}.jpg`), buffer);
  const meta = info.extmetadata ?? {};
  const license = stripHtml(meta.LicenseShortName?.value ?? 'Lihat halaman berkas');
  const artist = stripHtml(meta.Artist?.value ?? 'Tidak diketahui');
  credits.push(`| ${key} | ${title} | ${license} | ${artist} | ${info.descriptionurl} |`);
  console.log(`- ${key}: ${title} (${Math.round(buffer.length / 1024)} KB, ${license})`);
  await new Promise((r) => setTimeout(r, 300));
}

writeFileSync(join(outDir, 'IMAGE-CREDITS.md'), credits.join('\n') + '\n');
console.log('Selesai.');
