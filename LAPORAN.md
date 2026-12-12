# Laporan JuraganPC

Diperbarui otomatis: **12 Desember 2026 pukul 20.35 WIB**

Laporan ini dibuat oleh `scripts/report.ts` dari daftar fitur di `packages/catalog/src/features.ts` dan katalog komponen. Laporan dibuat ulang setiap `bun run dev`, `bun run build`, dan saat file sumber berubah lewat `bun run report:watch`.

## Ringkasan

- Total fitur terdaftar: **249** (customer 100, owner/staff 149)
- Selesai: **249** (100%)
- Sebagian: **0** (100% termasuk sebagian)
- Belum: **0**
- Katalog: **316 komponen**, **78 merek**, **18 kategori**, **4 preset**

## Status integrasi

| Integrasi | Status | Catatan |
|---|---|---|
| Next.js 16.4.6 | Berjalan | App Router, server component, proxy ke API |
| NestJS 12 | Berjalan | REST API di port 4000, dekorator via Bun |
| Supabase | Kunci terpasang | Jalankan `supabase/migrations/20261101_init.sql` agar tabel `app_state` aktif |
| Postgres 18 | Opsional | Skema Prisma tersedia untuk database langsung |
| Resend OTP | Kunci terpasang | Domain pengirim harus diverifikasi di Resend sebelum kirim ke pelanggan |
| Midtrans Sandbox | Kunci terpasang | Pembayaran memakai Snap sandbox |
| Login Google | Kredensial terpasang | Daftarkan redirect URI di Google Cloud Console |
| Gambar produk | Aktif | Foto asli berlisensi per kategori dari Wikimedia Commons, kredit di `IMAGE-CREDITS.md` |

## Harga

Semua harga katalog dalam Rupiah dan disusun untuk pasar Indonesia 2026. Harga adalah data demo, bukan feed harga langsung.

- Low End Starter: Rp 10.920.000
- Mid End Sweet Spot: Rp 19.900.000
- High End Performance: Rp 36.100.000
- Sultan Ultimate: Rp 84.700.000

## Fitur Customer (100)

| Modul | Total | Selesai | Sebagian | Rencana |
|---|---|---|---|---|
| Beranda | 10 | 10 | 0 | 0 |
| Katalog | 12 | 12 | 0 | 0 |
| Simulasi Rakit | 28 | 28 | 0 | 0 |
| Akun | 12 | 12 | 0 | 0 |
| Checkout | 12 | 12 | 0 | 0 |
| Konten | 10 | 10 | 0 | 0 |
| Layanan | 8 | 8 | 0 | 0 |
| Aksesibilitas | 8 | 8 | 0 | 0 |

### Beranda — sudah ada

- Hero dengan animasi masuk
- Kartu tier low, mid, high, sultan
- Grid kategori komponen
- Marquee 20+ merek
- Preset rekomendasi
- Testimoni pelanggan
- CTA konsultasi WhatsApp
- Pencarian global di header
- Tema gelap konsisten
- Layout responsif

### Katalog — sudah ada

- Grid produk
- Filter kategori
- Filter merek
- Filter rentang harga
- Urutkan harga dan nama
- Pencarian produk
- Detail produk dengan foto dan spesifikasi
- Stok tampil
- Badge tier
- Perbandingan produk
- Wishlist di browser
- Pagination

### Simulasi Rakit — sudah ada

- Pilih CPU AMD atau Intel
- Pilih VGA NVIDIA atau AMD
- Filter motherboard per socket
- Filter RAM per tipe DDR
- Cek kebutuhan watt PSU
- Cek form factor casing
- Cek socket cooler
- Total harga live
- Simpan build untuk pelanggan login
- Muat preset ke builder
- Bagikan tautan build
- Ekspor PDF
- Peringatan kompatibilitas
- Rekomendasi upgrade otomatis
- Atur jumlah item
- Reset rakitan
- Estimasi watt
- Harga komponen 2026
- Stok per komponen
- Subtotal per baris
- Diskon otomatis (kupon checkout)
- Ongkir otomatis
- Cicilan
- Bandingkan dua build
- Duplikat build
- Ubah nama build
- Checkout dari builder
- Peringatan stok menipis

### Akun — sudah ada

- Login Google
- Verifikasi OTP email (daftar & lupa sandi)
- Login demo tiga peran
- Profil pelanggan
- Kelola alamat
- Build tersimpan
- Riwayat pesanan
- Status pesanan
- Invoice PDF
- Tracking kurir
- Ubah kata sandi
- Notifikasi akun

### Checkout — sudah ada

- Keranjang dari builder
- Pembayaran tunai
- Midtrans Snap (sandbox)
- QRIS langsung
- Virtual account langsung
- Instruksi pembayaran
- Ringkasan pesanan
- Ongkir otomatis
- Kupon diskon
- Konfirmasi pesanan
- Email struk via Resend
- Status pembayaran

### Konten — sudah ada

- Blog
- Panduan rakit
- Glosarium
- FAQ
- Panduan tier di halaman preset
- Benchmark estimasi
- Komparasi komponen
- Video (tautan YouTube)
- Berita harga dan riwayat harga
- Newsletter

### Layanan — sudah ada

- Garansi
- RMA
- Konsultasi WhatsApp
- Service center
- Trade-in
- Cicilan
- Pengiriman
- Toko offline

### Aksesibilitas — sudah ada

- Navigasi keyboard dasar
- Label ARIA dasar
- Kontras teks
- Hormati reduced motion
- Alt text gambar
- Fokus terlihat
- Pengatur ukuran font
- Pilihan bahasa (menu dan footer)

### Belum diimplementasi


## Fitur Owner dan Staff (150)

| Modul | Total | Selesai | Sebagian | Rencana |
|---|---|---|---|---|
| Dashboard | 14 | 14 | 0 | 0 |
| POS | 24 | 24 | 0 | 0 |
| Pesanan | 20 | 20 | 0 | 0 |
| Inventaris | 20 | 20 | 0 | 0 |
| Pelanggan | 12 | 12 | 0 | 0 |
| Preset | 9 | 9 | 0 | 0 |
| Laporan | 16 | 16 | 0 | 0 |
| Pengguna | 10 | 10 | 0 | 0 |
| Pengaturan | 12 | 12 | 0 | 0 |
| Keamanan | 12 | 12 | 0 | 0 |

### Dashboard — sudah ada

- Kartu ringkasan omzet
- Jumlah pesanan
- Stok menipis
- Jumlah pelanggan
- Grafik omzet tujuh hari
- Pesanan terbaru
- Ringkasan status pesanan
- Target bulanan
- Perbandingan periode
- Produk terlaris
- Kinerja staff
- Notifikasi pesanan baru langsung (SSE)
- Navigasi cepat ke POS
- Widget stok masuk

### POS — sudah ada

- Pencarian produk
- Keranjang
- Ubah jumlah
- Hapus item
- Total otomatis
- Pembayaran tunai
- Hitung kembalian
- Struk cetak
- Cek stok
- Pilih pelanggan terdaftar
- Diskon manual
- Pajak
- Metode Midtrans
- Split payment tunai dan transfer
- Simpan transaksi ditahan
- Buka transaksi ditahan
- Scanner barcode
- Shortcut keyboard
- Grid produk favorit
- Filter kategori POS
- Nomor transaksi
- Staf kasir tercatat
- Kurangi stok otomatis
- Riwayat transaksi hari ini

### Pesanan — sudah ada

- Daftar pesanan
- Detail item dan rincian biaya
- Filter status
- Ubah status
- Timeline status
- Pembayaran tunai
- Pembayaran Midtrans
- Channel online dan POS
- Pencarian kode
- Cetak invoice PDF
- Cetak label
- Pembatalan dengan alasan
- Refund dengan pengembalian stok
- Pengiriman kurir
- Resi dan tracking di akun
- Notifikasi WhatsApp
- Email status
- Retur
- Arsip
- Ekspor CSV

### Inventaris — sudah ada

- Daftar stok
- Harga jual
- Ubah stok
- Ubah harga
- Indikator stok menipis
- Pencarian
- Filter kategori
- Total nilai stok
- Tambah produk
- Hapus produk
- Unggah foto per SKU
- Riwayat stok lewat audit log
- Stok masuk lewat transfer gudang
- Stok keluar lewat transfer gudang
- Barcode
- Multi gudang dan transfer stok
- Supplier
- Purchase order dan penerimaan barang
- Opname stok
- Notifikasi restock

### Pelanggan — sudah ada

- Daftar pelanggan dari pesanan
- Total belanja
- Jumlah pesanan
- Kontak
- Pencarian
- Detail pelanggan
- Catatan pelanggan
- Segmentasi otomatis
- Poin loyalitas
- Riwayat build
- Ekspor
- Hapus pelanggan

### Preset — sudah ada

- Halaman empat preset
- Total harga preset
- Daftar komponen preset
- Muat preset ke builder
- Editor preset
- Simpan preset baru
- Harga dinamis
- Publikasi preset
- Riwayat versi

### Laporan — sudah ada

- Ringkasan omzet
- Jumlah transaksi
- Rata-rata transaksi
- Produk terjual
- Status 250 fitur
- Progres implementasi
- Laporan markdown otomatis
- Filter tanggal
- Ekspor PDF
- Ekspor Excel
- Laba kotor dari HPP per SKU
- HPP per SKU bisa diatur di inventaris
- Laporan per staff
- Laporan per kategori
- Grafik tren
- Jadwal email laporan

### Pengguna — sudah ada

- Login tiga peran
- Session cookie
- Pembatasan halaman admin
- Tambah staff
- Nonaktifkan staff
- Ubah peran
- Reset kata sandi
- Audit log
- Undangan email (akun langsung aktif)
- 2FA TOTP untuk staff dan owner

### Pengaturan — sudah ada

- Profil toko
- Logo (URL)
- Rekening
- Pajak
- Ongkir
- Jam operasional
- Titik lokasi
- Template struk
- Nomor WhatsApp
- Mata uang
- Integrasi Midtrans
- Integrasi Resend

### Keamanan — sudah ada

- Session ditandatangani HMAC
- Cookie HttpOnly
- SameSite Lax
- Peran dicek di server
- Rate limit OTP
- Proteksi CSRF: cek Origin dan Sec-Fetch-Site
- Kata sandi scrypt bersalt, hash lama dinaikkan
- Log aktivitas
- Backup database (unduh JSON)
- Retensi data
- Verifikasi email wajib
- 2FA staff

### Belum diimplementasi


## Cara memperbarui

Ubah status fitur di `packages/catalog/src/features.ts` (`+` selesai, `~` sebagian, `-` rencana). Laporan ikut berubah. Penjaga file menjalankan pembaruan otomatis saat `bun run dev` aktif.
