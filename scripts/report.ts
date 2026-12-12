import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  BRANDS,
  COMPONENTS,
  FEATURES,
  FEATURE_SUMMARY,
  PRESETS,
  brandsFor,
  featuresByModule,
  presetItems,
  quote,
  idr,
} from '../packages/catalog/src/index.ts';

const root = join(import.meta.dir, '..');
const now = new Date();
const stamp = now.toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' });

const customerModules = featuresByModule('customer');
const staffModules = featuresByModule('owner-staff');

const report = {
  generatedAt: now.toISOString(),
  generatedAtLabel: `${stamp} WIB`,
  summary: FEATURE_SUMMARY,
  customerModules,
  staffModules,
  features: FEATURES,
  catalog: {
    components: COMPONENTS.length,
    brands: BRANDS.length,
    categories: new Set(COMPONENTS.map((c) => c.category)).size,
    presets: PRESETS.map((p) => {
      const items = presetItems(p);
      return {
        slug: p.slug,
        name: p.name,
        tier: p.tier,
        total: quote(items).total,
        totalLabel: idr(quote(items).total),
      };
    }),
    brandPerCategory: Object.fromEntries(
      [...new Set(COMPONENTS.map((c) => c.category))].map((category) => [
        category,
        brandsFor(category as never).length,
      ]),
    ),
  },
};

const dir = join(root, 'apps/web/src/data');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'report.json'), JSON.stringify(report, null, 2));

const pct = Math.round((FEATURE_SUMMARY.implemented / FEATURE_SUMMARY.total) * 1000) / 10;
const pctPlusPartial =
  Math.round(((FEATURE_SUMMARY.implemented + FEATURE_SUMMARY.partial) / FEATURE_SUMMARY.total) * 1000) / 10;

function section(title: string, modules: ReturnType<typeof featuresByModule>, role: 'customer' | 'owner-staff') {
  const lines: string[] = [`## ${title}`, ''];
  lines.push('| Modul | Total | Selesai | Sebagian | Rencana |', '|---|---|---|---|---|');
  for (const m of modules) {
    lines.push(`| ${m.module} | ${m.total} | ${m.implemented} | ${m.partial} | ${m.planned} |`);
  }
  lines.push('');
  for (const m of modules) {
    const implemented = FEATURES.filter((f) => f.role === role && f.module === m.module && f.status === 'implemented');
    if (!implemented.length) continue;
    lines.push(`### ${m.module} — sudah ada`, '');
    for (const f of implemented) lines.push(`- ${f.name}`);
    lines.push('');
  }
  const partial = FEATURES.filter((f) => f.role === role && f.status === 'partial');
  if (partial.length) {
    lines.push('### Sudah ada sebagian', '');
    for (const f of partial) lines.push(`- ${f.module}: ${f.name}`);
    lines.push('');
  }
  const planned = FEATURES.filter((f) => f.role === role && f.status === 'planned');
  lines.push('### Belum diimplementasi', '');
  const byModule = new Map<string, string[]>();
  for (const f of planned) {
    if (!byModule.has(f.module)) byModule.set(f.module, []);
    byModule.get(f.module)!.push(f.name);
  }
  for (const [module, names] of byModule) {
    lines.push(`- **${module}**: ${names.join('; ')}`);
  }
  lines.push('');
  md.push(...lines);
}

const md: string[] = [];
md.push('# Laporan JuraganPC', '');
md.push(`Diperbarui otomatis: **${stamp} WIB**`, '');
md.push(
  'Laporan ini dibuat oleh `scripts/report.ts` dari daftar fitur di `packages/catalog/src/features.ts` dan katalog komponen. Laporan dibuat ulang setiap `bun run dev`, `bun run build`, dan saat file sumber berubah lewat `bun run report:watch`.',
  '',
);
md.push('## Ringkasan', '');
md.push(`- Total fitur terdaftar: **${FEATURE_SUMMARY.total}** (customer ${FEATURE_SUMMARY.customer}, owner/staff ${FEATURE_SUMMARY.staff})`);
md.push(`- Selesai: **${FEATURE_SUMMARY.implemented}** (${pct}%)`);
md.push(`- Sebagian: **${FEATURE_SUMMARY.partial}** (${pctPlusPartial}% termasuk sebagian)`);
md.push(`- Belum: **${FEATURE_SUMMARY.planned}**`);
md.push(`- Katalog: **${report.catalog.components} komponen**, **${report.catalog.brands} merek**, **${report.catalog.categories} kategori**, **${PRESETS.length} preset**`);
md.push('');
const supabaseReady = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const resendReady = Boolean(process.env.RESEND_API_KEY);
const midtransReady = Boolean(process.env.MIDTRANS_SERVER_KEY);
const googleReady = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

md.push('## Status integrasi', '');
md.push('| Integrasi | Status | Catatan |', '|---|---|---|');
md.push('| Next.js 16.4.6 | Berjalan | App Router, server component, proxy ke API |');
md.push('| NestJS 12 | Berjalan | REST API di port 4000, dekorator via Bun |');
md.push(
  supabaseReady
    ? '| Supabase | Kunci terpasang | Jalankan `supabase/migrations/20261101_init.sql` agar tabel `app_state` aktif |'
    : '| Supabase | Butuh kunci | Sinkron state ke tabel `app_state`; tanpa kunci memakai JSON lokal |',
);
md.push('| Postgres 18 | Opsional | Skema Prisma tersedia untuk database langsung |');
md.push(
  resendReady
    ? '| Resend OTP | Kunci terpasang | Domain pengirim harus diverifikasi di Resend sebelum kirim ke pelanggan |'
    : '| Resend OTP | Butuh kunci | Tanpa `RESEND_API_KEY`, kode OTP tampil di respons dev |',
);
md.push(
  midtransReady
    ? '| Midtrans Sandbox | Kunci terpasang | Pembayaran memakai Snap sandbox |'
    : '| Midtrans Sandbox | Butuh kunci | Tanpa kunci, memakai alur pembayaran simulasi |',
);
md.push(
  googleReady
    ? '| Login Google | Kredensial terpasang | Daftarkan redirect URI di Google Cloud Console |'
    : '| Login Google | Butuh kredensial | Tombol aktif, callback sudah ada |',
);
md.push('| Gambar produk | Aktif | Foto asli berlisensi per kategori dari Wikimedia Commons, kredit di `IMAGE-CREDITS.md` |');
md.push('');
md.push('## Harga', '');
md.push('Semua harga katalog dalam Rupiah dan disusun untuk pasar Indonesia 2026. Harga adalah data demo, bukan feed harga langsung.');
md.push('');
for (const p of report.catalog.presets) {
  md.push(`- ${p.name}: ${p.totalLabel}`);
}
md.push('');
section('Fitur Customer (100)', customerModules, 'customer');
section('Fitur Owner dan Staff (150)', staffModules, 'owner-staff');
md.push('## Cara memperbarui', '');
md.push('Ubah status fitur di `packages/catalog/src/features.ts` (`+` selesai, `~` sebagian, `-` rencana). Laporan ikut berubah. Penjaga file menjalankan pembaruan otomatis saat `bun run dev` aktif.');
md.push('');

writeFileSync(join(root, 'LAPORAN.md'), md.join('\n'));

console.log(
  `Laporan diperbarui: ${FEATURE_SUMMARY.implemented}/${FEATURE_SUMMARY.total} fitur selesai, ${COMPONENTS.length} komponen, ${BRANDS.length} merek.`,
);
