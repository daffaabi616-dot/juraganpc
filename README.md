# JuraganPC

Toko komputer dan simulator rakit PC untuk pasar Indonesia 2026. Tiga peran: customer, staff, dan owner.

## Stack

- **Next.js 16.4.6** (App Router, React 19, Tailwind CSS 4) — storefront, builder, dashboard.
- **NestJS 12** (port 4000) — REST API, sesi cookie, pesanan, inventory, pembayaran, 2FA.
- **Bun 1.4** — package manager dan runtime untuk API/script.
- **Supabase** — penyimpanan state cloud (Postgres + JSONB). Tanpa kunci, aplikasi memakai JSON lokal.
- **Resend** — OTP email (aktif bila `RESEND_API_KEY` diisi).
- **Midtrans Sandbox** — Snap (aktif bila `MIDTRANS_SERVER_KEY` diisi, jika tidak ada pembayaran simulasi).
- **Google OAuth** — login (aktif bila kredensial diisi).

## Menjalankan

```bash
bun install
cp .env.example .env   # opsional: isi kunci integrasi
bun run dev
```

- Web: http://localhost:3000
- API: http://localhost:4000
- Web mem-proxy `/svc/*` ke API, jadi cookie sesi tetap same-origin.

Akun demo ada di halaman `/login`: customer, staff, owner. Tanpa kata sandi.
Bila 2FA aktif untuk staff/owner, isi kode 6 digit di kolom 2FA pada halaman login.

## Supabase

1. Buat project di [supabase.com](https://supabase.com).
2. Buka **SQL Editor**, jalankan `supabase/migrations/20261101_init.sql`.
3. Isi `.env`:
   - `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` (Project Settings > API). Kunci service role hanya dipakai server.
   - `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` bila nanti memakai client Supabase.
4. Jalankan `bun run dev`. API memuat `app_state` dari Supabase; bila kosong, state lokal diunggah.
5. Opsional: `bun run supabase:sync` mengisi tabel `catalog_items` untuk query SQL langsung.

Tanpa kunci Supabase, data disimpan di `apps/api/data/db.json` dan tetap berjalan.

## Foto produk

Foto di `apps/web/public/img/products/` adalah **foto asli berlisensi bebas** dari Wikimedia Commons,
bukan hasil AI. Kredit dan lisensi ada di `apps/web/public/img/products/IMAGE-CREDITS.md`.
Perintah `bun run photos` mengunduh ulang foto kategori.

Saat ini satu foto mewakili satu kategori (16 foto). Untuk foto per SKU, simpan berkas resmi dari
supplier/distributor ke folder yang sama lalu sesuaikan `apps/web/src/lib/product-image.ts`.

## Variabel lingkungan

| Nama | Fungsi |
|---|---|
| `SESSION_SECRET` | Tanda tangan cookie sesi HMAC |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Simpan state toko di Supabase |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Login Google |
| `RESEND_API_KEY`, `RESEND_FROM` | Kirim OTP email |
| `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY` | Snap Sandbox |
| `DATABASE_URL` | Postgres langsung (opsional, untuk Prisma) |
| `API_URL` | URL API internal (default `http://127.0.0.1:4000`) |
| `NEXT_PUBLIC_SITE_URL` | URL publik untuk callback Google |

Redirect Google yang perlu didaftarkan: `http://localhost:3000/svc/auth/google/callback`.

## Laporan otomatis

`LAPORAN.md` dan `apps/web/src/data/report.json` dibuat oleh `scripts/report.ts` dari
`packages/catalog/src/features.ts`. Laporan dibuat ulang:

- setiap `bun run dev` dan `bun run build`;
- saat file sumber berubah, lewat `scripts/report-watch.ts` yang ikut berjalan di `bun run dev`.

Halaman `/admin/laporan` membaca JSON itu. Ubah tanda status:
`+` selesai, `~` sebagian, `-` rencana.

## Katalog

- 300+ komponen, 78 merek, 18 kategori, 4 preset.
- CPU hanya AMD/Intel. VGA hanya NVIDIA/AMD.
- Kategori lain maksimal 20 merek (dicek lewat `BRAND_LIMITS`).
- Harga Rupiah 2026 adalah data demo pasar Indonesia, bukan feed harga langsung.
- Model baru sampai November 2026: Intel Core Ultra 200S Plus, Ryzen 5 9600, RTX 5050,
  RX 9060 XT 8GB, B840M, DDR5 CUDIMM, Samsung 9100 Pro Gen5, PSU ATX 3.1.
- Kompatibilitas: socket CPU-motherboard, DDR4/DDR5, form factor casing, soket cooler, watt PSU.
- Foto: 16 foto asli berlisensi per kategori.

## Fitur baru

- Detail produk `/produk/[id]` dengan foto, spesifikasi, stok, dan saran kompatibilitas.
- Pembanding `/bandingkan?ids=a,b` sampai tiga produk.
- Invoice PDF asli di `/svc/orders/:code/invoice` (tanpa dependensi).
- Refund oleh owner: stok kembali otomatis, tercatat di audit log.
- Multi gudang: stok per gudang, transfer antar gudang, POS memilih gudang.
- 2FA TOTP untuk staff/owner di `/admin/keamanan`, termasuk audit log dan pengaturan toko.
- Pagination katalog, pencarian global, testimoni, bagikan tautan build.
- Rate limit OTP (5 permintaan per 10 menit).

## Struktur

```
apps/web        Next.js storefront, builder, akun, admin, POS, laporan
apps/api        NestJS API, JSON store, sinkron Supabase, invoice PDF, TOTP
packages/catalog  data komponen, preset, kompatibilitas, daftar 250 fitur
scripts         generator laporan, watcher, unduh foto, sync Supabase
supabase        migrasi SQL
```

## Endpoint API utama

`GET /catalog`, `POST /builds/quote`, `GET|POST /builds`, `GET|POST /orders`,
`GET /orders/:code/invoice`, `PATCH /orders/:id/status`, `POST /orders/:id/refund`,
`POST /orders/:id/pay-cash`, `GET /inventory?warehouse=`, `PATCH /inventory/:id`,
`GET|POST /warehouses`, `POST /warehouses/transfer`, `GET /stats`, `GET /stats/products`,
`GET /stats/customers`, `GET /settings`, `PATCH /settings`, `GET|POST /staff`,
`PATCH /staff/:id`, `GET /staff/audit`, `POST /payments/midtrans/:code`,
`POST /payments/mock/:code`, `POST /payments/webhook`, `POST /auth/demo-login`,
`GET /auth/me`, `POST /auth/otp/request`, `POST /auth/otp/verify`,
`POST /auth/2fa/setup`, `POST /auth/2fa/enable`, `POST /auth/2fa/disable`,
`GET /auth/google`, `GET /report`.

## Batasan saat ini

- Tanpa kunci Supabase, Resend, Midtrans, atau Google, integrasi memakai mode lokal/simulasi.
- Foto produk masih per kategori, belum per SKU.
- Sebagian fitur berstatus "Rencana" tercatat di `LAPORAN.md`.
