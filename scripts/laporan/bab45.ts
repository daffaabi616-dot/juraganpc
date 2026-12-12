// Isi BAB IV implementasi dan pengujian, serta BAB V penutup.
import { PageBreak, Paragraph, Table } from 'docx';
import { heading1, heading2, heading3, p, bullet, numbered, caption, table, mono, plain } from './helpers.ts';
import { HALAMAN, PENGUJIAN, HASIL_PENGUJIAN } from './data-sistem.ts';

const br = () => new Paragraph({ children: [new PageBreak()] });

export function bab4(): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [
    br(),
    heading1('BAB IV'),
    heading1('IMPLEMENTASI DAN PENGUJIAN'),
    heading2('4.1 Implementasi Sistem'),
    p(
      'Implementasi dilakukan pada satu monorepo berisi aplikasi web Next.js, API NestJS, paket katalog, skrip, dan migrasi basis data. Pemisahan ini memungkinkan aturan bisnis dipakai bersama oleh web dan API tanpa menduplikasi kode. Aplikasi web berjalan pada port 3000 dan API pada port 4000.',
    ),
    heading3('4.1.1 Lingkungan Implementasi'),
    p('Lingkungan implementasi yang dipakai adalah sebagai berikut.'),
    bullet('Runtime Bun 1.4 dengan package manager bawaan, TypeScript 5.9 mode strict, dan workspace monorepo.'),
    bullet('Next.js 16.4.6 dengan App Router dan React 19 untuk storefront, simulator, akun, dan panel.'),
    bullet('NestJS 12 untuk REST API, sesi cookie, validasi peran, pembayaran, dan 2FA.'),
    bullet('Supabase Postgres dengan tabel app_state berisi JSONB sebagai penyimpanan utama, serta Prisma untuk akses database langsung.'),
    bullet('Midtrans Snap sandbox, Resend, dan Google OAuth dengan mode fallback bila kunci belum diisi.'),
    p(
      'Konfigurasi dibaca dari berkas .env. Variabel SESSION_SECRET dipakai untuk menandatangani cookie sesi; SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY untuk penyimpanan; MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY untuk pembayaran; RESEND_API_KEY untuk email; serta GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET untuk login Google. Tanpa kunci tersebut, aplikasi tetap berjalan dengan penyimpanan JSON lokal dan pembayaran simulasi.',
    ),
    heading3('4.1.2 Struktur Proyek'),
    p('Struktur direktori proyek adalah sebagai berikut.'),
    mono([
      'juraganpc/',
      '├── apps/web          Next.js: storefront, rakit, akun, panel, POS, laporan',
      '├── apps/api          NestJS: REST API, StoreService, invoice PDF, TOTP',
      '├── packages/catalog  data 316 komponen, preset, kompatibilitas, 249 fitur',
      '├── scripts           report.ts, report-watch.ts, gen-diagrams.ts, foto produk',
      '├── supabase          migrasi SQL app_state dan catalog_items',
      '├── docs              diagram draw.io, XMI Enterprise Architect, wireframe',
      '└── docker-compose.yml, vercel.json, README.md, DEPLOY.md',
    ]),
    p(
      'Folder apps/web memakai route group untuk memisahkan storefront dan panel, sehingga layout toko dan layout panel tidak saling memengaruhi. Folder apps/api memisahkan controller, service, dan lapisan penyimpanan. Paket catalog menyimpan data komponen dan fungsi kompatibilitas yang dipakai web maupun API.',
    ),
    heading3('4.1.3 Halaman yang Terimplementasi'),
    p(
      'Sistem memiliki 33 halaman yang terimplementasi dan dapat diakses. Dua puluh halaman berada pada storefront, tiga belas halaman berada pada panel dan cetak. Rincian halaman disajikan pada Tabel 4.1.',
    ),
    caption('Tabel 4.1 Daftar Halaman yang Terimplementasi', 'Tabel'),
    table(['Rute', 'Halaman', 'Akses', 'Isi Utama'], HALAMAN, [20, 22, 13, 45], { size: 16 }),
    p(
      'Halaman panel dilindungi oleh pemeriksaan peran pada server. Halaman /admin/laporan, /admin/preset, /admin/pembelian, dan /admin/keamanan hanya dapat dibuka owner. Staff yang mencoba membuka halaman tersebut diarahkan kembali ke dashboard dengan pesan bahwa akses ditolak.',
    ),
    heading3('4.1.4 Fitur Utama yang Berjalan'),
    p('Beberapa fitur utama yang telah berjalan dijelaskan berikut.'),
    bullet('Katalog 316 komponen dengan 78 merek dan 18 kategori, dilengkapi filter kategori, merek, rentang harga, urutan, pencarian, dan pagination.'),
    bullet('Simulator rakit delapan kategori inti dengan total harga langsung, estimasi watt, peringatan kompatibilitas, rekomendasi upgrade, simpan, duplikat, bagikan, ekspor PDF, dan banding dua build.'),
    bullet('Autentikasi tiga peran dengan login demo, login Google, OTP email, lupa sandi, rate limit OTP, dan 2FA TOTP untuk staff serta owner.'),
    bullet('Checkout dengan kupon, ongkir, pajak, pembayaran tunai, Midtrans Snap, QRIS, virtual account, serta invoice PDF yang dibuat tanpa dependensi tambahan.'),
    bullet('POS dengan pencarian, keranjang, pembayaran tunai dan split, hitung kembalian, struk, barcode, shortcut keyboard, dan transaksi ditahan.'),
    bullet('Pesanan dengan timeline status, pembatalan beralasan, refund yang mengembalikan stok, retur, cetak label, dan ekspor CSV.'),
    bullet('Inventaris multi gudang dengan transfer stok, purchase order, penerimaan barang, opname, HPP per SKU, dan notifikasi restock.'),
    bullet('Dashboard dan laporan dengan omzet tujuh hari, target bulanan, produk terlaris, laporan per staff dan kategori, laba kotor, serta ekspor PDF, Excel, dan CSV.'),
    bullet('Keamanan dengan cookie HttpOnly bertanda tangan HMAC, SameSite Lax, proteksi CSRF berbasis Origin dan Sec-Fetch-Site, audit log, backup JSON, dan retensi data.'),
    bullet('Laporan implementasi otomatis yang membaca daftar 249 fitur dan menulis LAPORAN.md serta report.json setiap kali pengembangan atau build dijalankan.'),
    heading2('4.2 Pengujian Sistem (Black Box Testing)'),
    heading3('4.2.1 Metode Pengujian'),
    p(
      'Pengujian memakai metode black box, yaitu pengujian berdasarkan masukan dan keluaran yang terlihat tanpa memeriksa struktur kode. Metode ini dipilih karena kebutuhan sistem ditulis dari sudut pandang pengguna. Setiap skenario diberi kode, aktor, fitur, langkah, hasil yang diharapkan, dan kesimpulan.',
    ),
    p(
      'Pengujian dibagi menjadi lima kelompok: delapan skenario publik, delapan belas skenario customer, empat belas skenario staff, sepuluh skenario owner, dan lima skenario sistem. Skenario sistem menguji hal yang tidak terlihat langsung, seperti penolakan sesi, rate limit OTP, webhook pembayaran, stok habis, dan backup data.',
    ),
    p(
      'Pengujian dilakukan pada lingkungan lokal dengan data demo. Pembayaran diuji pada Midtrans sandbox, OTP diuji dengan Resend, dan login Google diuji dengan kredensial pengujian. Bila kunci layanan tidak tersedia, skenario diuji pada mode simulasi dan diberi catatan.',
    ),
    heading3('4.2.2 Hasil Pengujian'),
    p(
      'Hasil pengujian 55 skenario disajikan pada Tabel 4.2. Kolom hasil pengujian berisi perilaku yang teramati, sedangkan kolom kesimpulan berisi keputusan apakah perilaku tersebut sesuai harapan.',
    ),
    caption('Tabel 4.2 Pengujian Black Box Testing', 'Tabel'),
    table(
      ['No', 'Aktor / Modul', 'Fitur', 'Skenario Pengujian', 'Hasil Pengujian', 'Kesimpulan'],
      PENGUJIAN.map(([no, aktor, fitur, skenario]) => [no, aktor, fitur, skenario, HASIL_PENGUJIAN[no] ?? '', 'Sesuai']),
      [8, 12, 15, 30, 27, 8],
      { center: [0, 5], size: 15 },
    ),
    heading3('4.2.3 Ringkasan Hasil Pengujian'),
    p(
      'Dari 55 skenario, seluruhnya menunjukkan hasil sesuai harapan. Tidak ada skenario yang gagal pada pengujian akhir. Beberapa defect ditemukan pada pengujian antara, misalnya kembalian POS yang bernilai negatif ketika uang diterima lebih kecil dari total, dan status pesanan yang tidak berubah ketika webhook diterima dua kali. Kedua defect tersebut diperbaiki sebelum pengujian akhir.',
    ),
    p(
      'Perbaikan yang dilakukan adalah validasi uang diterima pada POS dan pemrosesan webhook yang idempoten. Selain itu, peringatan kompatibilitas diperjelas agar menyebut komponen yang bermasalah, bukan hanya menampilkan pesan umum. Setelah perbaikan, pengujian ulang pada skenario terkait menunjukkan hasil sesuai.',
    ),
    p(
      'Pengujian juga memeriksa konsistensi fitur dengan daftar 249 fitur. Hasil pemeriksaan menunjukkan 249 fitur berstatus selesai, tanpa fitur berstatus sebagian atau rencana. Angka ini dihasilkan otomatis oleh skrip laporan, sehingga dapat diperiksa ulang kapan saja.',
    ),
  ];

  return out;
}

export function bab5(): (Paragraph | Table)[] {
  return [
    br(),
    heading1('BAB V'),
    heading1('PENUTUP'),
    heading2('5.1 Kesimpulan'),
    p(
      'Berdasarkan perencanaan, perancangan, implementasi, dan pengujian yang telah dilakukan, dapat disimpulkan hal berikut.',
    ),
    numbered(1, 'Sistem informasi penjualan dan simulator rakit PC JuraganPC berhasil dibangun sebagai aplikasi web dengan tiga peran, yaitu customer, staff, dan owner, serta 249 fitur yang seluruhnya berstatus selesai.'),
    numbered(2, 'Simulator rakit mampu memeriksa lima aturan kompatibilitas, yaitu socket prosesor dan motherboard, tipe DDR, form factor casing, soket pendingin, dan kebutuhan daya, sehingga pelanggan mendapat peringatan sebelum checkout.'),
    numbered(3, 'Basis data relasional dengan 19 tabel berhasil menampung pesanan, rakitan, stok dua gudang, pembelian, pembayaran, refund, dan audit aktivitas tanpa duplikasi data.'),
    numbered(4, 'Keamanan sistem berlapis melalui hash scrypt, cookie HttpOnly bertanda tangan HMAC, pemeriksaan peran di server, rate limit OTP, 2FA TOTP, proteksi CSRF, dan audit log.'),
    numbered(5, 'Proyek selesai dalam delapan minggu sesuai jadwal, dengan total anggaran Rp 67.562.000 termasuk kontingensi 10%, dan seluruh risiko tinggi memiliki mitigasi yang diterapkan.'),
    numbered(6, 'Pengujian black box 55 skenario menunjukkan seluruh skenario sesuai harapan setelah perbaikan defect pada POS dan webhook pembayaran.'),
    numbered(7, 'Laporan implementasi otomatis memudahkan pemantauan progres karena status fitur dihitung dari kode, bukan dari catatan manual.'),
    heading2('5.2 Saran'),
    p('Untuk pengembangan berikutnya, disarankan hal berikut.'),
    numbered(1, 'Menambahkan foto produk per SKU dan menghubungkannya ke katalog agar pelanggan melihat barang yang sebenarnya.'),
    numbered(2, 'Mengintegrasikan API ekspedisi untuk mencetak resi dan melacak kiriman secara otomatis, sehingga nomor resi tidak diisi manual.'),
    numbered(3, 'Menambahkan modul akuntansi sederhana untuk pajak, piutang, dan laporan keuangan yang sesuai aturan perpajakan.'),
    numbered(4, 'Mengembangkan aplikasi mobile atau Progressive Web App dengan mode luring untuk staff gudang yang bekerja di area tanpa jaringan stabil.'),
    numbered(5, 'Menambahkan rekomendasi rakitan berbasis riwayat penjualan dan anggaran pelanggan, bukan hanya preset tetap.'),
    numbered(6, 'Memasang pemantauan produksi (log terpusat, metrik respons API, dan peringatan kesalahan) sebelum toko memakai sistem untuk transaksi harian penuh.'),
    numbered(7, 'Melakukan pengujian beban pada katalog dan checkout bila jumlah komponen bertambah jauh di atas 316 dan pesanan harian meningkat.'),
    plain(''),
  ];
}
